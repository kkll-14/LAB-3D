from pydantic import BaseModel, ConfigDict, field_validator


class EquipmentResponse(BaseModel):
    id: int
    lab_id: int
    lab_name: str | None = None
    name: str
    description: str | None = None
    img: str | None = None
    spec: str | None = None
    quantity: int
    status: int

    model_config = ConfigDict(from_attributes=True)


class EquipmentCreateRequest(BaseModel):
    lab_id: int
    name: str
    description: str | None = None
    img: str | None = None
    spec: str | None = None
    quantity: int = 1
    status: int = 1

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("设备名称不能为空")
        return value

    @field_validator("quantity")
    @classmethod
    def quantity_not_negative(cls, value: int) -> int:
        if value < 0:
            raise ValueError("数量不能为负数")
        return value

    @field_validator("status")
    @classmethod
    def status_is_valid(cls, value: int) -> int:
        if value not in (0, 1):
            raise ValueError("状态只能是 0 或 1")
        return value


class EquipmentUpdateRequest(BaseModel):
    lab_id: int | None = None
    name: str | None = None
    description: str | None = None
    img: str | None = None
    spec: str | None = None
    quantity: int | None = None
    status: int | None = None

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, value: str | None) -> str | None:
        if value is not None:
            value = value.strip()
            if not value:
                raise ValueError("设备名称不能为空")
        return value

    @field_validator("quantity")
    @classmethod
    def quantity_not_negative(cls, value: int | None) -> int | None:
        if value is not None and value < 0:
            raise ValueError("数量不能为负数")
        return value

    @field_validator("status")
    @classmethod
    def status_is_valid(cls, value: int | None) -> int | None:
        if value is not None and value not in (0, 1):
            raise ValueError("状态只能是 0 或 1")
        return value
