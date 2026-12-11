from operator import or_

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.common.exceptions import BusinessException
from app.common.response import PageResponse
from app.models.reservation import Reservation
from app.models.user import User
from app.schemas.auth import PasswordUpdateRequest
from app.schemas.user import (
    UserAdminUpdateRequest,
    UserCreateRequest,
    UserResponse,
    UserSelfUpdateRequest,
)
from app.utils.password import hash_password, verify_password


def get_user_page_list(
    db: Session,
    page: int,
    page_size: int,
    keywords: str | None = None,
) -> PageResponse:
    page = max(page, 1)
    page_size = min(max(page_size, 1), 100)

    query = db.query(User)
    if keywords:
        like = f"%{keywords.strip()}%"
        query = query.filter(
            or_(User.username.ilike(like), User.name.ilike(like))
        )

    total = query.count()
    users = (
        query.order_by(User.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PageResponse(
        list=[UserResponse.model_validate(user) for user in users],
        total=total,
    )


def get_user(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise BusinessException(message="用户不存在")
    return user


def update_self(
    db: Session, user: User, data: UserSelfUpdateRequest
) -> UserResponse:
    for key, value in data.model_dump(exclude_none=True).items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


def update_password(
    db: Session, user: User, data: PasswordUpdateRequest
) -> None:
    if not verify_password(data.old_password, user.password):
        raise BusinessException(message="原密码错误")
    if data.old_password == data.new_password:
        raise BusinessException(message="新密码不能与原密码相同")

    user.password = hash_password(data.new_password)
    db.commit()


def create_user(db: Session, data: UserCreateRequest) -> UserResponse:
    exists = db.query(User).filter(User.username == data.username).first()
    if exists:
        raise BusinessException(message="账号已存在")

    user = User(
        username=data.username,
        password=hash_password(data.password),
        name=data.name or "",
        email=data.email,
        phone=data.phone,
        avatar=data.avatar,
        role=data.role,
        status=data.status,
    )
    try:
        db.add(user)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise BusinessException(message="账号已存在") from exc

    db.refresh(user)
    return UserResponse.model_validate(user)


def admin_update_user(
    db: Session, user_id: int, data: UserAdminUpdateRequest
) -> UserResponse:
    user = get_user(db, user_id)
    for key, value in data.model_dump(exclude_none=True).items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


def delete_user(db: Session, user_id: int, current_user: User) -> None:
    if user_id == current_user.id:
        raise BusinessException(message="不能删除当前登录账号")

    user = get_user(db, user_id)
    reservation_count = (
        db.query(Reservation).filter(Reservation.user_id == user_id).count()
    )
    if reservation_count:
        raise BusinessException(message="该用户已有预约记录，不能删除")

    db.delete(user)
    db.commit()
