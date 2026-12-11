<template>
  <div class="auth-page">
    <div class="auth-layout">
      <section class="auth-overview" aria-label="系统介绍">
        <div class="auth-brand">
          <img class="auth-logo" src="@/assets/imgs/logo.png" alt="智能实验室预约系统" />
          <span>智能实验室预约系统</span>
        </div>

        <h1>3D 实验室空间俯视图与对话式智能预约</h1>
        <p class="auth-lead">
          登录后直接进入可交互的 3D 实验室俯视图控制台，点击场景中的实验室区域、仪器台或中央 AI 核心岛即可完成规则检索、资源管理与预约审核。
        </p>

        <ul class="feature-list">
          <li>
            <span class="feature-num">01</span>
            <div>
              <strong>知识库规则检索</strong>
              <p>实时查询实验室预约规则与安全使用规范。</p>
            </div>
          </li>
          <li>
            <span class="feature-num">02</span>
            <div>
              <strong>对话式预约与人工确认</strong>
              <p>自动核对开放实验室、可用设备与时段冲突，生成待确认预约草稿后由用户确认提交。</p>
            </div>
          </li>
          <li>
            <span class="feature-num">03</span>
            <div>
              <strong>全流程角色协同</strong>
              <p>学生在线提交与跟踪预约进度，管理员统一维护实验室、设备并审核申请。</p>
            </div>
          </li>
        </ul>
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
  password: '',
})

const rules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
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
      await router.push('/manager/home')
    }
  } catch (error) {
    console.error('登录请求未完成：', error)
  } finally {
    loadingValue.value = false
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
  margin-bottom: 22px;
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
  margin-top: 6px;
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
