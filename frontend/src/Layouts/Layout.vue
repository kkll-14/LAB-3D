<template>
  <div :class="['spatial-app', { 'is-night': lightingMode === 'night' }]">
    <!-- 全屏交互式 3D 实验室俯视图底座 -->
    <div class="scene-stage">
      <LabScene3D
        ref="sceneRef"
        :stations="stations"
        :stats="stats"
        :active-route="route.path"
        :active-station-id="activeStationId"
        :panel-open="isPanelOpen"
        :lighting-mode="lightingMode"
        @select="onSelectStation"
      />
    </div>

    <!-- 顶部悬浮空间控制栏 -->
    <header class="spatial-topbar">
      <div class="topbar-left">
        <button type="button" class="brand-btn" @click="goHome">
          <img class="brand-logo" src="@/assets/imgs/logo.png" alt="智能实验室预约系统" />
          <span class="brand-title">智能实验室 · 3D 空间控制台</span>
        </button>
      </div>

      <div class="topbar-stats" aria-label="实时资源概览">
        <button
          type="button"
          class="stat-pill"
          @click="openByRoute(isAdmin ? '/manager/lab' : '/manager/lab-list')"
        >
          <span class="pill-label">开放实验室</span>
          <strong>{{ stats.openLabs ?? '—' }}</strong>
        </button>
        <button
          type="button"
          class="stat-pill"
          @click="openByRoute(isAdmin ? '/manager/equ' : '/manager/lab-list')"
        >
          <span class="pill-label">设备项</span>
          <strong>{{ stats.totalEquipment ?? '—' }}</strong>
        </button>
        <button
          type="button"
          class="stat-pill"
          @click="openByRoute('/manager/my-reservation')"
        >
          <span class="pill-label">我的预约</span>
          <strong>{{ stats.myReservations ?? '—' }}</strong>
        </button>
        <button
          v-if="isAdmin"
          type="button"
          :class="['stat-pill', { 'is-alert': Number(stats.pendingAudits) > 0 }]"
          @click="openByRoute('/manager/audit')"
        >
          <span class="pill-label">待审核</span>
          <strong>{{ stats.pendingAudits ?? '—' }}</strong>
        </button>
      </div>

      <div class="topbar-right">
        <!-- 光影模式切换：日光 / 夜景 -->
        <div class="segmented-control" role="group" aria-label="光影模式切换">
          <button
            type="button"
            :class="['seg-btn', { 'is-active': lightingMode === 'day' }]"
            @click="lightingMode = 'day'"
          >
            日光
          </button>
          <button
            type="button"
            :class="['seg-btn', { 'is-active': lightingMode === 'night' }]"
            @click="lightingMode = 'night'"
          >
            夜景
          </button>
        </div>

        <!-- 视角切换 -->
        <div class="segmented-control" role="group" aria-label="3D 视角切换">
          <button
            type="button"
            :class="['seg-btn', { 'is-active': cameraPreset === 'iso' }]"
            @click="switchCamera('iso')"
          >
            斜俯视
          </button>
          <button
            type="button"
            :class="['seg-btn', { 'is-active': cameraPreset === 'top' }]"
            @click="switchCamera('top')"
          >
            正俯视
          </button>
          <button type="button" class="seg-btn" title="复位视角" @click="resetCamera">
            复位
          </button>
        </div>

        <el-dropdown trigger="click">
          <button type="button" class="user-trigger">
            <img v-if="avatarUrl" :src="avatarUrl" alt="用户头像" class="user-avatar" />
            <span v-else class="user-avatar-fallback" aria-hidden="true">{{ userInitial }}</span>
            <span class="user-name">{{ displayName }}</span>
            <span class="user-role">{{ isAdmin ? '管理员' : '学生' }}</span>
            <el-icon class="user-caret"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="openByRoute('/manager/profile')">个人中心</el-dropdown-item>
              <el-dropdown-item divided @click="handleLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <!-- 底部悬浮快捷功能栏（统一单色调风格） -->
    <transition name="dock-slide">
      <nav v-if="!isPanelOpen" class="spatial-dock-wrap" aria-label="实验室功能快捷栏">
        <div class="dock-hint">
          拖拽旋转 · 滚轮缩放 · 点击 3D 实验室区域或图标进入对应功能
        </div>
        <div class="spatial-dock">
          <button
            v-for="station in stations"
            :key="station.id"
            type="button"
            :class="['dock-item', { 'is-featured': station.featured }]"
            @click="onSelectStation(station)"
          >
            <span class="dock-icon">
              <el-icon><component :is="station.icon" /></el-icon>
            </span>
            <span class="dock-label">{{ station.label }}</span>
          </button>
        </div>
      </nav>
    </transition>

    <!-- 右侧功能工作区滑出面板 -->
    <transition name="scrim-fade">
      <div v-if="isPanelOpen" class="panel-scrim" aria-hidden="true" @click="goHome"></div>
    </transition>

    <transition name="panel-slide">
      <aside
        v-if="isPanelOpen"
        :class="['workspace-panel', { 'is-wide': panelWide }]"
        aria-label="业务功能面板"
      >
        <div class="panel-header">
          <div class="panel-title-wrap">
            <span v-if="currentStation" class="panel-icon">
              <el-icon><component :is="currentStation.icon" /></el-icon>
            </span>
            <div class="panel-heading">
              <h2>{{ currentStation?.label || '功能面板' }}</h2>
              <span v-if="currentStation?.sublabel" class="panel-sub">
                {{ currentStation.sublabel }}
              </span>
            </div>
          </div>

          <div class="panel-actions">
            <el-button size="small" class="hide-mobile" @click="panelWide = !panelWide">
              {{ panelWide ? '标准宽度' : '展开宽屏' }}
            </el-button>
            <el-button size="small" type="primary" plain :icon="Close" @click="goHome">
              返回 3D 俯视图
            </el-button>
          </div>
        </div>

        <div class="panel-nav-strip" role="navigation" aria-label="功能快速切换">
          <button
            v-for="station in stations"
            :key="station.id"
            type="button"
            :class="['strip-tab', { 'is-active': isStationActive(station) }]"
            @click="onSelectStation(station)"
          >
            <el-icon><component :is="station.icon" /></el-icon>
            <span>{{ station.label }}</span>
          </button>
        </div>

        <div :class="['panel-body', { 'is-chat-route': isChatRoute }]">
          <router-view />
        </div>
      </aside>
    </transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowDown, Close } from '@element-plus/icons-vue'
import LabScene3D from '@/components/LabScene3D.vue'
import router from '@/router'
import { logout } from '@/utils/auth'
import { fileUrl } from '@/utils/file'
import { getLabStations } from '@/utils/labStations'
import { useUser } from '@/utils/user'
import { getLabList } from '@/api/lab'
import { getEquipmentList } from '@/api/equipment'
import { getMyReservations, getReservationList } from '@/api/reservation'
import { getUserList } from '@/api/user'

const route = useRoute()
const { userInfo } = useUser()

const sceneRef = ref(null)
const cameraPreset = ref('iso')
const lightingMode = ref('day')
const panelWide = ref(false)
const activeStationId = ref('')

const stats = reactive({
  openLabs: undefined,
  totalLabs: undefined,
  totalEquipment: undefined,
  myReservations: undefined,
  pendingAudits: undefined,
  totalUsers: undefined,
})

const isAdmin = computed(() => userInfo.value?.role === 'admin')
const stations = computed(() => getLabStations(isAdmin.value))
const isPanelOpen = computed(() => route.path !== '/manager/home')
const isChatRoute = computed(() => route.path === '/manager/ai-chat')
const displayName = computed(() => userInfo.value?.name || userInfo.value?.username || '用户')
const avatarUrl = computed(() => fileUrl(userInfo.value?.avatar || ''))
const userInitial = computed(() => displayName.value.slice(0, 1).toUpperCase())

const currentStation = computed(() => {
  if (activeStationId.value) {
    const exact = stations.value.find((item) => item.id === activeStationId.value)
    if (exact && exact.route === route.path) return exact
  }
  return stations.value.find((item) => item.route === route.path) || null
})

function isStationActive(station) {
  if (activeStationId.value && station.route === '/manager/lab-list') {
    return station.id === activeStationId.value && route.path === station.route
  }
  return route.path === station.route
}

async function loadStats() {
  const page = { page: 1, page_size: 1 }
  const calls = [
    getLabList({ ...page, status: 1 }).then((res) => {
      stats.openLabs = res.data.total
    }),
    getEquipmentList(page).then((res) => {
      stats.totalEquipment = res.data.total
    }),
    getMyReservations(page).then((res) => {
      stats.myReservations = res.data.total
    }),
  ]
  if (isAdmin.value) {
    calls.push(
      getLabList(page).then((res) => {
        stats.totalLabs = res.data.total
      }),
      getReservationList({ ...page, status: 0 }).then((res) => {
        stats.pendingAudits = res.data.total
      }),
      getUserList(page).then((res) => {
        stats.totalUsers = res.data.total
      }),
    )
  }
  await Promise.allSettled(calls)
}

function onSelectStation(station) {
  activeStationId.value = station.id
  sceneRef.value?.focusStation(station.id, true)
  if (route.path !== station.route) {
    router.push(station.route)
  }
}

function openByRoute(path) {
  const target = stations.value.find((item) => item.route === path)
  if (target) {
    onSelectStation(target)
  } else {
    router.push(path)
  }
}

function goHome() {
  activeStationId.value = ''
  sceneRef.value?.setPreset(cameraPreset.value)
  if (route.path !== '/manager/home') {
    router.push('/manager/home')
  }
  void loadStats()
}

function switchCamera(preset) {
  cameraPreset.value = preset
  sceneRef.value?.setPreset(preset)
}

function resetCamera() {
  cameraPreset.value = 'iso'
  sceneRef.value?.setPreset('iso')
}

function handleLogout() {
  logout()
  router.push('/login')
}

function onKeyDown(event) {
  if (event.key === 'Escape' && isPanelOpen.value) {
    goHome()
  }
}

watch(
  () => route.path,
  (newPath) => {
    if (newPath === '/manager/home') {
      activeStationId.value = ''
      sceneRef.value?.setPreset(cameraPreset.value)
      void loadStats()
    } else {
      const matched =
        stations.value.find(
          (item) => item.id === activeStationId.value && item.route === newPath,
        ) || stations.value.find((item) => item.route === newPath)
      if (matched) {
        activeStationId.value = matched.id
        sceneRef.value?.focusStation(matched.id, true)
      }
      void loadStats()
    }
  },
  { immediate: true },
)

onMounted(() => {
  void loadStats()
  window.addEventListener('keydown', onKeyDown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<style scoped>
.spatial-app {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #dfe6ee;
}

.spatial-app.is-night {
  background: #0c1522;
}

.scene-stage {
  position: fixed;
  inset: 0;
  z-index: 1;
}

/* 顶部悬浮栏（克制磨砂玻璃） */
.spatial-topbar {
  position: fixed;
  top: 12px;
  left: 16px;
  right: 16px;
  z-index: 20;
  height: 54px;
  padding: 0 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 4px 20px rgba(15, 23, 42, 0.06);
  transition: background-color 0.25s ease, border-color 0.25s ease;
}

.spatial-app.is-night .spatial-topbar {
  background: rgba(15, 25, 39, 0.82);
  border-color: rgba(148, 163, 184, 0.2);
  box-shadow: 0 8px 28px rgba(2, 6, 23, 0.45);
}

.topbar-left {
  display: flex;
  align-items: center;
  min-width: 0;
}

.brand-btn {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 4px 6px;
  border: none;
  background: transparent;
  cursor: pointer;
  font: inherit;
  min-width: 0;
}

.brand-logo {
  width: 26px;
  height: 26px;
  object-fit: contain;
  flex-shrink: 0;
}

.brand-title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--lab-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.spatial-app.is-night .brand-title {
  color: #f1f5f9;
}

.topbar-stats {
  display: flex;
  align-items: center;
  gap: 6px;
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid rgba(15, 23, 42, 0.08);
  background: rgba(241, 245, 249, 0.72);
  color: var(--lab-text);
  font: inherit;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.stat-pill:hover {
  border-color: rgba(14, 90, 110, 0.45);
  background: #e7f2f5;
}

.stat-pill.is-alert {
  border-color: #fcd34d;
  background: #fffbeb;
}

.pill-label {
  font-size: 12px;
  color: var(--lab-text-secondary);
}

.stat-pill strong {
  font-family: var(--lab-font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  font-weight: 600;
  color: #0e5a6e;
}

.stat-pill.is-alert strong {
  color: #b45309;
}

.spatial-app.is-night .stat-pill {
  background: rgba(30, 41, 59, 0.65);
  border-color: rgba(148, 163, 184, 0.18);
  color: #e2e8f0;
}

.spatial-app.is-night .pill-label {
  color: #94a3b8;
}

.spatial-app.is-night .stat-pill strong {
  color: #5eead4;
}

.spatial-app.is-night .stat-pill:hover {
  border-color: rgba(45, 212, 191, 0.55);
  background: rgba(20, 45, 60, 0.85);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.segmented-control {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.055);
  border: 1px solid rgba(15, 23, 42, 0.07);
}

.spatial-app.is-night .segmented-control {
  background: rgba(30, 41, 59, 0.72);
  border-color: rgba(148, 163, 184, 0.18);
}

.seg-btn {
  height: 26px;
  padding: 0 9px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--lab-text-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.seg-btn:hover {
  color: var(--lab-text);
}

.seg-btn.is-active {
  background: #ffffff;
  color: #0e5a6e;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.spatial-app.is-night .seg-btn {
  color: #94a3b8;
}

.spatial-app.is-night .seg-btn:hover {
  color: #f1f5f9;
}

.spatial-app.is-night .seg-btn.is-active {
  background: #14b8a6;
  color: #052029;
}

.user-trigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 10px 0 5px;
  border: 1px solid rgba(15, 23, 42, 0.1);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: var(--lab-text);
  cursor: pointer;
  font: inherit;
}

.spatial-app.is-night .user-trigger {
  background: rgba(30, 41, 59, 0.75);
  border-color: rgba(148, 163, 184, 0.22);
  color: #f1f5f9;
}

.user-avatar,
.user-avatar-fallback {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  flex-shrink: 0;
}

.user-avatar {
  object-fit: cover;
}

.user-avatar-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: #e7f2f5;
  color: #0e5a6e;
  font-size: 12px;
  font-weight: 600;
}

.spatial-app.is-night .user-avatar-fallback {
  background: rgba(45, 212, 191, 0.2);
  color: #5eead4;
}

.user-name {
  font-size: 13px;
  font-weight: 500;
  max-width: 92px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-role {
  font-size: 11px;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 4px;
  background: rgba(15, 23, 42, 0.06);
  color: var(--lab-text-secondary);
}

.spatial-app.is-night .user-role {
  background: rgba(148, 163, 184, 0.18);
  color: #cbd5e1;
}

.user-caret {
  font-size: 12px;
  color: var(--lab-text-muted);
}

/* 底部统一色调 Dock */
.spatial-dock-wrap {
  position: fixed;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  z-index: 15;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  max-width: calc(100vw - 24px);
}

.dock-hint {
  font-size: 11.5px;
  color: var(--lab-text-secondary);
  padding: 3px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(15, 23, 42, 0.07);
}

.spatial-app.is-night .dock-hint {
  background: rgba(15, 25, 39, 0.72);
  border-color: rgba(148, 163, 184, 0.18);
  color: #94a3b8;
}

.spatial-dock {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 6px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(14px);
  border: 1px solid rgba(15, 23, 42, 0.08);
  box-shadow: 0 8px 28px rgba(15, 23, 42, 0.09);
  overflow-x: auto;
  max-width: 100%;
}

.spatial-app.is-night .spatial-dock {
  background: rgba(15, 25, 39, 0.84);
  border-color: rgba(148, 163, 184, 0.2);
  box-shadow: 0 10px 30px rgba(2, 6, 23, 0.5);
}

.dock-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px 5px 6px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--lab-text);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.dock-item:hover {
  background: rgba(14, 90, 110, 0.07);
  border-color: rgba(14, 90, 110, 0.16);
}

.dock-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: #e7f2f5;
  color: #0e5a6e;
  font-size: 13px;
  flex-shrink: 0;
}

.dock-item.is-featured {
  background: #0e5a6e;
  color: #ffffff;
}

.dock-item.is-featured:hover {
  background: #0b4a5b;
}

.dock-item.is-featured .dock-icon {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
}

.spatial-app.is-night .dock-item {
  color: #e2e8f0;
}

.spatial-app.is-night .dock-icon {
  background: rgba(45, 212, 191, 0.14);
  color: #5eead4;
}

.spatial-app.is-night .dock-item:hover {
  background: rgba(45, 212, 191, 0.12);
  border-color: rgba(45, 212, 191, 0.25);
}

.spatial-app.is-night .dock-item.is-featured {
  background: #14b8a6;
  color: #052029;
}

.spatial-app.is-night .dock-item.is-featured .dock-icon {
  background: rgba(5, 32, 41, 0.16);
  color: #052029;
}

/* 右侧功能滑出面板 */
.panel-scrim {
  position: fixed;
  inset: 0;
  z-index: 24;
  background: rgba(15, 23, 42, 0.18);
}

.workspace-panel {
  position: fixed;
  top: 76px;
  right: 16px;
  bottom: 16px;
  z-index: 30;
  width: min(960px, calc(100vw - 32px));
  display: flex;
  flex-direction: column;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  border-radius: var(--lab-radius-lg);
  box-shadow: 0 20px 54px rgba(15, 23, 42, 0.18);
  overflow: hidden;
  transition: width 0.2s ease;
}

.workspace-panel.is-wide {
  width: min(1180px, calc(100vw - 32px));
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 18px;
  border-bottom: 1px solid var(--lab-border);
  background: var(--lab-surface);
  flex-shrink: 0;
}

.panel-title-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.panel-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: #0e5a6e;
  color: #ffffff;
  font-size: 17px;
  flex-shrink: 0;
}

.panel-heading {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}

.panel-heading h2 {
  font-size: 16px;
  font-weight: 600;
  color: var(--lab-text);
}

.panel-sub {
  font-size: 12px;
  color: var(--lab-text-muted);
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.panel-nav-strip {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border-bottom: 1px solid var(--lab-border);
  background: var(--lab-surface-muted);
  overflow-x: auto;
  flex-shrink: 0;
}

.strip-tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--lab-text-secondary);
  font: inherit;
  font-size: 12.5px;
  white-space: nowrap;
  cursor: pointer;
}

.strip-tab:hover {
  background: var(--lab-surface);
  color: var(--lab-text);
}

.strip-tab.is-active {
  background: var(--lab-accent-soft);
  border-color: var(--lab-accent-border);
  color: var(--lab-accent);
  font-weight: 600;
}

.panel-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 20px;
  background: var(--lab-bg);
}

.panel-body.is-chat-route {
  padding: 12px 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.panel-slide-enter-active,
.panel-slide-leave-active {
  transition: transform 0.22s ease, opacity 0.22s ease;
}

.panel-slide-enter-from,
.panel-slide-leave-to {
  transform: translateX(32px);
  opacity: 0;
}

.scrim-fade-enter-active,
.scrim-fade-leave-active {
  transition: opacity 0.2s ease;
}

.scrim-fade-enter-from,
.scrim-fade-leave-to {
  opacity: 0;
}

.dock-slide-enter-active,
.dock-slide-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.dock-slide-enter-from,
.dock-slide-leave-to {
  transform: translate(-50%, 16px);
  opacity: 0;
}

@media (max-width: 1120px) {
  .topbar-stats {
    display: none;
  }
}

@media (max-width: 768px) {
  .spatial-topbar {
    top: 8px;
    left: 10px;
    right: 10px;
    padding: 0 10px;
    height: 50px;
  }

  .brand-title {
    font-size: 14px;
  }

  .segmented-control,
  .user-role,
  .dock-hint,
  .hide-mobile {
    display: none;
  }

  .workspace-panel,
  .workspace-panel.is-wide {
    top: 64px;
    left: 8px;
    right: 8px;
    bottom: 8px;
    width: auto;
  }

  .panel-header {
    padding: 10px 12px;
  }

  .panel-body {
    padding: 12px;
  }
}
</style>
