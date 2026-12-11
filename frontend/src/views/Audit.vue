<template>
  <div>
    <h2 style="margin-bottom: 20px">预约审核</h2>

    <el-form inline>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 140px">
          <el-option
            v-for="(item, key) in statusMap"
            :key="key"
            :label="item.label"
            :value="Number(key)"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="user_name" label="预约人" min-width="100" />
      <el-table-column prop="type" label="类型" width="90" />
      <el-table-column prop="lab_name" label="实验室" min-width="140" />
      <el-table-column prop="equipment_name" label="设备" min-width="120" />
      <el-table-column prop="date" label="日期" width="120" />
      <el-table-column label="时间" width="130">
        <template #default="{ row }">
          {{ row.start_time }} ~ {{ row.end_time }}
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusMap[row.status]?.type || 'info'">
            {{ statusMap[row.status]?.label || '未知' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="remark" label="备注" min-width="140" />
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <template v-if="row.status === 0">
            <el-button link type="success" @click="audit(row, 1)">通过</el-button>
            <el-button link type="danger" @click="audit(row, 2)">拒绝</el-button>
          </template>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="query.page"
      v-model:page-size="query.page_size"
      :total="total"
      :page-sizes="[10, 20, 50]"
      layout="total, sizes, prev, pager, next"
      style="margin-top: 16px; justify-content: flex-end"
      @current-change="load"
      @size-change="load"
    />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { auditReservation, getReservationList } from '@/api/reservation'

const statusMap = {
  0: { label: '待审核', type: 'warning' },
  1: { label: '已通过', type: 'success' },
  2: { label: '已拒绝', type: 'danger' },
  3: { label: '已取消', type: 'info' },
}

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const query = reactive({ page: 1, page_size: 10, status: 0 })

async function load() {
  loading.value = true
  try {
    const res = await getReservationList(query)
    rows.value = res.data.list || []
    total.value = res.data.total || 0
  } finally {
    loading.value = false
  }
}

function search() {
  query.page = 1
  load()
}

async function audit(row, status) {
  const action = status === 1 ? '通过' : '拒绝'
  await ElMessageBox.confirm(`确定${action}该预约吗？`, '提示', {
    type: 'warning',
  })
  await auditReservation(row.id, status)
  ElMessage.success(`已${action}`)
  load()
}

onMounted(load)
</script>
