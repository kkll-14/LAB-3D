from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.common.response import Response
from app.database import get_db
from app.dependencies.auth import get_current_admin, get_current_user
from app.models.user import User
from app.schemas.equipment import EquipmentCreateRequest, EquipmentUpdateRequest
from app.services import equipment_service

router = APIRouter(prefix="/equipment", tags=["设备管理"])


@router.get("/list")
def get_equipment_list(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    keywords: str | None = None,
    lab_id: int | None = None,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """登录用户分页查询设备，可按实验室筛选。"""
    data = equipment_service.get_equipment_page_list(
        db, page, page_size, keywords, lab_id
    )
    return Response.success(data=data)


@router.post("")
def create_equipment(
    data: EquipmentCreateRequest,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员新增设备。"""
    equipment = equipment_service.create_equipment(db, data)
    return Response.success(message="新增成功", data=equipment)


@router.put("/{equipment_id}")
def update_equipment(
    equipment_id: int,
    data: EquipmentUpdateRequest,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员修改设备。"""
    equipment = equipment_service.update_equipment(
        db, equipment_id, data
    )
    return Response.success(message="修改成功", data=equipment)


@router.delete("/{equipment_id}")
def delete_equipment(
    equipment_id: int,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员删除设备。"""
    equipment_service.delete_equipment(db, equipment_id)
    return Response.success(message="删除成功")
