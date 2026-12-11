<template>
  <div>
    <h2 style="margin-bottom: 20px">实验室列表</h2>

    <el-empty v-if="labsFailed" description="实验室列表加载失败">
      <el-button @click="loadLabs">重试</el-button>
    </el-empty>
    <el-table v-else v-loading="loading" :data="labs" empty-text="暂无开放中的实验室" border>
      <el-table-column prop="name" label="实验室" min-width="160" />
      <el-table-column prop="location" label="位置" min-width="150" />
      <el-table-column prop="capacity" label="容纳人数" width="100" />
      <el-table-column label="开放时间" min-width="150">
        <template #default="{ row }">
          {{ row.open_time || '-' }} ~ {{ row.close_time || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="操作" width="240" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="showEquipment(row)">查看设备</el-button>
          <el-button link type="success" @click="openBooking(row, null)">预约实验室</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-dialog v-model="equipmentVisible" :title="`${currentLab?.name || ''} · 设备列表`" width="760px">
      <el-empty v-if="equipmentFailed" description="设备列表加载失败">
        <el-button @click="showEquipment(currentLab)">重试</el-button>
      </el-empty>
      <el-table v-else v-loading="equipmentLoading" :data="equipments" empty-text="该实验室暂无设备" border>
        <el-table-column prop="name" label="设备" min-width="140" />
        <el-table-column prop="spec" label="型号" min-width="140" />
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'warning'">
              {{ row.status === 1 ? '正常' : '维修' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button
              link
              type="success"
              :disabled="row.status !== 1"
              @click="openBooking(currentLab, row)"
            >
              预约设备
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <el-dialog v-model="bookingVisible" title="提交预约" width="520px">
      <el-form ref="bookingFormRef" :model="bookingForm" :rules="bookingRules" label-width="90px">
        <el-form-item label="实验室">
          <el-input :value="currentLab?.name" disabled />
        </el-form-item>
        <el-form-item label="设备">
          <el-input :value="currentEquipment?.name || '仅预约实验室'" disabled />
        </el-form-item>
        <el-form-item label="日期" prop="date">
          <el-date-picker
            v-model="bookingForm.date"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            :disabled-date="disabledPastDate"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="开始时间" prop="start_time">
          <el-time-picker
            v-model="bookingForm.start_time"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="开始"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="结束时间" prop="end_time">
          <el-time-picker
            v-model="bookingForm.end_time"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="结束"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="bookingForm.remark" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="bookingVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitBooking">提交预约</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getLabList } from '@/api/lab'
import { getEquipmentList } from '@/api/equipment'
import { createReservation } from '@/api/reservation'

const loading = ref(false)
const equipmentLoading = ref(false)
const labsFailed = ref(false)
const equipmentFailed = ref(false)
const submitting = ref(false)
const labs = ref([])
const equipments = ref([])
const currentLab = ref(null)
const currentEquipment = ref(null)
const equipmentVisible = ref(false)
const bookingVisible = ref(false)
const bookingFormRef = ref()
let equipmentRequest = 0

const bookingForm = reactive({
  date: '',
  start_time: '',
  end_time: '',
  remark: '',
})

const bookingRules = {
  date: [{ required: true, message: '请选择日期', trigger: 'change' }],
  start_time: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  end_time: [{ required: true, message: '请选择结束时间', trigger: 'change' }],
}

function disabledPastDate(date) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date.getTime() < today.getTime()
}

async function loadLabs() {
  loading.value = true
  labsFailed.value = false
  try {
    const res = await getLabList({ page: 1, page_size: 100, status: 1 })
    labs.value = res.data.list || []
  } catch {
    labsFailed.value = true
  } finally {
    loading.value = false
  }
}

async function showEquipment(lab) {
  const request = ++equipmentRequest
  currentLab.value = lab
  equipmentVisible.value = true
  equipmentLoading.value = true
  equipmentFailed.value = false
  equipments.value = []
  try {
    const res = await getEquipmentList({
      page: 1,
      page_size: 100,
      lab_id: lab.id,
    })
    if (request === equipmentRequest) equipments.value = res.data.list || []
  } catch {
    if (request === equipmentRequest) equipmentFailed.value = true
  } finally {
    if (request === equipmentRequest) equipmentLoading.value = false
  }
}

function openBooking(lab, equipment) {
  currentLab.value = lab
  currentEquipment.value = equipment
  bookingForm.date = ''
  bookingForm.start_time = ''
  bookingForm.end_time = ''
  bookingForm.remark = ''
  bookingVisible.value = true
}

async function submitBooking() {
  if (submitting.value) return
  submitting.value = true
  try {
    const valid = await bookingFormRef.value?.validate().catch(() => false)
    if (!valid) return
    if (bookingForm.start_time >= bookingForm.end_time) {
      ElMessage.warning('结束时间必须晚于开始时间')
      return
    }

    const res = await createReservation({
      lab_id: currentLab.value.id,
      equipment_id: currentEquipment.value?.id || null,
      date: bookingForm.date,
      start_time: bookingForm.start_time,
      end_time: bookingForm.end_time,
      remark: bookingForm.remark,
    })
    ElMessage.success(res.message || '预约已提交')
    bookingVisible.value = false
    equipmentVisible.value = false
  } catch {
    // 请求拦截器已提示原因，保留表单供用户修改或重试。
  } finally {
    submitting.value = false
  }
}

onMounted(loadLabs)
</script>
