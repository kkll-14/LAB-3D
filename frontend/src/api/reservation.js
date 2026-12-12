import request from '@/utils/request'

export function getBusyPeriods(labId, date) {
  return request({
    url: '/api/reservation/availability',
    method: 'get',
    params: { lab_id: labId, date }
  })
}

export function createReservation(data) {
  return request({ url: '/api/reservation', method: 'post', data })
}

export function getMyReservations(params) {
  return request({ url: '/api/reservation/my', method: 'get', params })
}

export function cancelReservation(reservationId) {
  return request({
    url: `/api/reservation/${reservationId}/cancel`,
    method: 'put'
  })
}

export function getReservationList(params) {
  return request({ url: '/api/reservation/list', method: 'get', params })
}

export function auditReservation(reservationId, status) {
  return request({
    url: `/api/reservation/${reservationId}/audit`,
    method: 'put',
    data: { status }
  })
}
