from operator import or_

from sqlalchemy.orm import Session

from app.common.exceptions import BusinessException
from app.common.response import PageResponse
from app.models.equipment import Equipment
from app.models.lab import Lab
from app.models.reservation import Reservation
from app.schemas.lab import LabCreateRequest, LabResponse, LabUpdateRequest


def _check_time_range(open_time: str | None, close_time: str | None) -> None:
    if open_time and close_time and open_time >= close_time:
        raise BusinessException(message="开放结束时间必须晚于开始时间")


def get_lab_page_list(
    db: Session,
    page: int,
    page_size: int,
    keywords: str | None = None,
    status: int | None = None,
) -> PageResponse:
    page = max(page, 1)
    page_size = min(max(page_size, 1), 100)

    query = db.query(Lab)
    if keywords:
        like = f"%{keywords.strip()}%"
        query = query.filter(
            or_(Lab.name.ilike(like), Lab.location.ilike(like))
        )
    if status is not None:
        query = query.filter(Lab.status == status)

    total = query.count()
    labs = (
        query.order_by(Lab.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PageResponse(
        list=[LabResponse.model_validate(lab) for lab in labs],
        total=total,
    )


def get_lab(db: Session, lab_id: int) -> Lab:
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise BusinessException(message="实验室不存在")
    return lab


def create_lab(db: Session, data: LabCreateRequest) -> LabResponse:
    exists = db.query(Lab).filter(Lab.name == data.name).first()
    if exists:
        raise BusinessException(message="实验室名称已存在")
    _check_time_range(data.open_time, data.close_time)

    lab = Lab(**data.model_dump())
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return LabResponse.model_validate(lab)


def update_lab(db: Session, lab_id: int, data: LabUpdateRequest) -> LabResponse:
    lab = get_lab(db, lab_id)
    payload = data.model_dump(exclude_none=True)

    new_name = payload.get("name")
    if new_name and new_name != lab.name:
        exists = (
            db.query(Lab)
            .filter(Lab.name == new_name, Lab.id != lab_id)
            .first()
        )
        if exists:
            raise BusinessException(message="实验室名称已存在")

    open_time = payload.get("open_time", lab.open_time)
    close_time = payload.get("close_time", lab.close_time)
    _check_time_range(open_time, close_time)

    for key, value in payload.items():
        setattr(lab, key, value)
    db.commit()
    db.refresh(lab)
    return LabResponse.model_validate(lab)


def delete_lab(db: Session, lab_id: int) -> None:
    lab = get_lab(db, lab_id)

    equipment_count = (
        db.query(Equipment).filter(Equipment.lab_id == lab_id).count()
    )
    if equipment_count:
        raise BusinessException(message="该实验室下还有设备，不能删除")

    reservation_count = (
        db.query(Reservation).filter(Reservation.lab_id == lab_id).count()
    )
    if reservation_count:
        raise BusinessException(message="该实验室已有预约记录，不能删除")

    db.delete(lab)
    db.commit()
