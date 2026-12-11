<template>
  <div>
    <h2 style="margin-bottom: 20px">个人中心</h2>

    <el-row :gutter="16">
      <el-col :xs="24" :md="12" style="margin-bottom: 16px">
        <el-card header="基本资料">
          <el-form
            ref="infoFormRef"
            :model="infoForm"
            :rules="infoRules"
            label-width="90px"
          >
            <el-form-item label="头像">
              <el-upload
                class="avatar-uploader"
                :show-file-list="false"
                :http-request="handleAvatarUpload"
                accept="image/*"
              >
                <img
                  v-if="infoForm.avatar"
                  :src="fileUrl(infoForm.avatar)"
                  class="avatar"
                  alt="头像"
                />
                <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
              </el-upload>
            </el-form-item>
            <el-form-item label="账号">
              <el-input v-model="infoForm.username" disabled />
            </el-form-item>
            <el-form-item label="姓名" prop="name">
              <el-input v-model="infoForm.name" placeholder="请输入姓名" />
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="infoForm.email" placeholder="请输入邮箱" />
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="infoForm.phone" placeholder="请输入手机号" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="saving" @click="saveInfo">
                保存资料
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :xs="24" :md="12" style="margin-bottom: 16px">
        <el-card header="修改密码">
          <el-form
            ref="pwdFormRef"
            :model="pwdForm"
            :rules="pwdRules"
            label-width="100px"
          >
            <el-form-item label="原密码" prop="old_password">
              <el-input
                v-model="pwdForm.old_password"
                type="password"
                show-password
              />
            </el-form-item>
            <el-form-item label="新密码" prop="new_password">
              <el-input
                v-model="pwdForm.new_password"
                type="password"
                show-password
              />
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirm_password">
              <el-input
                v-model="pwdForm.confirm_password"
                type="password"
                show-password
              />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="changing" @click="changePassword">
                修改密码
              </el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { fileUrl } from '@/utils/file'
import { getUserInfo, updateUserInfo, updatePassword } from '@/api/user'
import { useUser } from '@/utils/user'

const { updateUser } = useUser()
const infoFormRef = ref()
const pwdFormRef = ref()
const saving = ref(false)
const changing = ref(false)

const infoForm = reactive({
  username: '',
  name: '',
  email: '',
  phone: '',
  avatar: '',
})

const pwdForm = reactive({
  old_password: '',
  new_password: '',
  confirm_password: '',
})

const infoRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
}

const validateConfirm = (rule, value, callback) => {
  if (value !== pwdForm.new_password) {
    callback(new Error('两次输入的新密码不一致'))
  } else {
    callback()
  }
}

const pwdRules = {
  old_password: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  new_password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '新密码至少 6 位', trigger: 'blur' },
  ],
  confirm_password: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' },
  ],
}

async function loadUser() {
  const res = await getUserInfo()
  Object.assign(infoForm, res.data)
}

async function handleAvatarUpload(options) {
  const formData = new FormData()
  formData.append('file', options.file)
  try {
    const res = await request({
      url: '/api/files/upload',
      method: 'post',
      data: formData,
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    infoForm.avatar = res.data.url
    ElMessage.success('头像上传成功，记得保存资料')
    options.onSuccess(res)
  } catch (error) {
    options.onError(error)
  }
}

async function saveInfo() {
  await infoFormRef.value.validate()
  saving.value = true
  try {
    const res = await updateUserInfo({
      name: infoForm.name,
      email: infoForm.email,
      phone: infoForm.phone,
      avatar: infoForm.avatar,
    })
    updateUser(res.data)
    ElMessage.success(res.message || '资料修改成功')
  } finally {
    saving.value = false
  }
}

async function changePassword() {
  await pwdFormRef.value.validate()
  changing.value = true
  try {
    const res = await updatePassword({
      old_password: pwdForm.old_password,
      new_password: pwdForm.new_password,
    })
    ElMessage.success(res.message || '密码修改成功')
    pwdForm.old_password = ''
    pwdForm.new_password = ''
    pwdForm.confirm_password = ''
  } finally {
    changing.value = false
  }
}

onMounted(loadUser)
</script>

<style scoped>
.avatar-uploader :deep(.el-upload) {
  width: 92px;
  height: 92px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar {
  width: 90px;
  height: 90px;
  border-radius: 6px;
  object-fit: cover;
}
.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
}
</style>
