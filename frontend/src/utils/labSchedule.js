const pad = (value) => String(value).padStart(2, '0')

export function localDate(value) {
  return [value.getFullYear(), pad(value.getMonth() + 1), pad(value.getDate())].join('-')
}

export function clock(minutes) {
  return pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60)
}

function minutes(value, fallback) {
  const match = /^(\d{1,2}):(\d{2})(?::00)?$/.exec(value?.trim())
  if (!match || +match[1] > 23 || +match[2] > 59) return fallback
  return +match[1] * 60 + +match[2]
}

export function openHours(lab) {
  return [minutes(lab.open_time, 0), minutes(lab.close_time, 1439)]
}

export function initialSlot(lab, now) {
  const [open, close] = openHours(lab)
  const date = new Date(now)
  let start = Math.max(open, Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30)
  if (start >= close) {
    date.setDate(date.getDate() + 1)
    start = open
  }
  return { date: localDate(date), start: clock(start), end: clock(Math.min(start + 60, close)) }
}

export function schedule(lab, slot, now, periods) {
  const [open, close] = openHours(lab)
  const today = localDate(now)
  const earliest =
    slot.date === today ? Math.max(open, now.getHours() * 60 + now.getMinutes()) : open
  const start = minutes(slot.start, -1),
    end = minutes(slot.end, -1)
  let issue = ''
  if (!slot.date || start < 0 || end < 0) issue = '请选择日期和起止时间'
  else if (start >= end) issue = '结束时间须晚于开始时间'
  else if (start < open || end > close) issue = '请选择开放时间内的时段'
  else if (slot.date < today || start < earliest) issue = '请选择尚未开始的时段'

  const busy = new Map()
  for (const row of periods) {
    const id = row.equipment_id
    if (!busy.has(id)) busy.set(id, [])
    busy.get(id).push([minutes(row.start_time, 0), minutes(row.end_time, 1439)])
  }
  function isBusy(id) {
    return busy.get(id)?.some(([from, to]) => from < end && to > start) || false
  }
  function freePeriods(id) {
    if (!slot.date || slot.date < today) return []
    const ranges = []
    let cursor = earliest
    for (const [from, to] of (busy.get(id) || []).sort((a, b) => a[0] - b[0])) {
      if (cursor >= close) break
      if (from > cursor) ranges.push([cursor, Math.min(from, close)])
      cursor = Math.max(cursor, to)
    }
    if (cursor < close) ranges.push([cursor, close])
    return ranges
  }
  return { issue, isBusy, freePeriods }
}

// 只忽略整条占位内容。保留含有“更新后”等字样的有效使用说明。
export function descriptionOf(resource) {
  const text = resource?.description?.trim() || ''
  const placeholder =
    /^(?:(?:更新|修改|调整|编辑|优化)(?:后|过)的?|新(?:版|的)?|测试(?:用|数据)?|演示|示例|占位)?(?:实验室|设备)?(?:简介|介绍|描述|说明|内容|信息)?[。.!！]*$/
  return placeholder.test(text) ||
    /^(暂无(?:简介|描述)?|待补充|test|null|undefined|[-—]+)$/i.test(text)
    ? ''
    : text
}
