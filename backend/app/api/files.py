import os
import time
import uuid
from pathlib import Path

from fastapi import APIRouter, File, UploadFile

from app.common.exceptions import BusinessException
from app.common.response import Response
from app.config import ALLOWED_EXTENSIONS, MAX_FILE_SIZE, UPLOAD_DIR

router = APIRouter(prefix="/files", tags=["文件管理"])


def save_file_with_limit(file: UploadFile, save_path: Path) -> int:
    """分块保存；失败时清理残片，返回实际写入字节数。"""
    written = 0
    chunk_size = 1024 * 1024

    try:
        with open(save_path, "wb") as target:
            while True:
                chunk = file.file.read(chunk_size)
                if not chunk:
                    break

                written += len(chunk)
                if written > MAX_FILE_SIZE:
                    raise BusinessException(
                        message=(
                            f"文件不能超过 "
                            f"{MAX_FILE_SIZE // 1024 // 1024}MB"
                        )
                    )
                target.write(chunk)
    except Exception:
        save_path.unlink(missing_ok=True)
        raise

    return written


@router.post("/upload")
def upload(file: UploadFile = File(...)):
    """接收一个文件，校验后保存并返回公开访问路径。"""
    if not file.filename:
        raise BusinessException(message="文件名不能为空")

    original_name = os.path.basename(file.filename)
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise BusinessException(message=f"不支持的文件后缀：{ext}")

    if file.size and file.size > MAX_FILE_SIZE:
        raise BusinessException(
            message=f"文件不能超过 {MAX_FILE_SIZE // 1024 // 1024}MB"
        )

    disk_name = f"{int(time.time() * 1000)}_{uuid.uuid4().hex[:8]}{ext}"
    save_path = UPLOAD_DIR / disk_name
    actual_size = save_file_with_limit(file, save_path)

    return Response.success(
        data={
            "original_name": original_name,
            "disk_name": disk_name,
            "size": actual_size,
            "url": f"/uploads/{disk_name}",
        }
    )
