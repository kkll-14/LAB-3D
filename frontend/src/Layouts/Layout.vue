<template>
  <div class="shell" :class="{ lobby: inRoom, night: inRoom && night, development }">
    <header class="bar">
      <router-link class="brand" :to="{ name: 'Home' }" aria-label="返回 3D 空间控制台">
        <img src="@/assets/imgs/flask.svg" alt="" />
        <span>智能实验室</span><b>·</b>3D 空间控制台
      </router-link>
      <div class="account">
        <router-link v-if="!inRoom" class="back" :to="{ name: 'Home' }">
          <el-icon><Back /></el-icon> 返回空间
        </router-link>
        <el-dropdown trigger="click">
          <button type="button" class="user">
            <img v-if="avatar" :src="avatar" alt="" />
            <span v-else class="initial">{{ displayName.charAt(0) }}</span>
            <span class="name">{{ displayName }}</span>
            <el-icon><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="router.push({ name: 'Home' })">空间控制台</el-dropdown-item>
              <el-dropdown-item @click="router.push({ name: 'Home', query: { view: 'overview' } })"
                >工作台概览</el-dropdown-item
              >
              <el-dropdown-item @click="router.push({ name: 'Profile' })"
                >个人中心</el-dropdown-item
              >
              <el-dropdown-item divided @click="signOut">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <main v-if="inRoom" class="space" aria-label="三维实验室">
      <div v-if="failed" class="fallback">
        <img src="@/assets/imgs/lab-preview.webp" alt="实验室概览" />
        <p>当前浏览器无法显示交互场景，请使用下方导航。</p>
      </div>
      <template v-else>
        <div class="angles" role="group" aria-label="视角选择">
          <button
            v-for="(view, index) in views"
            :key="view.title"
            :aria-pressed="view.yaw === yaw && view.tilt === tilt"
            @click="switchView(view)"
          >
            <canvas class="preview" ref="thumbnails" :data-index="index" aria-hidden="true" />
            {{ view.title }}
          </button>
        </div>
        <div class="lighting-label">
          <el-icon><component :is="night ? Moon : Sunny" /></el-icon
          >{{ night ? '暖灯夜景' : '自然日光' }}
        </div>
        <div class="controls">
          <button
            class="icon-button"
            :class="{ lit: night }"
            :aria-pressed="night"
            :title="night ? '切换日光' : '切换暖灯'"
            :aria-label="night ? '切换日光' : '切换暖灯'"
            @click="night = !night"
          >
            <el-icon><component :is="night ? Sunny : Moon" /></el-icon>
          </button>
          <button class="icon-button" title="重置视角" aria-label="重置视角" @click="reset">
            <el-icon><RefreshLeft /></el-icon>
          </button>
          <button
            class="icon-button"
            :aria-pressed="showLabels"
            :title="showLabels ? '隐藏标签' : '显示标签'"
            :aria-label="showLabels ? '隐藏标签' : '显示标签'"
            @click="showLabels = !showLabels"
          >
            <el-icon><component :is="showLabels ? View : Hide" /></el-icon>
          </button>
        </div>
        <canvas
          ref="canvas"
          :class="{ pointing: active, dragging }"
          tabindex="0"
          :aria-label="
            '实验室空间，方向键旋转，水平 ' +
            Math.round(yaw) +
            ' 度，俯视 ' +
            Math.round(tilt) +
            ' 度'
          "
          @keydown="rotateKey"
          @pointerdown="start"
          @pointermove="move"
          @pointerup="end"
          @pointerleave="clearHover"
          @lostpointercapture="release"
          @webglcontextlost="failed = true"
        />
        <template v-for="pin in pins" :key="pin.key">
          <router-link
            v-show="showLabels || active === pin.key"
            class="pin"
            :class="{ hot: active === pin.key, featured: pin.key === 'AIChat' }"
            :style="{
              left: pin.left + 'px',
              top: pin.top + 'px',
              '--stem': pin.stem + 'px',
              '--dx': pin.dx + 'px',
              '--slope': pin.slope + 'rad'
            }"
            :to="{ name: pin.key }"
            @pointerenter="highlight(pin.key)"
            @pointerleave="clearHover"
            @focus="highlight(pin.key)"
            @blur="clearHover"
          >
            <el-icon><component :is="pin.icon" /></el-icon>
            {{ pin.label }}<i class="stem" aria-hidden="true"></i>
          </router-link>
        </template>
        <div class="hint">
          <el-icon><Pointer /></el-icon>点击物品进入功能<span>·</span>拖动旋转
        </div>
      </template>
    </main>
    <main v-else class="app-main" :class="{ chat: route.name === 'AIChat' }">
      <router-view />
    </main>
    <nav class="dock" aria-label="功能导航">
      <router-link
        v-for="item in actions"
        :key="item.key"
        :to="{ name: item.key }"
        :class="{ current: inRoom ? (active || 'AIChat') === item.key : route.name === item.key }"
        @pointerenter="highlight(item.key)"
        @pointerleave="clearHover"
        @focus="highlight(item.key)"
        @blur="clearHover"
      >
        <el-icon><component :is="item.icon" /></el-icon>
        {{ item.label }}
      </router-link>
    </nav>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Back,
  ArrowDown,
  ChatDotRound,
  DocumentChecked,
  Monitor,
  OfficeBuilding,
  Setting,
  Tickets,
  User,
  Calendar,
  RefreshLeft,
  Sunny,
  Moon,
  Pointer,
  View,
  Hide
} from '@element-plus/icons-vue'
import { logout } from '@/utils/auth'
import { fileUrl } from '@/utils/file'
import { useUser } from '@/utils/user'

// 学生登录默认也进入控制台，保留直接访问各个功能链接的能力。
defineOptions({
  beforeRouteEnter(to, from) {
    if (from.name === 'Login' && to.name === 'StudentLab') return { name: 'Home', replace: true }
  }
})

const development = import.meta.env.DEV
const route = useRoute(),
  router = useRouter()
const { userInfo } = useUser()
const admin = computed(() => userInfo.value?.role === 'admin')
const displayName = computed(() => userInfo.value?.name || userInfo.value?.username || '用户')
const avatar = computed(() => fileUrl(userInfo.value?.avatar || ''))
const inRoom = computed(
  () => route.name === 'Layout' || (route.name === 'Home' && route.query.view !== 'overview')
)
function signOut() {
  logout()
  router.push('/login')
}
const features = [
  { key: 'AIChat', label: '实验室助手', icon: ChatDotRound },
  { key: 'LabManage', label: '实验室管理', icon: OfficeBuilding, admin: true },
  { key: 'EquipmentManage', label: '设备管理', icon: Monitor, admin: true },
  { key: 'StudentLab', label: '开放实验室', icon: Calendar },
  { key: 'ReservationAudit', label: '预约审核', icon: DocumentChecked, admin: true },
  { key: 'MyReservation', label: '我的预约', icon: Tickets },
  { key: 'UserManage', label: '用户管理', icon: User, admin: true },
  { key: 'Profile', label: '个人中心', icon: Setting }
]
const actions = computed(() => features.filter((f) => !f.admin || admin.value))
const canvas = ref(null),
  failed = ref(false),
  showLabels = ref(sessionStorage.getItem('lab:labels') !== 'off')
watch(showLabels, (visible) => sessionStorage.setItem('lab:labels', visible ? 'on' : 'off'))
const active = ref(''),
  pins = shallowRef([])
const yaw = ref(0),
  tilt = ref(29),
  dragging = ref(false)
const night = ref(sessionStorage.getItem('lab:lighting') === 'night')
watch(night, (enabled) => {
  sessionStorage.setItem('lab:lighting', enabled ? 'night' : 'day')
  draw()
})
const thumbnails = ref([])
let previewLighting
const views = [
  { title: '正面', yaw: 0, tilt: 29 },
  { title: '左侧', yaw: -27, tilt: 36 },
  { title: '右侧', yaw: 27, tilt: 36 },
  { title: '俯视', yaw: 0, tilt: 55 }
]
let room, drag, frame, pickFrame, transition
function stopTransition() {
  cancelAnimationFrame(transition)
  transition = undefined
}
function switchView(view) {
  stopTransition()
  clearHover()
  const startYaw = yaw.value,
    startTilt = tilt.value
  const startTime = performance.now()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rotate(view.yaw, view.tilt)
    return
  }
  function step(now) {
    const t = clamp((now - startTime) / 520, 0, 1)
    const ease = t * t * (3 - 2 * t)
    yaw.value = startYaw + (view.yaw - startYaw) * ease
    tilt.value = startTilt + (view.tilt - startTilt) * ease
    paint()
    if (t < 1) transition = requestAnimationFrame(step)
    else transition = undefined
  }
  transition = requestAnimationFrame(step)
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
function positionPins(points, width) {
  const compact = width < 680
  const gap = compact ? 30 : width < 1000 ? 39 : 46
  const half = compact ? 39 : width < 1000 ? 60 : 72
  const placed = []
  // 由近到远排布，遇到相邻标签时延长引线。
  for (const { x, y, key } of points.sort((a, b) => b.y - a.y)) {
    const action = actions.value.find((item) => item.key === key)
    if (!action) continue
    // 中排的标签向外错开，留出后排沙盘和显微镜的点击区域。
    const side =
      { StudentLab: -1, ReservationAudit: 1, MyReservation: -0.75, Profile: 0.75 }[key] || 0
    let offset = admin.value && !compact ? side * half * 1.42 * (1 - Math.abs(yaw.value) / 30) : 0
    const entrance = (key === 'MyReservation' && !admin.value) || key === 'UserManage'
    if (entrance && (compact || canvas.value.clientHeight < 410)) {
      offset = (yaw.value <= 0 ? 1 : -1) * (half + 23)
    }
    const left = clamp(x + offset, half + 2, width - half - 2)
    let top = y - (entrance && offset !== 0 ? 2 : compact ? 9 : 19)
    for (const other of placed) {
      if (Math.abs(left - other.left) < 2 * half + 4 && Math.abs(top - other.top) < gap)
        top = other.top - gap
    }
    top = Math.max(gap, top)
    const dx = clamp(x - left, -half * 0.56, half * 0.56)
    const horizontal = x - left - dx
    const vertical = Math.max(4, y - top)
    placed.push({
      ...action,
      top,
      left,
      dx,
      stem: Math.hypot(horizontal, vertical),
      slope: -Math.atan2(horizontal, vertical)
    })
  }
  return placed
}
function draw() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(paint)
}
function paint() {
  if (!room || !canvas.value) return
  if (thumbnails.value[0]?.offsetWidth && previewLighting !== night.value) {
    room.previews(views, thumbnails.value, night.value)
    previewLighting = night.value
  }
  const points = room.render(yaw.value, tilt.value, active.value, night.value)
  pins.value = positionPins(points, canvas.value.clientWidth)
}
function highlight(key) {
  if (dragging.value || active.value === key) return
  active.value = key || ''
  draw()
}
function clearHover() {
  cancelAnimationFrame(pickFrame)
  highlight('')
}
function rotate(x, y) {
  stopTransition()
  yaw.value = clamp(Math.round(x), -30, 30)
  tilt.value = clamp(Math.round(y), 25, 55)
  draw()
}
function reset() {
  clearHover()
  switchView(views[0])
}
function rotateKey(event) {
  const delta = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[
    event.key
  ]
  if (!delta) return
  event.preventDefault()
  rotate(yaw.value + delta[0], tilt.value + delta[1])
}
function start(e) {
  if (!room || e.button !== 0 || !e.isPrimary) return
  cancelAnimationFrame(pickFrame)
  stopTransition()
  canvas.value.setPointerCapture(e.pointerId)
  drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, yaw: yaw.value, tilt: tilt.value }
}
function move(e) {
  if (!room) return
  if (!drag) {
    if (e.pointerType === 'touch') return
    cancelAnimationFrame(pickFrame)
    pickFrame = requestAnimationFrame(() => highlight(room?.pick(e.clientX, e.clientY)))
    return
  }
  if (e.pointerId !== drag.pointer) return
  const dx = drag.x - e.clientX,
    dy = e.clientY - drag.y
  if (!dragging.value && Math.hypot(dx, dy) < 6) return
  dragging.value = true
  active.value = ''
  rotate(drag.yaw + dx * 0.2, drag.tilt + dy * 0.2)
}
function release() {
  drag = null
  dragging.value = false
}
function end(e) {
  if (drag?.pointer !== e.pointerId) return
  const key = !dragging.value && room?.pick(e.clientX, e.clientY)
  release()
  if (key && actions.value.some((action) => action.key === key)) router.push({ name: key })
}
function cleanup() {
  previewLighting = undefined
  stopTransition()
  cancelAnimationFrame(frame)
  cancelAnimationFrame(pickFrame)
  release()
  active.value = ''
  pins.value = []
  room?.dispose()
  room = null
}

watch(
  [canvas, admin],
  async ([element, isAdmin], _, onCleanup) => {
    if (!element) return
    let cancelled = false,
      observer
    onCleanup(() => {
      cancelled = true
      observer?.disconnect()
      cleanup()
    })
    try {
      const { createControlRoom } = await import('@/components/controlRoom')
      if (cancelled) return
      room = createControlRoom(element, isAdmin)
      observer = new ResizeObserver(draw)
      observer.observe(element)
      draw()
    } catch (error) {
      if (!cancelled) {
        console.warn('三维空间加载失败', error)
        failed.value = true
      }
    }
  },
  { flush: 'post' }
)
onBeforeUnmount(cleanup)
</script>
<style scoped>
.shell {
  --gutter: clamp(10px, 1.55vw, 26px);
  --panel: #fffdf8f5;
  --stroke: 1px solid #8d633025;
  --shadow: 0 10px 28px #61411d0c, 0 2px 6px #61411d07;
  min-height: 100dvh;
  padding: var(--gutter);
  background: var(--lab-bg);
  display: flex;
  flex-direction: column;
}
.lobby {
  height: 100dvh;
  min-height: 350px;
  background: radial-gradient(ellipse at 50% 36%, #fffcf2 0%, #f7efe2 51%, #ebe0cf 100%);
}
.bar,
.dock {
  display: flex;
  align-items: center;
  border: var(--stroke);
  border-radius: 19px;
  background: var(--panel);
  box-shadow: var(--shadow);
  position: relative;
  z-index: 3;
  flex: none;
}
.bar {
  padding: 10px clamp(12px, 1.6vw, 26px);
  justify-content: space-between;
  gap: 10px;
}
.brand,
.user,
.account,
.back,
.icon-button,
.hint,
.pin,
.dock a {
  display: inline-flex;
  gap: 10px;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
}
.brand {
  font-size: clamp(17px, 1.54vw, 24px);
  font-weight: 700;
  letter-spacing: 0.01em;
  color: #392e28;
}
.brand b {
  color: #bb673d;
}
.brand img {
  width: 36px;
  margin-right: 3px;
}
.account {
  gap: 20px;
}
.back {
  font-size: 14px;
  font-weight: 600;
  color: var(--lab-accent);
}
button {
  cursor: pointer;
  color: inherit;
  font: inherit;
  background: none;
  border: 0;
}
.user {
  background: var(--lab-surface);
  border: var(--stroke);
  border-radius: 30px;
  padding: 5px 14px 5px 6px;
  color: var(--lab-text);
  font-weight: 600;
}
.user:hover,
.icon-button:hover {
  border-color: var(--lab-accent-border);
  color: var(--lab-accent);
}
.user img,
.initial {
  height: 32px;
  width: 32px;
  object-fit: cover;
  border-radius: 50%;
}
.initial {
  display: grid;
  place-items: center;
  background: var(--lab-accent-soft);
  color: var(--lab-accent);
}
.name {
  max-width: 135px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.user .el-icon {
  color: var(--lab-text-muted);
}
.space {
  flex: 1;
  min-height: 0;
  position: relative;
  isolation: isolate;
}
.space > canvas {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  cursor: grab;
  touch-action: none;
  filter: drop-shadow(0 15px 14px #64411f25);
}
canvas.pointing {
  cursor: pointer;
}
canvas.dragging {
  cursor: grabbing;
}
.controls {
  position: absolute;
  right: 0;
  top: 14px;
  display: flex;
  gap: 8px;
  z-index: 4;
}
.icon-button {
  width: 36px;
  height: 36px;
  border: var(--stroke);
  border-radius: 12px;
  color: var(--lab-text-secondary);
  font-size: 17px;
  background: var(--panel);
  box-shadow: var(--shadow);
}
.hint {
  position: absolute;
  bottom: 4px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 12px;
  gap: 6px;
  color: #795f48;
  pointer-events: none;
}
.hint .el-icon {
  font-size: 15px;
}
.pin {
  --hot: #b3512d;
  position: absolute;
  transform: translate(-50%, -100%);
  height: 40px;
  padding: 4px 13px 4px 5px;
  gap: 8px;
  font-size: 15px;
  font-weight: 650;
  color: #403127;
  border-radius: 14px;
  background: #fffefbf7;
  border: 1px solid #c4976c59;
  box-shadow:
    0 4px 11px #5c34141a,
    0 1px 2px #58361f14;
  transition:
    border-color 0.16s,
    box-shadow 0.16s,
    background-color 0.16s;
  touch-action: manipulation;
}
.pin .el-icon,
.dock .el-icon {
  background: #f7e9da;
  color: var(--hot);
  border-radius: 9px;
  width: 29px;
  height: 29px;
  font-size: 18px;
  flex: none;
}
.pin .stem {
  position: absolute;
  top: 100%;
  width: 2px;
  height: var(--stem);
  transform-origin: top center;
  transform: rotate(var(--slope));
  left: calc(50% + var(--dx) - 1px);
  background: var(--hot);
  pointer-events: none;
}
.pin .stem:after {
  content: '';
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--hot);
  bottom: -4px;
  left: -3px;
  box-shadow: 0 0 0 3px #fff8ed99;
}
.pin.featured,
.pin.hot {
  border-color: #be6034;
  box-shadow: 0 5px 15px #72380d2b;
}
.pin.featured .el-icon,
.pin.hot .el-icon {
  background: var(--hot);
  color: white;
}
.pin.hot {
  background: #fff3e2;
  z-index: 2;
  color: var(--hot);
}
.dock {
  padding: 9px;
  justify-content: safe center;
  overflow-x: auto;
  scrollbar-width: thin;
  gap: clamp(3px, 0.65vw, 12px);
  scrollbar-color: #d9b99b transparent;
}
.dock a {
  --hot: var(--lab-accent);
  border-radius: 13px;
  padding: 10px clamp(9px, 1.12vw, 21px);
  font-size: clamp(14px, 1.12vw, 18px);
  font-weight: 600;
  gap: 8px;
  transition:
    background-color 0.18s,
    color 0.18s;
}
.dock a:hover {
  background: var(--lab-accent-soft);
}
.dock a.current {
  color: white;
  background: var(--lab-accent);
}
.dock a.current .el-icon {
  color: white;
  background: #ffffff26;
}
.app-main {
  flex: 1;
  min-width: 0;
  margin: 22px auto;
  width: 100%;
  max-width: 1440px;
}
.shell:has(.chat) {
  height: 100dvh;
}
.app-main.chat {
  min-height: 0;
  margin: 14px auto;
}
.fallback {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 20px;
  color: var(--lab-text-secondary);
}
.fallback img {
  max-height: 72%;
  max-width: 80%;
  object-fit: contain;
}
@media (max-width: 1000px) {
  .pin {
    height: 34px;
    font-size: 13px;
    border-radius: 11px;
    padding: 4px 9px 4px 4px;
    gap: 5px;
  }
  .pin .el-icon {
    width: 24px;
    height: 24px;
    font-size: 16px;
    border-radius: 7px;
  }
  .dock a {
    font-size: 14px;
    gap: 5px;
    padding: 8px 10px;
  }
}
@media (max-width: 680px) {
  .bar {
    border-radius: 14px;
    padding: 8px 10px;
  }
  .user {
    padding: 3px 7px 3px 3px;
    gap: 5px;
  }
  .initial,
  .user img {
    height: 27px;
    width: 27px;
  }
  .name,
  .brand b,
  .brand span {
    display: none;
  }
  .brand {
    font-size: 16px;
    gap: 5px;
  }
  .brand img {
    width: 28px;
  }
  .back {
    gap: 3px;
    font-size: 12px;
  }
  .account {
    gap: 7px;
  }
  .controls {
    top: 10px;
  }
  .pin {
    font-size: 12px;
    padding: 0 7px;
    height: 26px;
    border-radius: 9px;
  }
  .pin .el-icon {
    display: none;
  }
  .pin .stem:after {
    width: 6px;
    height: 6px;
    left: -2px;
    bottom: -3px;
  }
  .pin.featured {
    background: var(--hot);
    color: white;
  }
  .dock {
    gap: 3px;
    border-radius: 14px;
    padding: 5px;
  }
  .dock a {
    flex-direction: column;
    padding: 7px 9px;
    font-size: 12px;
    gap: 4px;
    border-radius: 10px;
    flex: 1;
  }
  .dock .el-icon {
    background: transparent;
    width: 23px;
    height: 23px;
    font-size: 20px;
  }
  .dock a.current .el-icon {
    background: transparent;
  }
  .hint {
    bottom: 20px;
  }
  .app-main {
    margin: 14px auto;
  }
}
@media (max-height: 660px) and (min-width: 681px) {
  .bar {
    padding: 5px 12px;
  }
  .dock {
    padding: 5px;
  }
  .dock a {
    padding: 5px 9px;
  }
  .pin {
    height: 32px;
    font-size: 13px;
  }
  .pin .el-icon {
    width: 23px;
    height: 23px;
  }
}

.development {
  padding-bottom: 32px;
}
@media (max-height: 620px) {
  .hint {
    display: none;
  }
  .lobby {
    padding-top: 7px;
  }
  .controls {
    top: 5px;
  }
  .icon-button {
    width: 30px;
    height: 30px;
  }
}
@media (min-width: 681px) and (max-height: 520px) {
  .bar {
    height: 45px;
  }
  .brand img {
    width: 30px;
  }
  .user {
    padding-top: 2px;
    padding-bottom: 2px;
  }
  .pin {
    height: 29px;
    font-size: 12px;
    padding: 3px 8px 3px 4px;
  }
  .pin .el-icon {
    font-size: 14px;
    width: 22px;
    height: 22px;
  }
  .dock {
    padding: 4px;
  }
}
@media (max-height: 450px) and (max-width: 680px) {
  .bar {
    padding: 5px 10px;
  }
  .dock a {
    flex-direction: row;
    padding: 6px 4px;
  }
  .dock .el-icon {
    font-size: 16px;
    width: 18px;
    height: 18px;
  }
}

.lobby {
  --scene-soft: #fffaf0;
  --scene-warm: #f5e7d4;
  --scene-edge: #e6d6c0;
  background: radial-gradient(
    ellipse at 43% 30%,
    var(--scene-soft) 0%,
    var(--scene-warm) 64%,
    var(--scene-edge) 100%
  );
}
.lobby.night {
  --scene-soft: #b99c84;
  --scene-warm: #7b635a;
  --scene-edge: #43393c;
  --panel: #fff9f1f5;
}
.night .hint {
  color: #ffefdc;
}
.space:before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image: radial-gradient(#905e3030 0.9px, transparent 1px);
  background-size: 22px 22px;
  mask-image: radial-gradient(ellipse at 50% 50%, transparent 33%, black 87%);
}
.night .space:before {
  background-image: radial-gradient(#ffe6b533 1px, transparent 1.1px);
}
.night .space > canvas {
  filter: drop-shadow(0 18px 15px #20121059);
}
.angles {
  position: absolute;
  top: 14px;
  left: 0;
  z-index: 4;
  display: flex;
  gap: 2px;
  align-items: center;
  border: var(--stroke);
  border-radius: 12px;
  padding: 3px;
  background: var(--panel);
  box-shadow: var(--shadow);
}
.angles button {
  font-size: 13px;
  padding: 0 14px;
  height: 28px;
  border-radius: 9px;
  font-weight: 600;
  color: var(--lab-text-secondary);
}
.angles button:hover {
  background: var(--lab-accent-soft);
}
.angles button[aria-pressed='true'],
.icon-button.lit {
  color: white;
  background: var(--lab-accent);
}
@media (max-width: 680px), (max-height: 620px) {
  .angles {
    top: 6px;
    height: 30px;
    gap: 0;
  }
  .angles button {
    font-size: 12px;
    padding: 0 9px;
    height: 24px;
  }
  .controls {
    gap: 5px;
    top: 6px;
  }
  .icon-button {
    width: 30px;
    height: 30px;
  }
}
@media (max-width: 360px) {
  .angles button {
    padding: 0 6px;
  }
}

.preview,
.lighting-label {
  display: none;
}
@media (max-width: 680px) and (min-height: 635px) and (max-aspect-ratio: 3/4) {
  .space > canvas {
    height: calc(100% - 108px);
  }
  .angles {
    top: auto;
    bottom: 12px;
    right: 0;
    height: auto;
    gap: 6px;
    padding: 0;
    background: transparent;
    border: 0;
    box-shadow: none;
  }
  .angles button {
    background: var(--panel);
    height: auto;
    flex: 1;
    padding: 5px 3px 8px;
    border: 1px solid #b4937545;
    border-radius: 13px;
    box-shadow: var(--shadow);
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .angles button[aria-pressed='true'] {
    border-color: var(--lab-accent);
    background: #ffe9d6;
    color: #993a19;
  }
  .preview {
    display: block;
    width: 100%;
    height: 60px;
    object-fit: contain;
    pointer-events: none;
  }
  .hint {
    bottom: 123px;
  }
  .lighting-label {
    display: flex;
    align-items: center;
    gap: 6px;
    color: #86533a;
    position: absolute;
    top: 12px;
    font-size: 14px;
    font-weight: 600;
    pointer-events: none;
  }
  .night .lighting-label {
    color: #fff3de;
  }
}
</style>
