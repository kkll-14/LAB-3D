from pydantic import BaseModel, ConfigDict, field_validator


class ReservationCreateRequest(BaseModel):
    lab_id: int
    equipment_id: int | None = None
    date: str
    start_time: str
    end_time: str
    remark: str | None = None

    @field_validator("date")
    @classmethod
    def date_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("预约日期不能为空")
        return value

    @field_validator("start_time", "end_time")
    @classmethod
    def time_not_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("预约时间不能为空")
        return value


class ReservationResponse(BaseModel):
    id: int
    user_id: int
    user_name: str | None = None
    lab_id: int
    lab_name: str | None = None
    equipment_id: int | None = None
    equipment_name: str | None = None
    type: str | None = None
    date: str
    start_time: str
    end_time: str
    remark: str | None = None
    status: int

    model_config = ConfigDict(from_attributes=True)


class AuditReservationRequest(BaseModel):
    status: int

    @field_validator("status")
    @classmethod
    def status_must_be_1_or_2(cls, value: int) -> int:
        if value not in (1, 2):
            raise ValueError("审核状态只能是 1（通过）或 2（拒绝）")
        return value
