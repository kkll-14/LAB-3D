import { computed, onMounted, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getLabList } from '@/api/lab'
import { getEquipmentList } from '@/api/equipment'
import { createReservation, getBusyPeriods } from '@/api/reservation'
import { initialSlot, schedule } from '@/utils/labSchedule'

const states = {
  free: { label: '可预约', color: '#418362' },
  busy: { label: '已占用', color: '#c34c41' },
  repair: { label: '维修中', color: '#87847f' },
  none: { label: '暂无库存', color: '#87847f' },
  invalid: { label: '待选时段', color: '#978875' },
  loading: { label: '查询中', color: '#978875' },
  failed: { label: '查询失败', color: '#978875' }
}

async function getAll(fetchPage, params) {
  const rows = []
  for (let page = 1; ; page++) {
    const { data } = await fetchPage({ ...params, page, page_size: 100 })
    rows.push(...data.list)
    if (data.list.length < 100 || rows.length >= data.total) return rows
  }
}

export function useLabBooking() {
  const labs = ref([]),
    labId = ref(null),
    equipment = ref([])
  const loading = ref(true),
    loadError = ref(false),
    equipmentError = ref(false)
  const busy = ref([]),
    periodState = ref('loading'),
    now = ref(new Date())
  const lab = computed(() => labs.value.find((item) => item.id === labId.value))
  const slot = reactive({ date: '', start: '', end: '' })
  const selectedId = ref(null),
    page = ref(0)
  const reviewing = ref(false),
    submitting = ref(false),
    remark = ref('')
  const day = computed(() => schedule(lab.value, slot, now.value, busy.value))
  const free = computed(() => day.value.freePeriods(selectedId.value))
  const pages = computed(() => Math.ceil(equipment.value.length / 4))
  let equipmentRequest = 0,
    periodRequest = 0,
    timer

  async function loadLabs() {
    loading.value = true
    loadError.value = false
    try {
      labs.value = await getAll(getLabList, { status: 1 })
      labId.value = labs.value[0]?.id ?? null
    } catch {
      loadError.value = true
    } finally {
      loading.value = false
    }
  }
  async function loadEquipment() {
    const request = ++equipmentRequest
    equipmentError.value = false
    try {
      const items = await getAll(getEquipmentList, { lab_id: labId.value })
      if (request === equipmentRequest) equipment.value = items
    } catch {
      if (request === equipmentRequest) equipmentError.value = true
    }
  }
  async function loadPeriods(silent = false) {
    const request = ++periodRequest
    if (!lab.value || !slot.date) return
    if (!silent) {
      busy.value = []
      periodState.value = 'loading'
    }
    try {
      const { data } = await getBusyPeriods(labId.value, slot.date)
      if (request === periodRequest) {
        busy.value = data
        periodState.value = 'ready'
      }
    } catch {
      if (request === periodRequest) periodState.value = 'failed'
    }
  }
  watch(
    labId,
    () => {
      equipment.value = []
      selectedId.value = null
      page.value = 0
      reviewing.value = false
      remark.value = ''
      if (!lab.value) return
      Object.assign(slot, initialSlot(lab.value, new Date()))
      loadEquipment()
    },
    { flush: 'sync' }
  )
  watch([labId, () => slot.date], () => loadPeriods())

  function refresh() {
    if (document.hidden || !lab.value || submitting.value) return
    now.value = new Date()
    if (periodState.value === 'ready') loadPeriods(true)
  }
  onMounted(() => {
    loadLabs()
    timer = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
  })
  onBeforeUnmount(() => {
    clearInterval(timer)
    window.removeEventListener('focus', refresh)
  })

  function stateOf(item) {
    if (item?.status !== undefined && item.status !== 1) return 'repair'
    if (item?.quantity === 0) return 'none'
    if (periodState.value !== 'ready') return periodState.value
    if (day.value.issue) return 'invalid'
    return day.value.isBusy(item?.id ?? null) ? 'busy' : 'free'
  }
  function resource(item, number) {
    const state = stateOf(item)
    const id = item?.id ?? null
    return {
      id,
      number,
      name: item?.name ?? '整间实验室',
      item,
      state,
      ...states[state],
      selected: selectedId.value === id
    }
  }
  const resources = computed(() => [
    resource(null, 0),
    ...equipment.value.map((item, i) => resource(item, i + 1))
  ])
  const sceneItems = computed(() => [
    resources.value[0],
    ...resources.value.slice(page.value * 4 + 1, page.value * 4 + 5)
  ])
  const selected = computed(() => resources.value.find((item) => item.selected))
  const canBook = computed(() => selected.value?.state === 'free')
  function changePage(next) {
    page.value = next
    selectedId.value = null
  }
  function select(id) {
    if (id === selectedId.value) {
      if (canBook.value) reviewing.value = true
      return
    }
    const index = equipment.value.findIndex((item) => item.id === id)
    if (id !== null && index < 0) return
    if (index >= 0) page.value = Math.floor(index / 4)
    selectedId.value = id
    remark.value = ''
  }
  async function submit() {
    now.value = new Date()
    if (submitting.value || !canBook.value) return
    submitting.value = true
    try {
      const result = await createReservation({
        lab_id: labId.value,
        equipment_id: selectedId.value,
        date: slot.date,
        start_time: slot.start,
        end_time: slot.end,
        remark: remark.value.trim()
      })
      reviewing.value = false
      remark.value = ''
      ElMessage.success(result.message || '预约已提交，等待审核')
    } catch {
      // 请求层已显示原因。重新查询，避免保留已被其他人占用的时段。
    } finally {
      submitting.value = false
      await loadPeriods()
    }
  }
  return {
    labs,
    labId,
    lab,
    loading,
    loadError,
    loadLabs,
    equipmentError,
    loadEquipment,
    slot,
    periodState,
    loadPeriods,
    day,
    free,
    resources,
    sceneItems,
    selected,
    select,
    page,
    pages,
    changePage,
    canBook,
    reviewing,
    remark,
    submitting,
    submit
  }
}
