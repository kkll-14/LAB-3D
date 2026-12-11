from datetime import UTC, datetime, timedelta
from uuid import uuid4

from sqlalchemy import select, update

from app.common.exceptions import BusinessException
from app.database import SessionLocal
from app.models.equipment import Equipment
from app.models.lab import Lab
from app.models.reservation_draft import ReservationDraft
from app.models.user import User
from app.schemas.reservation import ReservationCreateRequest
from app.services.reservation_service import create_reservation, validate_reservation


def utc_now() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


def list_labs(keyword: str = "") -> list[dict]:
    with SessionLocal() as db:
        query = db.query(Lab).filter(Lab.status == 1)
        if keyword:
            query = query.filter(Lab.name.contains(keyword, autoescape=True))
        return [
            {"id": lab.id, "name": lab.name, "location": lab.location,
             "open_time": str(lab.open_time or ""), "close_time": str(lab.close_time or "")}
            for lab in query.order_by(Lab.id).limit(30)
        ]


def list_equipment(lab_id: int) -> list[dict]:
    with SessionLocal() as db:
        return [
            {"id": item.id, "name": item.name, "quantity": item.quantity}
            for item in db.query(Equipment).join(Lab, Equipment.lab_id == Lab.id)
            .filter(Equipment.lab_id == lab_id, Equipment.status == 1, Lab.status == 1)
            .order_by(Equipment.id).limit(30)
        ]


def draft_reservation(user_id: int, request: ReservationCreateRequest) -> dict:
    with SessionLocal.begin() as db:
        date, start, end = validate_reservation(db, request)
        request = request.model_copy(update={"date": date, "start_time": start, "end_time": end})
        lab = db.get(Lab, request.lab_id)
        equipment = db.get(Equipment, request.equipment_id) if request.equipment_id else None
        token = uuid4().hex
        expires_at = utc_now() + timedelta(minutes=15)
        db.add(ReservationDraft(
            token=token, user_id=user_id, payload=request.model_dump_json(), expires_at=expires_at,
        ))
        return {
            "confirmation_id": token, "lab": lab.name,
            "equipment": equipment.name if equipment else None,
            "date": date, "start_time": start, "end_time": end, "remark": request.remark,
            "expires_at": expires_at.replace(tzinfo=UTC).isoformat(),
        }


def confirm_reservation(user_id: int, token: str) -> dict:
    now = utc_now()
    with SessionLocal.begin() as db:
        owned = (ReservationDraft.token == token, ReservationDraft.user_id == user_id)
        claimed = db.execute(
            update(ReservationDraft).where(
                *owned, ReservationDraft.claimed_at.is_(None), ReservationDraft.expires_at > now,
            ).values(claimed_at=now)
        ).rowcount
        draft = db.scalar(select(ReservationDraft).where(*owned).with_for_update())
        if draft is None:
            raise BusinessException("找不到这条预约草稿", code=404)
        if not claimed:
            if draft.reservation_id is not None:
                return {"id": draft.reservation_id, "already_confirmed": True}
            raise BusinessException("预约草稿已过期，请重新生成", code=409)
        user = db.get(User, user_id)
        if user is None or user.status != 1:
            raise BusinessException("登录已失效，请重新登录", code=401)
        data = ReservationCreateRequest.model_validate_json(draft.payload)
        reservation = create_reservation(db, user, data, commit=False)
        draft.reservation_id = reservation.id
        return {"id": reservation.id, "already_confirmed": False}
