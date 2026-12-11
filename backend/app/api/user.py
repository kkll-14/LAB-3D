from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.common.response import Response
from app.database import get_db
from app.dependencies.auth import get_current_admin, get_current_user
from app.models.user import User
from app.schemas.auth import PasswordUpdateRequest
from app.schemas.user import (
    UserAdminUpdateRequest,
    UserCreateRequest,
    UserResponse,
    UserSelfUpdateRequest,
)
from app.services import user_service

router = APIRouter(prefix="/user", tags=["用户管理"])


@router.get("/info")
def get_user_info(current_user: User = Depends(get_current_user)):
    """获取当前登录用户信息。"""
    return Response.success(
        data=UserResponse.model_validate(current_user)
    )


@router.put("/update")
def update_self(
    data: UserSelfUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """修改当前登录用户的资料。"""
    user = user_service.update_self(db, current_user, data)
    return Response.success(message="资料修改成功", data=user)


@router.put("/password")
def update_password(
    data: PasswordUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """修改当前登录用户的密码。"""
    user_service.update_password(db, current_user, data)
    return Response.success(message="密码修改成功")


@router.get("/list")
def get_user_list(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    keywords: str | None = None,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员分页查询用户。"""
    data = user_service.get_user_page_list(db, page, page_size, keywords)
    return Response.success(data=data)


@router.post("")
def create_user(
    data: UserCreateRequest,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员新增用户。"""
    user = user_service.create_user(db, data)
    return Response.success(message="新增成功", data=user)


@router.put("/{user_id}")
def update_user(
    user_id: int,
    data: UserAdminUpdateRequest,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员修改用户。"""
    user = user_service.admin_update_user(db, user_id, data)
    return Response.success(message="修改成功", data=user)


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    current_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员删除用户。"""
    user_service.delete_user(db, user_id, current_user)
    return Response.success(message="删除成功")
