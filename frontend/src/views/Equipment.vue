<template>
  <div>
    <div class="page-header">
      <h2>设备管理</h2>
      <el-button type="primary" @click="openCreate">新增设备</el-button>
    </div>

    <el-form inline>
      <el-form-item label="实验室">
        <el-select
          v-model="query.lab_id"
          clearable
          placeholder="全部"
          style="width: 180px"
        >
          <el-option
            v-for="lab in labs"
            :key="lab.id"
            :label="lab.name"
            :value="lab.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="关键词">
        <el-input
          v-model="query.keywords"
          placeholder="设备名称或型号"
          clearable
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="lab_name" label="所属实验室" min-width="140" />
      <el-table-column prop="name" label="设备名称" min-width="140" />
      <el-table-column prop="spec" label="型号规格" min-width="140" />
      <el-table-column prop="quantity" label="数量" width="80" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'warning'">
            {{ row.status === 1 ? '正常' : '维修' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑设备' : '新增设备'" width="520px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="实验室" prop="lab_id">
          <el-select v-model="form.lab_id" style="width: 100%">
            <el-option
              v-for="lab in labs"
              :key="lab.id"
              :label="lab.name"
              :value="lab.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="设备名称" prop="name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="型号规格">
          <el-input v-model="form.spec" />
        </el-form-item>
        <el-form-item label="数量">
          <el-input-number v-model="form.quantity" :min="0" :max="10000" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="图片">
          <el-upload
            :show-file-list="false"
            :http-request="handleImageUpload"
            accept="image/*"
          >
            <el-button>上传图片</el-button>
          </el-upload>
          <el-image
            v-if="form.img"
            :src="fileUrl(form.img)"
            style="width: 70px; height: 70px; margin-left: 12px"
            fit="cover"
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="form.status"
            :active-value="1"
            :inactive-value="0"
            active-text="正常"
            inactive-text="维修"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'
import { fileUrl } from '@/utils/file'
import { getLabList } from '@/api/lab'
import {
  createEquipment,
  deleteEquipment,
  getEquipmentList,
  updateEquipment,
} from '@/api/equipment'

const loading = ref(false)
const submitting = ref(false)
const rows = ref([])
const labs = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const formRef = ref()
const editingId = ref(null)

const query = reactive({
  page: 1,
  page_size: 10,
  keywords: '',
  lab_id: undefined,
})

const form = reactive({
  lab_id: undefined,
  name: '',
  spec: '',
  quantity: 1,
  description: '',
  img: '',
  status: 1,
})

const isEdit = computed(() => editingId.value !== null)

const rules = {
  lab_id: [{ required: true, message: '请选择实验室', trigger: 'change' }],
  name: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
}

async function loadLabs() {
  const res = await getLabList({ page: 1, page_size: 100 })
  labs.value = res.data.list || []
}

async function load() {
  loading.value = true
  try {
    const res = await getEquipmentList(query)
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

function resetSearch() {
  query.keywords = ''
  query.lab_id = undefined
  search()
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    lab_id: query.lab_id || (labs.value[0] && labs.value[0].id),
    name: '',
    spec: '',
    quantity: 1,
    description: '',
    img: '',
    status: 1,
  })
  dialogVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    lab_id: row.lab_id,
    name: row.name,
    spec: row.spec || '',
    quantity: row.quantity,
    description: row.description || '',
    img: row.img || '',
    status: row.status,
  })
  dialogVisible.value = true
}

async function handleImageUpload(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  try {
    const res = await request({
      url: '/api/files/upload',
      method: 'post',
      data: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    form.img = res.data.url
    ElMessage.success('图片上传成功')
    options.onSuccess(res)
  } catch (error) {
    options.onError(error)
  }
}

async function submit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    if (isEdit.value) {
      await updateEquipment(editingId.value, { ...form })
      ElMessage.success('修改成功')
    } else {
      await createEquipment({ ...form })
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    load()
  } finally {
    submitting.value = false
  }
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除设备「${row.name}」吗？`, '提示', {
    type: 'warning',
  })
  await deleteEquipment(row.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(async () => {
  await loadLabs()
  await load()
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
</style>
