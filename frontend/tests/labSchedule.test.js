import test from 'node:test'
import assert from 'node:assert/strict'
import { descriptionOf, initialSlot, schedule } from '../src/utils/labSchedule.js'

const lab = { open_time: '08:00', close_time: '18:00' }
const now = new Date(2026, 11, 12, 12, 15)
const slot = { date: '2026-12-13', start: '10:00', end: '11:00' }
const busy = [
  { equipment_id: null, start_time: '09:00', end_time: '10:00' },
  { equipment_id: null, start_time: '11:00', end_time: '12:00' },
  { equipment_id: 3, start_time: '10:30', end_time: '11:30' }
]

test('整间和设备独立排期，首尾相接的时段可以预约', () => {
  const day = schedule(lab, slot, now, busy)
  assert.equal(day.issue, '')
  assert.equal(day.isBusy(null), false)
  assert.equal(day.isBusy(3), true)
  assert.equal(day.isBusy(4), false)
  assert.deepEqual(day.freePeriods(null), [[480, 540], [600, 660], [720, 1080]])
  assert.deepEqual(day.freePeriods(3), [[480, 630], [690, 1080]])
})

test('当天过滤过去时段，闭馆后默认次日开放时间', () => {
  const day = schedule(lab, { ...slot, date: '2026-12-12' }, now, busy)
  assert.ok(day.issue)
  assert.deepEqual(day.freePeriods(null), [[735, 1080]])
  assert.deepEqual(initialSlot(lab, new Date(2026, 11, 31, 19)), {
    date: '2027-01-01', start: '08:00', end: '09:00'
  })
  for (const change of [{start:'07:59'}, {end:'18:01'}, {end:'10:00'}, {date:''}]) {
    assert.ok(schedule(lab, { ...slot, ...change }, now, busy).issue)
  }
})

test('仅过滤占位简介，保留使用提示和有效描述', () => {
  for (const description of ['更新后的简介',' 修改后的设备描述。','测试简介','暂无','']) {
    assert.equal(descriptionOf({description}), '')
  }
  const description = '设备更新后，请重新校准。'
  assert.equal(descriptionOf({description}), description)
})
