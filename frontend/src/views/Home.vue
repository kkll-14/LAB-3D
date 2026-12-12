<template>
  <main class="lab-home">
    <header class="welcome-card">
      <div class="welcome-copy">
        <span class="role-label">{{ admin ? '管理员工作台' : '学生工作台' }}</span>
        <h2>你好，{{ userInfo?.name || userInfo?.username || '用户' }}</h2>
        <p>
          {{ admin ? '查看预约申请，管理实验室和设备。' : '选择实验室，查看开放时段和设备状态。' }}
        </p>
        <div class="welcome-actions">
          <el-button
            size="large"
            type="primary"
            @click="router.push(admin ? '/manager/audit' : '/manager/lab-list')"
          >
            {{ admin ? '审核预约' : '预约实验室' }} <el-icon><ArrowRight /></el-icon>
          </el-button>
          <el-button size="large" :icon="ChatDotRound" @click="router.push('/manager/ai-chat')"
            >实验室助手</el-button
          >
        </div>
      </div>
      <img class="welcome-model" src="@/assets/imgs/lab-preview.webp" alt="实验室空间示意" />
    </header>

    <section aria-label="预约概览" class="section-block">
      <div class="section-head">
        <h3>当前概览</h3>
        <span v-if="statsError" class="section-note">部分数据暂不可用</span>
      </div>
      <div class="stats">
        <RouterLink v-for="stat in statistics" :key="stat.label" :to="stat.route" class="stat-card">
          <div class="stat-icon">
            <el-icon><component :is="stat.icon" /></el-icon>
          </div>
          <div class="stat-body">
            <span class="stat-label">{{ stat.label }}</span>
            <strong class="stat-value">
              {{ statsLoading && stat.value === undefined ? '…' : (stat.value ?? '—') }}
            </strong>
          </div>
          <el-icon class="card-arrow"><ArrowRight /></el-icon>
        </RouterLink>
      </div>
    </section>

    <section aria-label="快捷入口" class="section-block">
      <div class="section-head">
        <h3>功能入口</h3>
      </div>
      <div class="shortcut-grid">
        <RouterLink
          v-for="item in shortcuts"
          :key="item.route"
          :to="item.route"
          :class="['shortcut-card', { 'is-featured': item.featured }]"
        >
          <div class="shortcut-icon">
            <el-icon><component :is="item.icon" /></el-icon>
          </div>
          <div class="shortcut-body">
            <strong>{{ item.label }}</strong>
            <p>{{ item.description }}</p>
          </div>
          <el-icon class="card-arrow"><ArrowRight /></el-icon>
        </RouterLink>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowRight,
  Calendar,
  ChatDotRound,
  DocumentChecked,
  OfficeBuilding,
  Tools,
  User
} from '@element-plus/icons-vue'
import { useUser } from '@/utils/user'
import { getLabList } from '@/api/lab'
import { getMyReservations, getReservationList } from '@/api/reservation'

const router = useRouter()
const { userInfo } = useUser()
const admin = computed(() => userInfo.value?.role === 'admin')

const labs = ref()
const own = ref()
const pending = ref()
const statsLoading = ref(true)
const statsError = ref(false)

const studentLinks = [
  {
    route: 'ai-chat',
    label: '实验室助手',
    description: '查询预约规则，查找实验室和设备',
    icon: ChatDotRound,
    featured: true
  },
  {
    route: 'lab-list',
    label: '实验室预约',
    description: '查看开放时间、设备状态并提交预约',
    icon: OfficeBuilding
  },
  {
    route: 'my-reservation',
    label: '我的预约',
    description: '查看审批进度或取消待审核预约',
    icon: Calendar
  }
]

const adminLinks = [
  {
    route: 'audit',
    label: '预约审核',
    description: '查看并审批预约申请',
    icon: DocumentChecked
  },
  {
    route: 'lab',
    label: '实验室管理',
    description: '设置开放时间和容纳人数',
    icon: OfficeBuilding
  },
  {
    route: 'equ',
    label: '设备列表管理',
    description: '管理设备数量和使用状态',
    icon: Tools
  },
  {
    route: 'user',
    label: '用户管理',
    description: '管理账号状态、角色与密码重置',
    icon: User
  }
]

const shortcuts = computed(() =>
  (admin.value ? [...studentLinks, ...adminLinks] : studentLinks).map((item) => ({
    ...item,
    route: `/manager/${item.route}`
  }))
)

const statistics = computed(() => {
  const results = [
    { label: '开放实验室', value: labs.value, icon: OfficeBuilding, route: '/manager/lab-list' },
    { label: '我的预约', value: own.value, icon: Calendar, route: '/manager/my-reservation' }
  ]
  if (admin.value) {
    results.push({
      label: '待审核预约',
      value: pending.value,
      icon: DocumentChecked,
      route: '/manager/audit'
    })
  }
  return results
})

onMounted(async () => {
  const page = { page: 1, page_size: 1 }
  const calls = [
    getLabList({ ...page, status: 1 }).then((res) => {
      labs.value = res.data.total
    }),
    getMyReservations(page).then((res) => {
      own.value = res.data.total
    })
  ]
  if (admin.value) {
    calls.push(
      getReservationList({ ...page, status: 0 }).then((res) => {
        pending.value = res.data.total
      })
    )
  }
  const results = await Promise.allSettled(calls)
  statsError.value = results.some((item) => item.status === 'rejected')
  statsLoading.value = false
})
</script>

<style scoped>
.lab-home {
  max-width: 1080px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.welcome-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 26px 5%;
  background: linear-gradient(115deg, #fffaf2, #f5e2ca);
  border: 1px solid var(--lab-border);

  border-radius: var(--lab-radius-lg);
  box-shadow: var(--lab-shadow-sm);
}

.welcome-model {
  width: 36%;
  max-width: 340px;
  filter: drop-shadow(0 10px 8px #80502726);
}
.welcome-copy {
  min-width: 0;
}

.role-label {
  display: inline-block;
  font-size: 12px;
  font-weight: 600;
  color: var(--lab-accent);
  margin-bottom: 6px;
}

.welcome-copy h2 {
  font-size: clamp(20px, 2.4vw, 26px);
  font-weight: 600;
  color: var(--lab-text);
  letter-spacing: -0.01em;
}

.welcome-copy p {
  margin-top: 6px;
  font-size: 14px;
  color: var(--lab-text-secondary);
}

.welcome-actions {
  margin-top: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.section-block {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-head h3 {
  font-size: 15px;
  font-weight: 600;
  color: var(--lab-text);
}

.section-note {
  font-size: 12px;
  color: var(--lab-text-muted);
}

.stats,
.shortcut-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
}

.stat-card,
.shortcut-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-md);
  color: var(--lab-text);
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.stat-card:hover,
.shortcut-card:hover,
.stat-card:focus-visible,
.shortcut-card:focus-visible {
  border-color: var(--lab-accent);
  background: var(--lab-accent-soft);
  outline: none;
}

.shortcut-card.is-featured {
  border-color: var(--lab-accent-border);
}

.stat-icon,
.shortcut-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--lab-radius-sm);
  background: var(--lab-accent-soft);
  color: var(--lab-accent);
  font-size: 19px;
  flex-shrink: 0;
}

.stat-body,
.shortcut-body {
  min-width: 0;
}

.stat-label {
  display: block;
  font-size: 13px;
  color: var(--lab-text-secondary);
}

.stat-value {
  display: block;
  margin-top: 2px;
  font-family: var(--lab-font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 24px;
  font-weight: 600;
  color: var(--lab-text);
  line-height: 1.2;
}

.shortcut-body strong {
  display: block;
  font-size: 14.5px;
  font-weight: 600;
  color: var(--lab-text);
}

.shortcut-body p {
  margin-top: 4px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--lab-text-secondary);
}

.card-arrow {
  margin-left: auto;
  font-size: 14px;
  color: var(--lab-text-muted);
  flex-shrink: 0;
}

.stat-card:hover .card-arrow,
.shortcut-card:hover .card-arrow {
  color: var(--lab-accent);
}

@media (max-width: 720px) {
  .welcome-model {
    display: none;
  }
  .welcome-actions .el-button {
    margin-left: 0;
    padding: 10px;
  }
  .welcome-card {
    flex-direction: column;
    align-items: flex-start;
    padding: 18px;
  }

  .welcome-actions {
    width: 100%;
    flex-wrap: wrap;
  }
}
</style>
