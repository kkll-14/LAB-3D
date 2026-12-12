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

      <section class="auth-card" aria-label="账号登录">
        <div class="card-head">
          <h2>账号登录</h2>
          <p>请输入账号和密码进入系统</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          @submit.prevent="login"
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

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              size="large"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="current-password"
              @keyup.enter="login"
            />
          </el-form-item>

          <el-button
            size="large"
            type="primary"
            native-type="submit"
            class="submit-btn"
            :loading="loadingValue"
          >
            登录
          </el-button>
        </el-form>

        <div class="auth-switch">
          还没有账号？
          <router-link to="/register">立即注册</router-link>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { Lock, User } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import router from '@/router'
import { loginApi } from '@/api/auth'
import { useUser } from '@/utils/user'

const { saveLoginData } = useUser()
const formRef = ref()

const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const loadingValue = ref(false)

const login = async () => {
  if (loadingValue.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loadingValue.value = true
  try {
    const res = await loginApi(form)

    if (res.code === 200) {
      saveLoginData(res.data)
      ElMessage.success(res.message || '登录成功')
      await router.push(res.data.user.role === 'admin' ? '/manager/home' : '/manager/lab-list')
    }
  } catch (error) {
    console.error('登录请求未完成：', error)
  } finally {
    loadingValue.value = false
  }
}
</script>

<style scoped src="@/assets/css/auth.css"></style>
