from pydantic import BaseModel, ConfigDict, field_validator


class UserResponse(BaseModel):
    id: int
    username: str
    name: str
    role: str
    phone: str | None = None
    email: str | None = None
    avatar: str | None = None
    status: int

    model_config = ConfigDict(from_attributes=True)


class UserSelfUpdateRequest(BaseModel):
    """用户修改自己的资料，不允许改角色/状态/密码。"""

    name: str | None = None
    email: str | None = None
    phone: str | None = None
    avatar: str | None = None


class UserCreateRequest(BaseModel):
    """管理员新增用户。"""

    username: str
    password: str = "123"
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    avatar: str | None = None
    role: str = "student"
    status: int = 1

    @field_validator("username")
    @classmethod
    def username_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("用户名不能为空")
        if len(value) > 50:
            raise ValueError("用户名不能超过 50 个字符")
        return value

    @field_validator("password")
    @classmethod
    def password_min_length(cls, value: str) -> str:
        if len(value) < 6:
            raise ValueError("密码至少需要 6 个字符")
        return value

    @field_validator("role")
    @classmethod
    def role_is_valid(cls, value: str) -> str:
        if value not in ("student", "admin"):
            raise ValueError("角色只能是 student 或 admin")
        return value

    @field_validator("status")
    @classmethod
    def status_is_valid(cls, value: int) -> int:
        if value not in (0, 1):
            raise ValueError("状态只能是 0 或 1")
        return value


class UserAdminUpdateRequest(BaseModel):
    """管理员修改用户资料，可改角色和状态。"""

    name: str | None = None
    email: str | None = None
    phone: str | None = None
    avatar: str | None = None
    role: str | None = None
    status: int | None = None

    @field_validator("role")
    @classmethod
    def role_is_valid(cls, value: str | None) -> str | None:
        if value is not None and value not in ("student", "admin"):
            raise ValueError("角色只能是 student 或 admin")
        return value

    @field_validator("status")
    @classmethod
    def status_is_valid(cls, value: int | None) -> int | None:
        if value is not None and value not in (0, 1):
            raise ValueError("状态只能是 0 或 1")
        return value
