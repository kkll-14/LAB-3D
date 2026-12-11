from pydantic import BaseModel, field_validator

from app.schemas.user import UserResponse


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    user: UserResponse


class PasswordUpdateRequest(BaseModel):
    old_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def new_password_min_length(cls, value: str) -> str:
        if len(value) < 6:
            raise ValueError("新密码至少需要 6 个字符")
        if len(value.encode("utf-8")) > 72:
            raise ValueError("新密码的 UTF-8 编码不能超过 72 字节")
        return value


class RegisterRequest(BaseModel):
    """注册接口接收的 JSON 数据。"""

    username: str
    password: str
    confirm_password: str
    name: str | None = None

    @field_validator("username")
    @classmethod
    def username_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("用户名不能为空或只包含空格")
        if len(value) > 50:
            raise ValueError("用户名不能超过 50 个字符")
        return value

    @field_validator("password")
    @classmethod
    def password_must_fit_bcrypt(cls, value: str) -> str:
        if len(value) < 6:
            raise ValueError("密码至少需要 6 个字符")
        if len(value.encode("utf-8")) > 72:
            raise ValueError("密码的 UTF-8 编码不能超过 72 字节")
        return value
