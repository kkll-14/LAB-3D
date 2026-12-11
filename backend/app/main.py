import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api import api_router
from app.common.exceptions import (
    BusinessException,
    business_exception_handler,
    global_exception_handler,
    http_exception_handler,
    validation_exception_handler,
)
from app.config import UPLOAD_DIR
from app.database import Base, engine
from app.models.user import User  # noqa: F401  确保模型被注册
from app.models.lab import Lab  # noqa: F401
from app.models.equipment import Equipment  # noqa: F401
from app.models.reservation import Reservation  # noqa: F401
from app.services.reservation_service import run_expire_scan

logger = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用启动时开启过期预约扫描，关闭时停止任务。"""
    task = asyncio.create_task(run_expire_scan())
    logger.info("过期预约扫描任务已启动（每 60 秒执行一次）")
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            logger.info("过期预约扫描任务已停止")


app = FastAPI(title="智能实验室预约系统", lifespan=lifespan)

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 仅用于本地教学演示；正式项目建议使用 Alembic 等迁移工具。
Base.metadata.create_all(bind=engine)

app.include_router(api_router)

app.mount(
    "/uploads",
    StaticFiles(directory=UPLOAD_DIR),
    name="uploads",
)

# 注册特定异常处理器
app.add_exception_handler(BusinessException, business_exception_handler)
app.add_exception_handler(StarletteHTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, validation_exception_handler)

# 全局兜底：放在最后，便于阅读和维护
app.add_exception_handler(Exception, global_exception_handler)


@app.get("/")
def root():
    return {"message": "服务已启动"}
