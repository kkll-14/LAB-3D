from pydantic import BaseModel, ConfigDict, field_validator


class LabResponse(BaseModel):
    id: int
    name: str
    location: str | None = None
    capacity: int
    open_time: str | None = None
    close_time: str | None = None
    description: str | None = None
    img: str | None = None
    status: int

    model_config = ConfigDict(from_attributes=True)


class LabCreateRequest(BaseModel):
    name: str
    location: str | None = None
    capacity: int = 0
    open_time: str | None = None
    close_time: str | None = None
    description: str | None = None
    img: str | None = None
    status: int = 1

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("实验室名称不能为空")
        return value

    @field_validator("capacity")
    @classmethod
    def capacity_not_negative(cls, value: int) -> int:
        if value < 0:
            raise ValueError("容纳人数不能为负数")
        return value

    @field_validator("status")
    @classmethod
    def status_is_valid(cls, value: int) -> int:
        if value not in (0, 1):
            raise ValueError("状态只能是 0 或 1")
        return value


class LabUpdateRequest(BaseModel):
    name: str | None = None
    location: str | None = None
    capacity: int | None = None
    open_time: str | None = None
    close_time: str | None = None
    description: str | None = None
    img: str | None = None
    status: int | None = None

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str | None) -> str | None:
        if value is not None:
            value = value.strip()
            if not value:
                raise ValueError("实验室名称不能为空")
        return value

    @field_validator("capacity")
    @classmethod
    def capacity_not_negative(cls, value: int | None) -> int | None:
        if value is not None and value < 0:
            raise ValueError("容纳人数不能为负数")
        return value

    @field_validator("status")
    @classmethod
    def status_is_valid(cls, value: int | None) -> int | None:
        if value is not None and value not in (0, 1):
            raise ValueError("状态只能是 0 或 1")
        return value
