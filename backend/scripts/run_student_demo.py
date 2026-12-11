"""Run a local student demo with disposable data."""

import os
from pathlib import Path
from secrets import token_urlsafe
from tempfile import TemporaryDirectory


def prepare_demo(database_path: Path):
    os.environ["DATABASE_URL"] = f"sqlite:///{database_path.as_posix()}"
    os.environ["JWT_SECRET_KEY"] = token_urlsafe(48)
    os.environ.setdefault("LLM_API_KEY", "demo-mode-no-api-key")
    os.environ.setdefault("LLM_BASE_URL", "http://127.0.0.1:1/v1")
    os.environ.setdefault("LLM_MODEL", "local-demo")

    from app.database import SessionLocal
    from app.main import app
    from app.models.equipment import Equipment
    from app.models.lab import Lab
    from app.models.user import User
    from app.utils.password import hash_password

    with SessionLocal.begin() as db:
        lab = Lab(
            name="光学实验室（演示）",
            location="实验楼 A101",
            capacity=12,
            open_time="08:00",
            close_time="20:00",
            description="提供光学观察与实验记录设备，可体验设备预约流程。",
        )
        db.add_all([
            User(
                username="student_demo",
                password=hash_password("Lab3D-Demo!"),
                name="演示学生",
                role="student",
            ),
            Equipment(name="数字显微镜", lab=lab, quantity=1),
        ])

    return app


def main() -> None:
    import uvicorn

    with TemporaryDirectory(prefix="lab-student-demo-") as directory:
        app = prepare_demo(Path(directory) / "demo.sqlite")
        from app.database import engine

        try:
            uvicorn.run(app, host="127.0.0.1", port=8000)
        finally:
            engine.dispose()


if __name__ == "__main__":
    main()
