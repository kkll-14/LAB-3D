from fastapi import APIRouter, Depends
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.common.exceptions import BusinessException
from app.common.response import Response
from app.database import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, LoginResponse, RegisterRequest
from app.schemas.user import UserResponse
from app.utils.jwt import create_access_token
from app.utils.password import hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["权限验证"])


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    # 根据用户账号查询数据库
    user = db.query(User).filter(User.username == data.username).first()

    # 用户不存在或密码不正确时，使用同一提示，避免暴露账号是否存在
    if not user or not verify_password(data.password, user.password):
        raise BusinessException(message="账号或密码错误")

    # 本项目约定：status == 1 正常，其他值禁用
    if user.status != 1:
        raise BusinessException(message="账号被禁用")

    # 创建 Token
    token = create_access_token(user.id)

    # 构造内层登录数据，再交给外层统一响应模型
    login_data = LoginResponse(
        token=token,
        user=UserResponse.model_validate(user),
    )
    return Response.success(
        message="登录成功",
        data=login_data,
    )


@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """创建新用户，成功后返回不包含密码的用户信息。"""
    if data.password != data.confirm_password:
        raise BusinessException(message="两次输入的密码不一致")

    user = db.query(User).filter(User.username == data.username).first()
    if user:
        raise BusinessException(message="账号已存在")

    # 只保存密码哈希，role 由后端固定，防止客户端自行声明管理员
    new_user = User(
        username=data.username,
        password=hash_password(data.password),
        name=data.name or "",
        role="student",
    )

    try:
        db.add(new_user)
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise BusinessException(
            message="注册失败：用户名已存在或数据不符合约束"
        ) from exc

    db.refresh(new_user)

    return Response.success(
        message="注册成功",
        data=UserResponse.model_validate(new_user),
    )
