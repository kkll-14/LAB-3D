import request from '@/utils/request'

export function getEquipmentList(params) {
  return request({ url: '/api/equipment/list', method: 'get', params })
}

export function createEquipment(data) {
  return request({ url: '/api/equipment', method: 'post', data })
}

export function updateEquipment(equipmentId, data) {
  return request({ url: `/api/equipment/${equipmentId}`, method: 'put', data })
}

export function deleteEquipment(equipmentId) {
  return request({ url: `/api/equipment/${equipmentId}`, method: 'delete' })
}
