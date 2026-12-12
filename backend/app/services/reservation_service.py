import asyncio
from datetime import date as Date, datetime, time

from sqlalchemy.orm import Session

from app.common.exceptions import BusinessException
from app.common.response import PageResponse
from app.database import SessionLocal
from app.models.equipment import Equipment
from app.models.lab import Lab
from app.models.reservation import Reservation
from app.models.user import User
from app.schemas.reservation import ReservationCreateRequest, ReservationResponse


BLOCKING_STATUSES = (0, 1)


def get_busy_periods(db: Session, lab_id: int, day: Date) -> list[dict]:
    lab = db.query(Lab.id).filter(Lab.id == lab_id, Lab.status == 1).first()
    if not lab:
        raise BusinessException(message="该实验室暂未开放")

    # 只查询排期需要的三列，不读取预约人、预约编号或备注。
    rows = (
        db.query(Reservation.equipment_id, Reservation.start_time, Reservation.end_time)
        .filter(
            Reservation.lab_id == lab_id,
            Reservation.date == day.isoformat(),
            Reservation.status.in_(BLOCKING_STATUSES),
        )
        .order_by(Reservation.start_time)
        .all()
    )
    return [dict(row._mapping) for row in rows]


def _to_response(item: Reservation) -> ReservationResponse:
    return ReservationResponse(
        id=item.id,
        user_id=item.user_id,
        user_name=item.user.username if item.user else None,
        lab_id=item.lab_id,
        lab_name=item.lab.name if item.lab else None,
        equipment_id=item.equipment_id,
        equipment_name=item.equipment.name if item.equipment else None,
        type="设备" if item.equipment_id else "实验室",
        date=item.date,
        start_time=item.start_time,
        end_time=item.end_time,
        remark=item.remark,
        status=item.status,
    )


def _normalize_hhmm(value: str | None) -> str | None:
    """把时间规范化为补零的 HH:MM，无法解析时返回 None。"""
    if not value:
        return None
    try:
        return datetime.strptime(value.strip(), "%H:%M").strftime("%H:%M")
    except ValueError:
        return None


def _parse_date_time(
    date: str, start_time: str, end_time: str
) -> tuple[str, str, str]:
    """校验并规范化日期/时间，返回 (YYYY-MM-DD, HH:MM, HH:MM)。"""
    try:
        parsed_date = datetime.strptime(date.strip(), "%Y-%m-%d").date()
    except ValueError as exc:
        raise BusinessException(message="预约日期格式应为 YYYY-MM-DD") from exc

    parsed_times: list[time] = []
    for value in (start_time, end_time):
        try:
            parsed_times.append(datetime.strptime(value.strip(), "%H:%M").time())
        except ValueError as exc:
            raise BusinessException(message="预约时间格式应为 HH:MM") from exc

    return (
        parsed_date.strftime("%Y-%m-%d"),
        parsed_times[0].strftime("%H:%M"),
        parsed_times[1].strftime("%H:%M"),
    )


def validate_reservation(
    db: Session, data: ReservationCreateRequest, *, lock_lab: bool = False
) -> tuple[str, str, str]:
    date, start_time, end_time = _parse_date_time(
        data.date, data.start_time, data.end_time
    )

    if start_time >= end_time:
        raise BusinessException(message="结束时间必须晚于开始时间")

    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    current_time = now.strftime("%H:%M")
    if date < today or (date == today and start_time < current_time):
        raise BusinessException(message="不能预约过去的时间")

    lab_query = db.query(Lab).filter(Lab.id == data.lab_id)
    if lock_lab:
        lab_query = lab_query.with_for_update()
    lab = lab_query.first()
    if not lab:
        raise BusinessException(message="实验室不存在")
    if lab.status != 1:
        raise BusinessException(message="该实验室已关闭，暂不可预约")
    open_time = _normalize_hhmm(lab.open_time)
    close_time = _normalize_hhmm(lab.close_time)
    if open_time and start_time < open_time:
        raise BusinessException(message=f"实验室 {lab.open_time} 才开放")
    if close_time and end_time > close_time:
        raise BusinessException(message=f"实验室 {lab.close_time} 关闭")

    if data.equipment_id:
        equipment = (
            db.query(Equipment).filter(Equipment.id == data.equipment_id).first()
        )
        if not equipment:
            raise BusinessException(message="设备不存在")
        if equipment.status != 1:
            raise BusinessException(message="该设备维修中，暂不可预约")
        if equipment.lab_id != data.lab_id:
            raise BusinessException(message="设备不属于该实验室")

    conflict = db.query(Reservation).filter(
        Reservation.lab_id == data.lab_id,
        Reservation.date == date,
        Reservation.status.in_(BLOCKING_STATUSES),
        Reservation.start_time < end_time,
        Reservation.end_time > start_time,
    )
    if data.equipment_id:
        conflict = conflict.filter(Reservation.equipment_id == data.equipment_id)
    else:
        conflict = conflict.filter(Reservation.equipment_id.is_(None))

    if lock_lab:
        conflict = conflict.with_for_update()
    if conflict.first():
        raise BusinessException(message="该时段已被预约，请换一个时间")

    return date, start_time, end_time


def create_reservation(
    db: Session, current_user: User, data: ReservationCreateRequest, *, commit: bool = True
) -> ReservationResponse:
    date, start_time, end_time = validate_reservation(db, data, lock_lab=True)
    reservation = Reservation(
        user_id=current_user.id,
        lab_id=data.lab_id,
        equipment_id=data.equipment_id,
        date=date,
        start_time=start_time,
        end_time=end_time,
        remark=data.remark,
        status=0,
    )
    db.add(reservation)
    if commit:
        db.commit()
    else:
        db.flush()
    db.refresh(reservation)
    return _to_response(reservation)


def get_my_reservations(
    db: Session,
    current_user: User,
    page: int,
    page_size: int,
    status: int | None = None,
) -> PageResponse:
    page = max(page, 1)
    page_size = min(max(page_size, 1), 100)

    query = db.query(Reservation).filter(Reservation.user_id == current_user.id)
    if status is not None:
        query = query.filter(Reservation.status == status)

    total = query.count()
    items = (
        query.order_by(Reservation.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PageResponse(
        list=[_to_response(item) for item in items],
        total=total,
    )


def _change_pending_status(
    db: Session, item: Reservation, status: int, message: str
) -> ReservationResponse:
    updated = (
        db.query(Reservation)
        .filter(Reservation.id == item.id, Reservation.status == 0)
        .update({Reservation.status: status}, synchronize_session=False)
    )
    if not updated:
        raise BusinessException(message=message)

    db.commit()
    db.refresh(item)
    return _to_response(item)


def cancel_reservation(
    db: Session, current_user: User, reservation_id: int
) -> ReservationResponse:
    item = (
        db.query(Reservation)
        .filter(
            Reservation.id == reservation_id,
            Reservation.user_id == current_user.id,
        )
        .first()
    )
    if not item:
        raise BusinessException(message="预约不存在")

    return _change_pending_status(db, item, 3, "只有待审核的预约可以取消")


def get_reservation_page_list(
    db: Session,
    page: int,
    page_size: int,
    status: int | None = None,
) -> PageResponse:
    page = max(page, 1)
    page_size = min(max(page_size, 1), 100)

    query = db.query(Reservation)
    if status is not None:
        query = query.filter(Reservation.status == status)

    total = query.count()
    items = (
        query.order_by(Reservation.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PageResponse(
        list=[_to_response(item) for item in items],
        total=total,
    )


def audit_reservation(
    db: Session, reservation_id: int, status: int
) -> ReservationResponse:
    if status not in (1, 2):
        raise BusinessException(message="审核状态只能是 1 或 2")

    item = db.query(Reservation).filter(Reservation.id == reservation_id).first()
    if not item:
        raise BusinessException(message="预约不存在")

    return _change_pending_status(db, item, status, "只有待审核的预约可以审核")


def expire_pending_reservations():
    """扫描并批量取消已过期的待审核预约（status=0 -> status=3）"""
    db = SessionLocal()
    try:
        now = datetime.now()
        # 只查询待审核(status == 0)的记录；已通过/已拒绝/已取消不影响当天时段
        items = db.query(Reservation).filter(Reservation.status == 0).all()
        expired_ids = []

        for item in items:
            try:
                end_at = datetime.strptime(
                    f"{item.date} {item.end_time}", "%Y-%m-%d %H:%M"
                )
            except ValueError:
                # 脏数据跳过，避免整个扫描任务中断
                continue
            if end_at <= now:
                expired_ids.append(item.id)

        for offset in range(0, len(expired_ids), 500):
            db.query(Reservation).filter(
                Reservation.id.in_(expired_ids[offset : offset + 500]),
                Reservation.status == 0,
            ).update({Reservation.status: 3}, synchronize_session=False)
        if expired_ids:
            db.commit()
    finally:
        db.close()


async def run_expire_scan():
    """后台异步轮询器：每 60 秒执行一次过期预约扫描"""
    while True:
        # 同步数据库操作放到线程池，避免阻塞事件循环
        await asyncio.to_thread(expire_pending_reservations)
        await asyncio.sleep(60)
