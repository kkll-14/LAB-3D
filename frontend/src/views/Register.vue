<template>
  <div class="auth-page">
    <div class="auth-layout">
      <section class="auth-overview" aria-label="系统介绍">
        <div class="auth-brand">
          <img class="auth-logo" src="@/assets/imgs/logo.png" alt="智能实验室预约系统" />
          <span>智能实验室预约系统</span>
        </div>

        <h1>创建账号，开始使用实验室预约与助手服务</h1>
        <p class="auth-lead">
          注册后可在线浏览开放实验室与设备状态，通过实验室助手快速查询预约规则并生成待确认预约单。
        </p>

        <ul class="feature-list">
          <li>
            <span class="feature-num">01</span>
            <div>
              <strong>快速了解开放资源</strong>
              <p>一站查看开放中的实验室、可容纳人数、开放时段与可用设备。</p>
            </div>
          </li>
          <li>
            <span class="feature-num">02</span>
            <div>
              <strong>智能助手辅助预约</strong>
              <p>自然语言描述时间与实验需求，自动检查冲突并生成预约草稿。</p>
            </div>
          </li>
        </ul>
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
  confirm_password: '',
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
  confirm_password: [{ validator: validateConfirm, trigger: 'blur' }],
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

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: var(--lab-bg);
}

.auth-layout {
  width: 100%;
  max-width: 940px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(320px, 390px);
  gap: 36px;
  align-items: center;
}

.auth-overview {
  padding-right: 12px;
}

.auth-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 600;
  color: var(--lab-text);
  margin-bottom: 20px;
}

.auth-logo {
  width: 30px;
  height: 30px;
  object-fit: contain;
}

.auth-overview h1 {
  font-size: clamp(24px, 3vw, 30px);
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -0.015em;
  color: var(--lab-text);
}

.auth-lead {
  margin-top: 12px;
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--lab-text-secondary);
}

.feature-list {
  margin-top: 26px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.feature-list li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-md);
}

.feature-num {
  font-family: var(--lab-font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--lab-accent);
  background: var(--lab-accent-soft);
  padding: 2px 6px;
  border-radius: 4px;
  flex-shrink: 0;
  margin-top: 2px;
}

.feature-list strong {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--lab-text);
}

.feature-list p {
  margin-top: 3px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--lab-text-secondary);
}

.auth-card {
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-lg);
  box-shadow: var(--lab-shadow-md);
  padding: 28px 26px;
}

.card-head {
  margin-bottom: 20px;
}

.card-head h2 {
  font-size: 20px;
  font-weight: 600;
  color: var(--lab-text);
}

.card-head p {
  margin-top: 4px;
  font-size: 13px;
  color: var(--lab-text-secondary);
}

.submit-btn {
  width: 100%;
  margin-top: 4px;
}

.auth-switch {
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--lab-border);
  text-align: center;
  font-size: 13px;
  color: var(--lab-text-secondary);
}

.auth-switch a {
  color: var(--lab-accent);
  font-weight: 500;
  margin-left: 4px;
}

.auth-switch a:hover {
  text-decoration: underline;
}

@media (max-width: 840px) {
  .auth-layout {
    grid-template-columns: 1fr;
    max-width: 440px;
    gap: 20px;
  }

  .auth-overview {
    padding-right: 0;
  }

  .feature-list {
    display: none;
  }
}
</style>
