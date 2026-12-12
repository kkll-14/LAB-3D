<template>
  <section class="viewer" aria-label="实验室空间">
    <div class="viewer-head">
      <span
        ><el-icon><Aim /></el-icon>{{ failed ? '实验室概览' : '点击黑板或设备选择预约对象' }}</span
      >
      <span v-if="pages > 1" class="pager">
        <button aria-label="上一组设备" :disabled="page === 0" @click="emit('page', page - 1)">
          <el-icon><ArrowLeft /></el-icon>
        </button>
        {{ page + 1 }} / {{ pages }}
        <button
          aria-label="下一组设备"
          :disabled="page + 1 >= pages"
          @click="emit('page', page + 1)"
        >
          <el-icon><ArrowRight /></el-icon>
        </button>
      </span>
    </div>
    <div class="stage">
      <img v-if="failed" src="@/assets/imgs/lab-preview.webp" alt="实验室示意图" />
      <template v-else>
        <canvas
          ref="canvas"
          tabindex="0"
          :class="{ pointing: hovered !== undefined }"
          :aria-label="'方向键旋转，当前水平 ' + yaw + ' 度，俯视 ' + elevation + ' 度'"
          @pointerdown="start"
          @pointermove="move"
          @pointerup="end"
          @pointerleave="hovered = undefined"
          @lostpointercapture="drag = null"
          @keydown="keyRotate"
          @webglcontextlost="failed = true"
        ></canvas>
        <button
          v-for="pin in pins"
          :key="pin.id ?? 'room'"
          class="pin"
          :class="{ selected: pin.selected, hover: pin.id === hovered, small: pin.small }"
          :style="{ '--color': pin.color, left: pin.x + 'px', top: pin.y + 'px' }"
          :aria-label="pin.name + '，' + pin.label"
          :aria-pressed="pin.selected"
          @pointerenter="hovered = pin.id"
          @pointerleave="hovered = undefined"
          @focus="hovered = pin.id"
          @blur="hovered = undefined"
          @click="choose(pin.id)"
        >
          <i></i><span>{{ pin.title }}</span>
          <strong v-if="hovered === pin.id">{{ pin.label }}</strong>
        </button>
      </template>
    </div>
    <footer>
      <span v-if="failed">当前为静态预览，请在资源栏选择预约对象</span>
      <template v-else>
        <span
          ><el-icon><Refresh /></el-icon>拖动旋转</span
        >
        <div class="controls">
          <button aria-label="缩小" :disabled="zoom <= 0.8" @click="zoomBy(-0.15)">
            <el-icon><Minus /></el-icon>
          </button>
          <button aria-label="放大" :disabled="zoom >= 1.6" @click="zoomBy(0.15)">
            <el-icon><Plus /></el-icon>
          </button>
          <button aria-label="重置视角" title="重置视角" @click="reset">
            <el-icon><RefreshLeft /></el-icon>
          </button>
        </div>
      </template>
    </footer>
  </section>
</template>
<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({ items: { type: Array, required: true }, page: Number, pages: Number })
const emit = defineEmits(['select', 'page'])
const canvas = ref(null),
  failed = ref(false),
  pins = ref([])
const yaw = ref(22),
  elevation = ref(32),
  zoom = ref(1)
const hovered = ref(undefined)
let drag, lab, observer, frame, hitFrame

const inventory = computed(() => JSON.stringify(props.items.map(({ id, name }) => [id, name])))
function updateObjects() {
  lab?.setItems(props.items.filter((item) => item.id !== null))
  hovered.value = undefined
  render()
}
watch(inventory, updateObjects)
watch([() => props.items, hovered], render)

function render() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    if (!lab || !canvas.value || failed.value) return
    lab.highlight(props.items, hovered.value)
    const points = lab.draw(yaw.value, elevation.value, zoom.value) || []
    const width = canvas.value.clientWidth
    const small = width < 500 && points.length > 3
    // 位置随三维锚点投影；窄屏或标签相交时使用序号。
    const list = points.map(({ id, x, y }) => {
      const item = props.items.find((item) => item.id === id)
      const edge = Math.min(70, width / 3)
      return {
        ...item,
        id,
        x: Math.max(edge, Math.min(width - edge, x)),
        y: Math.max(22, y),
        small
      }
    })
    for (const pin of list) {
      if (list.some((p) => p !== pin && Math.abs(p.x - pin.x) < 130 && Math.abs(p.y - pin.y) < 38))
        pin.small = true
      const full = pin.id === null ? '整间实验室' : pin.name
      pin.title =
        pin.small && pin.id !== hovered.value ? (pin.id === null ? '整间' : pin.number) : full
    }
    pins.value = list
  })
}
function rotate(x, y) {
  yaw.value = Math.round(Math.max(-30, Math.min(30, x)))
  elevation.value = Math.round(Math.max(25, Math.min(55, y)))
  render()
}
function zoomBy(step) {
  zoom.value = Math.max(0.8, Math.min(1.6, zoom.value + step))
  render()
}
function reset() {
  zoom.value = 1
  rotate(22, 32)
}
function choose(id) {
  hovered.value = undefined
  emit('select', id)
}
function start(e) {
  if (!lab || !e.isPrimary || e.button !== 0) return
  cancelAnimationFrame(hitFrame)
  canvas.value.setPointerCapture(e.pointerId)
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    yaw: yaw.value,
    tilt: elevation.value,
    moved: false
  }
}
function move(e) {
  if (!lab) return
  if (!drag) {
    if (e.pointerType === 'touch') return
    cancelAnimationFrame(hitFrame)
    hitFrame = requestAnimationFrame(() => {
      hovered.value = lab.pick(e.clientX, e.clientY)
    })
    return
  }
  if (drag.id !== e.pointerId) return
  const dx = drag.x - e.clientX,
    dy = e.clientY - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < 5) return
  drag.moved = true
  hovered.value = undefined
  rotate(drag.yaw + dx * 0.23, drag.tilt + dy * 0.2)
}
function end(e) {
  if (drag?.id !== e.pointerId) return
  if (!drag.moved) {
    const id = lab.pick(e.clientX, e.clientY)
    if (id !== undefined) choose(id)
  }
  drag = null
}
function keyRotate(e) {
  const offset = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, 5], ArrowDown: [0, -5] }[
    e.key
  ]
  if (!offset) return
  e.preventDefault()
  rotate(yaw.value + offset[0], elevation.value + offset[1])
}
onMounted(async () => {
  try {
    const { createLab } = await import('./labScene')
    if (!canvas.value) return
    lab = createLab(canvas.value)
    updateObjects()
    observer = new ResizeObserver(render)
    observer.observe(canvas.value)
  } catch (error) {
    console.warn('无法加载三维场景', error)
    failed.value = true
  }
})
onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
  cancelAnimationFrame(hitFrame)
  lab?.dispose()
})
</script>
<style scoped>
.viewer {
  position: relative;
  min-width: 0;
  min-height: clamp(455px, 42vw, 680px);
  background: radial-gradient(ellipse at 50% 35%, #fffbf2, #f0e3d1);
  overflow: hidden;
  border-radius: var(--lab-radius-lg);
  border: 1px solid var(--lab-border);
  isolation: isolate;
}
.stage {
  position: absolute;
  inset: 48px 0 46px;
}
canvas,
img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  filter: drop-shadow(0 12px 9px #7e4e2626);
}
canvas {
  touch-action: none;
  cursor: grab;
}
canvas.pointing {
  cursor: pointer;
}
canvas:active {
  cursor: grabbing;
}
.viewer-head,
footer {
  position: absolute;
  left: 18px;
  right: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  color: var(--lab-text-secondary);
  font-size: 13px;
}
.viewer-head {
  top: 0;
  height: 52px;
}
footer {
  bottom: 10px;
  height: 34px;
}
.viewer-head span,
footer span,
.controls {
  display: flex;
  align-items: center;
  gap: 7px;
}
button {
  display: grid;
  place-items: center;
  border: 1px solid var(--lab-border);
  background: var(--lab-surface);
  color: inherit;
  cursor: pointer;
  font-size: 17px;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  touch-action: manipulation;
}
button:hover {
  color: var(--lab-accent);
}
button:disabled {
  opacity: 0.45;
  cursor: default;
}
.pin {
  position: absolute;
  transform: translate(-50%, -100%);
  width: auto;
  max-width: 138px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 11px;
  font: 600 13px var(--lab-font-sans);
  border-radius: 18px;
  box-shadow: 0 3px 12px #40250626;
  color: var(--lab-text);
  background: #fffefaed;
  border: 1.5px solid white;
  transition: background 0.15s;
}
.pin span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pin:after {
  content: '';
  position: absolute;
  left: 50%;
  top: 100%;
  height: 11px;
  border-left: 2px solid var(--color);
}
.pin i {
  width: 9px;
  height: 9px;
  flex: none;
  border-radius: 50%;
  background: var(--color);
}
.pin.selected,
.pin.hover {
  background: #fff8ed;
  border-color: #da7137;
  color: #93421e;
  z-index: 2;
}
.pin.hover {
  z-index: 3;
}
.pin strong {
  position: absolute;
  top: calc(100% + 5px);
  left: 50%;
  transform: translateX(-50%);
  background: #40332b;
  color: white;
  font-size: 12px;
  white-space: nowrap;
  border-radius: 7px;
  padding: 4px 9px;
  pointer-events: none;
}
.pager button {
  width: 29px;
  height: 29px;
}
@media (max-width: 760px) {
  .viewer {
    min-height: clamp(338px, 94vw, 520px);
  }
  .pin {
    font-size: 12px;
    padding: 0 8px;
    height: 30px;
  }
  .viewer-head,
  footer {
    left: 11px;
    right: 11px;
    font-size: 12px;
  }
}
</style>
