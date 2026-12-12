"""Run with python -m unittest discover -s tests -v from the backend directory."""
import json
import os
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient


class FakeStream:
    def __init__(self, values, ended=True):
        self.values = values
        self.ended = ended

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def __aiter__(self):
        for text in self.values:
            yield ns(choices=[ns(delta=ns(content=text), finish_reason=None)])
        if self.ended:
            yield ns(choices=[ns(delta=ns(content=None), finish_reason="stop")])


def ns(**items):
    return SimpleNamespace(**items)


class FakeModel:
    def __init__(self, **_):
        self.chat = ns(completions=ns(create=self.create))

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        return None

    async def create(self, *, messages, stream=False, **_):
        question = next(m["content"] for m in messages if m["role"] == "user")
        if stream:
            return FakeStream(["实验室", "已开放"], ended=question != "断流测试")
        if any(m["role"] == "tool" for m in messages):
            if question != "为我的账号创建草稿":
                response = json.loads(messages[-1]["content"])
                assert response[0]["name"] == "光学实验室"
            return ns(choices=[ns(message=ns(tool_calls=[]))])
        if question == "模型故障":
            raise OSError("本地测试模拟上游异常")

        name, args = "list_labs", {}
        if question == "为我的账号创建草稿":
            name = "draft_reservation"
            args = {"lab_id": 1, "date": booking_date(1), "start_time": "09:00", "end_time": "10:00"}
        call = ns(id="call_1", type="function", function=ns(name=name, arguments=json.dumps(args)))
        return ns(choices=[ns(message=ns(tool_calls=[call], content=None))])


def booking_date(offset):
    return (datetime.now() + timedelta(days=offset)).strftime("%Y-%m-%d")


class AgentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="lab-agent-test-")
        address = Path(cls.temp.name, "lab.sqlite").as_posix()
        cls.settings = patch.dict(os.environ, {
            "DATABASE_URL": f"sqlite:///{address}",
            "JWT_SECRET_KEY": "test-secret-isolated-database-and-used-only-by-unittest",
            "LLM_API_KEY": "test-stub-no-network",
            "LLM_BASE_URL": "http://localhost:1/v1",
            "LLM_MODEL": "fake-lab-model",
        })
        cls.settings.start()
        cls.addClassCleanup(cls.temp.cleanup)
        cls.addClassCleanup(cls.settings.stop)
        from app.database import SessionLocal, engine
        from app.main import app
        from app.models.equipment import Equipment
        from app.models.lab import Lab
        from app.models.user import User
        from app.utils.password import hash_password

        cls.addClassCleanup(engine.dispose)
        cls.client = TestClient(app)
        cls.addClassCleanup(cls.client.close)
        with SessionLocal.begin() as db:
            password = hash_password("lab-demo-test-password")
            db.add_all([
                User(id=1, username="learner", password=password, role="student"),
                User(id=2, username="another", password=password, role="student"),
                User(id=3, username="tester", password=password, role="admin"),
                Lab(id=1, name="光学实验室", open_time="08:00", close_time="21:00", status=1),
                Lab(id=2, name="维修实验室", status=0),
            ])
            db.flush()
            db.add(Equipment(lab_id=1, name="显微镜", quantity=1))
        cls.headers = {}
        for name in ("learner", "another", "tester"):
            response = cls.client.post("/api/auth/login", json={
                "username": name, "password": "lab-demo-test-password",
            }).json()
            cls.headers[name] = {"Authorization": f"Bearer {response['data']['token']}"}

    def events(self, user="learner", **payload):
        response = self.client.post("/api/ai/chat/stream", headers=self.headers[user], json=payload)
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/event-stream", response.headers["Content-Type"])
        self.assertEqual(response.headers["X-Accel-Buffering"], "no")
        events = []
        for frame in response.text.strip().split("\n\n"):
            if not frame.startswith("event: "):
                continue
            kind, data = frame.split("\n", 1)
            events.append((kind[7:], json.loads(data.removeprefix("data: "))))
        return events

    @patch("app.services.agent_service.AsyncOpenAI", FakeModel)
    def test_query_tool_and_streamed_answer(self):
        records = self.events(messages=[{"role":"user","content":"有哪个实验室开放？"}])
        self.assertEqual([kind for kind, _ in records], ["meta", "tool", "tool", "delta", "delta", "done"])
        self.assertEqual("".join(data["content"] for kind, data in records if kind == "delta"), "实验室已开放")

    @patch("app.services.agent_service.AsyncOpenAI", FakeModel)
    def test_draft_has_no_write_and_only_confirm_once(self):
        records = self.events(messages=[{"role":"user","content":"为我的账号创建草稿"}])
        token = next(data["confirmation_id"] for kind, data in records if kind == "draft")
        mine = self.client.get("/api/reservation/my", headers=self.headers["learner"])
        self.assertFalse(any(row["date"] == booking_date(1) for row in mine.json()["data"]["list"]))
        foreign = self.events(user="another", messages=[], confirmation_id=token)
        self.assertEqual(foreign[-1][1]["code"], 404)
        first = self.events(messages=[], confirmation_id=token)
        second = self.events(messages=[], confirmation_id=token)
        self.assertEqual(first[-1][0], "done")
        self.assertEqual(first[-1], second[-1])
        mine = self.client.get("/api/reservation/my", headers=self.headers["learner"]).json()["data"]
        created = [row for row in mine["list"] if row["date"] == booking_date(1)]
        self.assertEqual(len(created), 1)
        self.assertEqual(created[0]["status"], 0)

    def test_expired_draft_is_rejected(self):
        from app.database import SessionLocal
        from app.models.reservation_draft import ReservationDraft
        from app.schemas.reservation import ReservationCreateRequest
        from app.services.agent_reservation import draft_reservation, utc_now

        token = draft_reservation(2, ReservationCreateRequest(
            lab_id=1, date=booking_date(2), start_time="09:00", end_time="10:00",
        ))["confirmation_id"]
        with SessionLocal.begin() as db:
            db.query(ReservationDraft).filter_by(token=token).one().expires_at = utc_now() - timedelta(seconds=1)
        result = self.events(user="another", messages=[], confirmation_id=token)
        self.assertEqual(result[-1][1]["code"], 409)

    def test_concurrent_confirmation_is_idempotent(self):
        from app.schemas.reservation import ReservationCreateRequest
        from app.services.agent_reservation import confirm_reservation, draft_reservation

        token = draft_reservation(2, ReservationCreateRequest(
            lab_id=1, date=booking_date(3), start_time="09:00", end_time="10:00",
        ))["confirmation_id"]
        with ThreadPoolExecutor(max_workers=2) as pool:
            a, b = list(pool.map(lambda _: confirm_reservation(2, token), range(2)))
        self.assertEqual(a["id"], b["id"])
        self.assertEqual({a["already_confirmed"], b["already_confirmed"]}, {True, False})

    def test_confirmation_checks_conflicts_again(self):
        from app.schemas.reservation import ReservationCreateRequest
        from app.services.agent_reservation import draft_reservation

        booking = ReservationCreateRequest(
            lab_id=1, date=booking_date(5), start_time="09:00", end_time="10:00",
        )
        token = draft_reservation(1, booking)["confirmation_id"]
        occupied = self.client.post(
            "/api/reservation", headers=self.headers["another"], json=booking.model_dump(),
        ).json()["data"]
        blocked = self.events(messages=[], confirmation_id=token)
        self.assertEqual(blocked[-1][0], "error")
        self.assertIn("已被预约", blocked[-1][1]["message"])
        response = self.client.put(
            f"/api/reservation/{occupied['id']}/cancel", headers=self.headers["another"],
        )
        self.assertEqual(response.json()["data"]["status"], 3)
        self.assertEqual(self.events(messages=[], confirmation_id=token)[-1][0], "done")

    def test_regular_reservation_conflict_and_admin_audit(self):
        data = {"lab_id": 1, "date": booking_date(4), "start_time": "09:00", "end_time": "10:00"}
        first = self.client.post("/api/reservation", headers=self.headers["another"], json=data).json()
        self.assertEqual(first["code"], 200)
        duplicate = self.client.post("/api/reservation", headers=self.headers["learner"], json=data).json()
        self.assertIn("已被预约", duplicate["message"])
        path = f"/api/reservation/{first['data']['id']}/audit"
        self.assertEqual(self.client.put(path, headers=self.headers["another"], json={"status":1}).status_code, 403)
        self.assertEqual(self.client.put(path, headers=self.headers["tester"], json={"status":1}).json()["data"]["status"], 1)

    @patch("app.services.agent_service.AsyncOpenAI", FakeModel)
    def test_error_and_early_stream_end(self):
        for text in ("模型故障", "断流测试"):
            with self.subTest(text=text):
                result = self.events(messages=[{"role":"user","content":text}])
                self.assertEqual(result[-1][0], "error")
                self.assertNotIn("done", [kind for kind, _ in result])

    def test_daily_availability_is_scoped_and_anonymous(self):
        from app.database import SessionLocal
        from app.models.reservation import Reservation

        day = booking_date(8)
        with SessionLocal.begin() as db:
            for lab, equipment, hour, status, when in [
                (1, None, 9, 0, day), (1, 1, 10, 1, day),
                (1, 1, 11, 2, day), (1, None, 12, 3, day),
                (2, None, 13, 0, day), (1, None, 14, 1, booking_date(9)),
            ]:
                db.add(Reservation(user_id=2, lab_id=lab, equipment_id=equipment,
                                   date=when, start_time=f"{hour:02}:00", end_time=f"{hour+1:02}:00",
                                   status=status, remark="private"))
        url = "/api/reservation/availability"
        params = {"lab_id": 1, "date": day}
        headers = self.headers["learner"]
        self.assertEqual(self.client.get(url, params=params).status_code, 401)
        result = self.client.get(url, params=params, headers=headers).json()
        self.assertEqual(result["data"], [
            {"equipment_id": None, "start_time": "09:00", "end_time": "10:00"},
            {"equipment_id": 1, "start_time": "10:00", "end_time": "11:00"},
        ])
        closed = self.client.get(url, params={**params, "lab_id": 2}, headers=headers)
        self.assertNotEqual(closed.json()["code"], 200)
        invalid = self.client.get(url, params={**params, "date": "bad"}, headers=headers)
        self.assertEqual(invalid.status_code, 422)

    def test_authentication_and_input_validation(self):
        url = "/api/ai/chat/stream"
        self.assertEqual(self.client.post(url, json={"messages":[]}).status_code, 401)
        self.assertEqual(self.client.post(url, headers=self.headers["learner"], json={"messages":[]}).status_code, 422)
        self.assertEqual(self.client.get("/api/reservation/list", headers=self.headers["learner"]).status_code, 403)
        self.assertEqual(self.client.get("/api/reservation/list", headers=self.headers["tester"]).status_code, 200)


if __name__ == "__main__":
    unittest.main()
