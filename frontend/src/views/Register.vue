<template>
  <div class="auth-page">
    <div class="auth-layout">
      <section class="auth-overview" aria-label="系统介绍">
        <div class="auth-brand">
          <img class="auth-logo" src="@/assets/imgs/flask.svg" alt="智能实验室预约系统" />
          <span>智能实验室预约系统</span>
        </div>

        <h1>从这里，预约下一场实验</h1>
        <p class="auth-lead">浏览实验室、预约设备，或向实验室助手咨询开放时段。</p>
        <img class="model" src="@/assets/imgs/lab-preview.webp" alt="实验室空间示意" />
      </section>

      <section class="auth-card" aria-label="账号注册">
        <div class="card-head">
          <h2>注册账号</h2>
          <p>填写基本信息完成注册</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="register"
        >
          <el-form-item label="账号" prop="username">
            <el-input
              v-model="form.username"
              size="large"
              placeholder="请输入账号"
              :prefix-icon="User"
              autocomplete="username"
            />
          </el-form-item>

          <el-form-item label="姓名（可选）" prop="name">
            <el-input
              v-model="form.name"
              size="large"
              placeholder="请输入姓名"
              :prefix-icon="Postcard"
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              size="large"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="new-password"
            />
          </el-form-item>

          <el-form-item label="确认密码" prop="confirm_password">
            <el-input
              v-model="form.confirm_password"
              type="password"
              size="large"
              placeholder="请再次输入密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="new-password"
              @keyup.enter="register"
            />
          </el-form-item>

          <el-button
            size="large"
            type="primary"
            native-type="submit"
            class="submit-btn"
            :loading="loading"
          >
            注册
          </el-button>
        </el-form>

        <div class="auth-switch">
          已有账号？
          <router-link to="/login">返回登录</router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { Lock, Postcard, User } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import router from '@/router'
import { registerApi } from '@/api/auth'

const formRef = ref()

const form = reactive({
  username: '',
  name: '',
  password: '',
  confirm_password: ''
})

const validateConfirm = (_rule, value, callback) => {
  if (!value) {
    callback(new Error('请确认密码'))
  } else if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  confirm_password: [{ validator: validateConfirm, trigger: 'blur' }]
}

const loading = ref(false)

const register = async () => {
  if (loading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const res = await registerApi(form)

    if (res.code === 200) {
      ElMessage.success(res.message || '注册成功')
      await router.push('/login')
    }
  } catch (error) {
    console.error('注册请求未完成：', error)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped src="@/assets/css/auth.css"></style>
