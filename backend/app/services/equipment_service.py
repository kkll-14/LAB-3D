from operator import or_

from sqlalchemy.orm import Session

from app.common.exceptions import BusinessException
from app.common.response import PageResponse
from app.models.equipment import Equipment
from app.models.lab import Lab
from app.models.reservation import Reservation
from app.schemas.equipment import (
    EquipmentCreateRequest,
    EquipmentResponse,
    EquipmentUpdateRequest,
)


def _get_lab(db: Session, lab_id: int) -> Lab:
    lab = db.query(Lab).filter(Lab.id == lab_id).first()
    if not lab:
        raise BusinessException(message="所属实验室不存在")
    return lab


def _check_name_unique(
    db: Session, lab_id: int, name: str, exclude_id: int | None = None
) -> None:
    query = db.query(Equipment).filter(
        Equipment.lab_id == lab_id, Equipment.name == name
    )
    if exclude_id is not None:
        query = query.filter(Equipment.id != exclude_id)
    if query.first():
        raise BusinessException(message="该实验室已存在同名设备")


def _to_response(equipment: Equipment, lab_name: str | None) -> EquipmentResponse:
    return EquipmentResponse(
        id=equipment.id,
        lab_id=equipment.lab_id,
        lab_name=lab_name,
        name=equipment.name,
        description=equipment.description,
        img=equipment.img,
        spec=equipment.spec,
        quantity=equipment.quantity,
        status=equipment.status,
    )


def get_equipment_page_list(
    db: Session,
    page: int,
    page_size: int,
    keywords: str | None = None,
    lab_id: int | None = None,
) -> PageResponse:
    page = max(page, 1)
    page_size = min(max(page_size, 1), 100)

    query = db.query(Equipment, Lab.name).join(
        Lab, Equipment.lab_id == Lab.id
    )
    if keywords:
        like = f"%{keywords.strip()}%"
        query = query.filter(
            or_(Equipment.name.ilike(like), Equipment.spec.ilike(like))
        )
    if lab_id is not None:
        query = query.filter(Equipment.lab_id == lab_id)

    total = query.count()
    rows = (
        query.order_by(Equipment.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PageResponse(
        list=[_to_response(equipment, lab_name) for equipment, lab_name in rows],
        total=total,
    )


def get_equipment(db: Session, equipment_id: int) -> Equipment:
    equipment = (
        db.query(Equipment).filter(Equipment.id == equipment_id).first()
    )
    if not equipment:
        raise BusinessException(message="设备不存在")
    return equipment


def create_equipment(
    db: Session, data: EquipmentCreateRequest
) -> EquipmentResponse:
    _get_lab(db, data.lab_id)
    _check_name_unique(db, data.lab_id, data.name)

    equipment = Equipment(**data.model_dump())
    db.add(equipment)
    db.commit()
    db.refresh(equipment)
    lab_name = (
        db.query(Lab.name).filter(Lab.id == equipment.lab_id).scalar()
    )
    return _to_response(equipment, lab_name)


def update_equipment(
    db: Session, equipment_id: int, data: EquipmentUpdateRequest
) -> EquipmentResponse:
    equipment = get_equipment(db, equipment_id)
    payload = data.model_dump(exclude_none=True)

    lab_id = payload.get("lab_id", equipment.lab_id)
    name = payload.get("name", equipment.name)
    _get_lab(db, lab_id)
    _check_name_unique(db, lab_id, name, exclude_id=equipment_id)

    for key, value in payload.items():
        setattr(equipment, key, value)
    db.commit()
    db.refresh(equipment)
    lab_name = db.query(Lab.name).filter(Lab.id == lab_id).scalar()
    return _to_response(equipment, lab_name)


def delete_equipment(db: Session, equipment_id: int) -> None:
    equipment = get_equipment(db, equipment_id)
    reservation_count = (
        db.query(Reservation)
        .filter(Reservation.equipment_id == equipment_id)
        .count()
    )
    if reservation_count:
        raise BusinessException(message="该设备已有预约记录，不能删除")

    db.delete(equipment)
    db.commit()
