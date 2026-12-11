<template>
  <div>
    <div class="page-header">
      <h2>实验室管理</h2>
      <el-button type="primary" @click="openCreate">新增实验室</el-button>
    </div>

    <el-form inline>
      <el-form-item label="关键词">
        <el-input
          v-model="query.keywords"
          placeholder="名称或位置"
          clearable
          @keyup.enter="search"
        />
      </el-form-item>
      <el-form-item label="状态">
        <el-select v-model="query.status" clearable placeholder="全部" style="width: 120px">
          <el-option label="开放" :value="1" />
          <el-option label="关闭" :value="0" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="search">查询</el-button>
        <el-button @click="resetSearch">重置</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="rows" border>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column label="封面" width="90">
        <template #default="{ row }">
          <el-image
            v-if="row.img"
            :src="fileUrl(row.img)"
            style="width: 52px; height: 52px"
            fit="cover"
          />
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="名称" min-width="140" />
      <el-table-column prop="location" label="位置" min-width="140" />
      <el-table-column prop="capacity" label="容纳人数" width="100" />
      <el-table-column label="开放时间" min-width="140">
        <template #default="{ row }">
          {{ row.open_time || '-' }} ~ {{ row.close_time || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? '开放' : '关闭' }}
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

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑实验室' : '新增实验室'" width="560px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="位置">
          <el-input v-model="form.location" />
        </el-form-item>
        <el-form-item label="容纳人数">
          <el-input-number v-model="form.capacity" :min="0" :max="1000" />
        </el-form-item>
        <el-form-item label="开放时间">
          <el-time-picker
            v-model="form.open_time"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="开始"
            style="width: 48%"
          />
          <span style="margin: 0 8px">~</span>
          <el-time-picker
            v-model="form.close_time"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="结束"
            style="width: 48%"
          />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="封面">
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
            active-text="开放"
            inactive-text="关闭"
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
import { createLab, deleteLab, getLabList, updateLab } from '@/api/lab'

const loading = ref(false)
const submitting = ref(false)
const rows = ref([])
const total = ref(0)
const dialogVisible = ref(false)
const formRef = ref()
const editingId = ref(null)

const query = reactive({ page: 1, page_size: 10, keywords: '', status: undefined })

const form = reactive({
  name: '',
  location: '',
  capacity: 20,
  open_time: '08:00',
  close_time: '22:00',
  description: '',
  img: '',
  status: 1,
})

const isEdit = computed(() => editingId.value !== null)

const rules = {
  name: [{ required: true, message: '请输入实验室名称', trigger: 'blur' }],
}

async function load() {
  loading.value = true
  try {
    const res = await getLabList(query)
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
  query.status = undefined
  search()
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    name: '',
    location: '',
    capacity: 20,
    open_time: '08:00',
    close_time: '22:00',
    description: '',
    img: '',
    status: 1,
  })
  dialogVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, {
    name: row.name,
    location: row.location || '',
    capacity: row.capacity,
    open_time: row.open_time || '',
    close_time: row.close_time || '',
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
      await updateLab(editingId.value, { ...form })
      ElMessage.success('修改成功')
    } else {
      await createLab({ ...form })
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    load()
  } finally {
    submitting.value = false
  }
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除实验室「${row.name}」吗？`, '提示', {
    type: 'warning',
  })
  await deleteLab(row.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(load)
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
</style>
