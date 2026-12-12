from datetime import date as Date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.common.response import Response
from app.database import get_db
from app.dependencies.auth import get_current_admin, get_current_user
from app.models.user import User
from app.schemas.reservation import (
    AuditReservationRequest,
    ReservationCreateRequest,
)
from app.services import reservation_service

router = APIRouter(prefix="/reservation", tags=["预约管理"])


@router.get("/availability")
def get_availability(
    date: Date,
    lab_id: int = Query(gt=0),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """返回开放实验室当天的占用区间，equipment_id 为空代表房间。"""
    return Response.success(data=reservation_service.get_busy_periods(db, lab_id, date))


@router.post("")
def create_reservation(
    data: ReservationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """提交预约。"""
    reservation = reservation_service.create_reservation(
        db, current_user, data
    )
    return Response.success(message="预约已提交，等待审核", data=reservation)


@router.get("/my")
def get_my_reservations(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    status: int | None = Query(None, ge=0, le=3),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """查看我的预约。"""
    data = reservation_service.get_my_reservations(
        db, current_user, page, page_size, status
    )
    return Response.success(data=data)


@router.put("/{reservation_id}/cancel")
def cancel_reservation(
    reservation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """取消自己的待审核预约。"""
    reservation = reservation_service.cancel_reservation(
        db, current_user, reservation_id
    )
    return Response.success(message="预约已取消", data=reservation)


@router.get("/list")
def get_reservation_list(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    status: int | None = Query(None, ge=0, le=3),
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员查看全部预约。"""
    data = reservation_service.get_reservation_page_list(
        db, page, page_size, status
    )
    return Response.success(data=data)


@router.put("/{reservation_id}/audit")
def audit_reservation(
    reservation_id: int,
    data: AuditReservationRequest,
    _: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """管理员审核预约：1 通过，2 拒绝。"""
    reservation = reservation_service.audit_reservation(
        db, reservation_id, data.status
    )
    return Response.success(message="审核完成", data=reservation)
