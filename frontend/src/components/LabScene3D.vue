<template>
  <div
    ref="containerRef"
    :class="['scene-root', { 'is-pointer': Boolean(hoveredId), 'is-night': lightingMode === 'night' }]"
    @pointermove="onPointerMove"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointerleave="onPointerLeave"
  >
    <div v-if="webglError" class="webgl-fallback" role="status">
      当前环境暂不支持 WebGL 3D 渲染，您仍可直接点击下方实验室功能入口完成所有操作。
    </div>

    <!-- 3D 空间悬浮可点击功能图标层（统一单色调精修） -->
    <div class="pin-layer" aria-label="3D 实验室可点击功能图标">
      <button
        v-for="pin in projectedPins"
        :key="pin.id"
        type="button"
        :class="[
          'spatial-pin',
          {
            'is-featured': pin.featured,
            'is-hovered': hoveredId === pin.id,
            'is-active':
              activeRoute === pin.route && (!pin.matchExactId || activeStationId === pin.id),
            'is-alert': pin.isAlert,
          },
        ]"
        :style="{
          transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -100%)`,
          opacity: pin.visible ? 1 : 0,
        }"
        @mouseenter="hoveredId = pin.id"
        @mouseleave="onPinLeave(pin.id)"
        @click.stop="handleSelect(pin)"
      >
        <span class="pin-badge-icon">
          <el-icon><component :is="pin.icon" /></el-icon>
        </span>
        <span class="pin-copy">
          <span class="pin-title">{{ pin.label }}</span>
          <span v-if="pin.statText" class="pin-stat">{{ pin.statText }}</span>
        </span>
        <span class="pin-stem" aria-hidden="true"></span>
      </button>
    </div>

    <!-- 底部悬浮节点悬停提示卡 -->
    <transition name="fade-up">
      <div v-if="hoveredStation && !panelOpen" class="hover-card">
        <div class="hover-head">
          <span class="hover-dot"></span>
          <strong>{{ hoveredStation.label }}</strong>
          <span class="hover-sub">{{ hoveredStation.sublabel }}</span>
        </div>
        <p>{{ hoveredStation.description }}</p>
        <span class="hover-cta">点击进入功能面板 →</span>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import {
  buildArchitecturalRoom,
  buildDetailedStationProp,
  createCircuitPulses,
  createDetailedMaterials,
} from '@/utils/lab3dBuilders'

const props = defineProps({
  stations: {
    type: Array,
    required: true,
  },
  stats: {
    type: Object,
    default: () => ({}),
  },
  activeRoute: {
    type: String,
    default: '/manager/home',
  },
  activeStationId: {
    type: String,
    default: '',
  },
  panelOpen: {
    type: Boolean,
    default: false,
  },
  lightingMode: {
    type: String,
    default: 'day', // 'day' | 'night'
  },
})

const emit = defineEmits(['select'])

const containerRef = ref(null)
const hoveredId = ref(null)
const webglError = ref(false)
const pinCoords = ref({})

const hoveredStation = computed(
  () => props.stations.find((item) => item.id === hoveredId.value) || null,
)

const projectedPins = computed(() =>
  props.stations.map((station) => {
    const pos = pinCoords.value[station.id] || { x: -999, y: -999, visible: false }
    const rawStat = station.statKey ? props.stats?.[station.statKey] : undefined
    const statText =
      rawStat !== undefined && rawStat !== null
        ? `${station.statPrefix || ''}${rawStat}${station.statSuffix || ''}`
        : ''
    const isAlert = station.id === 'audit' && Number(rawStat) > 0
    return {
      ...station,
      x: pos.x,
      y: pos.y,
      visible: pos.visible,
      statText,
      isAlert,
      matchExactId: station.route === '/manager/lab-list',
    }
  }),
)

function handleSelect(station) {
  emit('select', station)
}

function onPinLeave(id) {
  if (hoveredId.value === id) hoveredId.value = null
}

// Three.js 运行时引用
let renderer = null
let composer = null
let bloomPass = null
let scene = null
let camera = null
let controls = null
let pmremRT = null
let animFrameId = 0
let resizeObserver = null
let stationGroupRoot = null
let hemiLight = null
let keyLight = null
let rimLight = null
let coreLight = null
let hoverLight = null
let circuitPulses = null
let animRefs = { practicalLights: [] }
let sharedMats = null
let sharedScreenMats = null

const stationMetaMap = new Map()
const hitMeshes = []
const createdResources = []

const raycaster = new THREE.Raycaster()
const pointerNdc = new THREE.Vector2()
let pointerDownPos = { x: 0, y: 0 }

const cameraAnim = {
  active: false,
  targetPos: new THREE.Vector3(0, 15.8, 15.2),
  targetLook: new THREE.Vector3(0, 0, 0.05),
}

// 日光 / 夜景目标光影参数
const DAY_BG = new THREE.Color('#dfe6ee')
const NIGHT_BG = new THREE.Color('#0c1522')
const DAY_KEY_COLOR = new THREE.Color('#fff1dc')
const NIGHT_KEY_COLOR = new THREE.Color('#7dd3fc')
const DAY_HEMI_SKY = new THREE.Color('#f4f8fc')
const NIGHT_HEMI_SKY = new THREE.Color('#273c56')
const DAY_HEMI_GND = new THREE.Color('#96a8bc')
const NIGHT_HEMI_GND = new THREE.Color('#0b1220')

function trackResource(res) {
  if (res) createdResources.push(res)
  return res
}

function rebuildStations() {
  if (!scene || !stationGroupRoot || !sharedMats || !sharedScreenMats) return

  while (stationGroupRoot.children.length) {
    stationGroupRoot.remove(stationGroupRoot.children[0])
  }
  stationMetaMap.clear()
  hitMeshes.length = 0
  animRefs = { practicalLights: [] }

  for (const station of props.stations) {
    const group = new THREE.Group()
    group.position.set(station.position[0], station.position[1], station.position[2])
    group.userData.stationId = station.id

    const propRefs = buildDetailedStationProp(
      trackResource,
      group,
      station,
      sharedMats,
      sharedScreenMats,
    )
    if (propRefs.practicalLights?.length) {
      animRefs.practicalLights.push(...propRefs.practicalLights)
    }
    for (const [k, v] of Object.entries(propRefs)) {
      if (k !== 'practicalLights') animRefs[k] = v
    }

    // 统一冷青蓝地面交互光圈
    const ringGeo = trackResource(new THREE.RingGeometry(station.radius * 0.87, station.radius, 56))
    const ringMat = trackResource(
      new THREE.MeshBasicMaterial({
        color: '#0e5a6e',
        transparent: true,
        opacity: station.featured ? 0.34 : 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    )
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.026
    group.add(ring)

    // 透明碰撞柱体
    const hitGeo = trackResource(
      new THREE.CylinderGeometry(station.radius * 0.94, station.radius * 0.94, 1.95, 20),
    )
    const hitMat = trackResource(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    )
    const hitMesh = new THREE.Mesh(hitGeo, hitMat)
    hitMesh.position.y = 0.96
    hitMesh.userData.stationId = station.id
    group.add(hitMesh)
    hitMeshes.push(hitMesh)

    group.traverse((child) => {
      if (child.isMesh) {
        child.userData.stationId = station.id
      }
    })

    stationGroupRoot.add(group)
    stationMetaMap.set(station.id, {
      station,
      group,
      ring,
      ringMat,
      anchor: new THREE.Vector3(station.position[0], station.pinHeight, station.position[2]),
    })
  }

  updateAuditLampState()
}

function updateAuditLampState() {
  if (!animRefs.auditLampMat) return
  const hasPending = Number(props.stats?.pendingAudits) > 0
  animRefs.auditLampMat.color.set(hasPending ? '#f59e0b' : '#22b8cf')
  animRefs.auditLampMat.emissive.set(hasPending ? '#d97706' : '#0e5a6e')
  animRefs.auditLampMat.emissiveIntensity = hasPending ? 1.65 : 1.0
}

function initThree() {
  const el = containerRef.value
  if (!el) return

  const width = el.clientWidth || 1200
  const height = el.clientHeight || 720

  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
  } catch {
    webglError.value = true
    return
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width, height)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.94
  el.prepend(renderer.domElement)

  scene = new THREE.Scene()
  scene.background = DAY_BG.clone()
  scene.fog = new THREE.Fog('#dfe6ee', 30, 62)

  // IBL 环境反射
  const pmrem = new THREE.PMREMGenerator(renderer)
  const roomEnv = new RoomEnvironment()
  pmremRT = pmrem.fromScene(roomEnv, 0.04)
  scene.environment = pmremRT.texture
  scene.environmentIntensity = 0.46
  roomEnv.dispose()
  pmrem.dispose()

  camera = new THREE.PerspectiveCamera(35, width / height, 0.5, 120)
  camera.position.set(0, 15.8, 15.2)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.075
  controls.target.set(0, 0, 0.05)
  controls.minDistance = 8
  controls.maxDistance = 30
  controls.maxPolarAngle = Math.PI * 0.45
  controls.minPolarAngle = 0.14
  controls.addEventListener('start', () => {
    cameraAnim.active = false
  })

  // 电影感冷暖对比布光（拉大阳光与阴影层次，同时严格避免白墙过曝）
  hemiLight = new THREE.HemisphereLight(DAY_HEMI_SKY.clone(), DAY_HEMI_GND.clone(), 0.42)
  scene.add(hemiLight)

  keyLight = new THREE.DirectionalLight(DAY_KEY_COLOR.clone(), 1.48)
  keyLight.position.set(14, 15, 9)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.width = 2048
  keyLight.shadow.mapSize.height = 2048
  keyLight.shadow.camera.near = 2
  keyLight.shadow.camera.far = 48
  keyLight.shadow.camera.left = -13
  keyLight.shadow.camera.right = 13
  keyLight.shadow.camera.top = 11
  keyLight.shadow.camera.bottom = -11
  keyLight.shadow.bias = -0.0003
  keyLight.shadow.normalBias = 0.022
  scene.add(keyLight)

  rimLight = new THREE.DirectionalLight('#93c5fd', 0.52)
  rimLight.position.set(-13, 11, -11)
  scene.add(rimLight)

  coreLight = new THREE.PointLight('#2dd4bf', 2.4, 8.5, 1.6)
  coreLight.position.set(0, 2.0, -0.1)
  scene.add(coreLight)

  hoverLight = new THREE.PointLight('#bae6fd', 0, 6.0, 1.6)
  hoverLight.position.set(0, 2.8, 0)
  scene.add(hoverLight)

  const created = createDetailedMaterials(trackResource)
  sharedMats = created.mats
  sharedScreenMats = created.screenMats

  const roomGroup = new THREE.Group()
  buildArchitecturalRoom(trackResource, roomGroup, sharedMats)
  circuitPulses = createCircuitPulses(trackResource, roomGroup)
  scene.add(roomGroup)

  stationGroupRoot = new THREE.Group()
  scene.add(stationGroupRoot)
  rebuildStations()

  // 后期处理管线：高阈值克制 Bloom，仅点亮自发光核心/灯珠，保持墙面与家具锐利
  composer = new EffectComposer(renderer)
  composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  composer.setSize(width, height)
  composer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.14, 0.45, 1.42)
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())

  resizeObserver = new ResizeObserver(() => {
    if (!containerRef.value || !renderer || !camera || !composer) return
    const w = containerRef.value.clientWidth || 1
    const h = containerRef.value.clientHeight || 1
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
    composer.setSize(w, h)
  })
  resizeObserver.observe(el)

  const clock = new THREE.Clock()
  const projectedVec = new THREE.Vector3()
  const hoverTargetPos = new THREE.Vector3()
  const ringDayColor = new THREE.Color('#0e5a6e')
  const ringNightColor = new THREE.Color('#2dd4bf')

  function animate() {
    animFrameId = requestAnimationFrame(animate)
    const elapsed = clock.getElapsedTime()
    const isNight = props.lightingMode === 'night'

    // 平滑切换日光 / 夜景光影氛围
    scene.background.lerp(isNight ? NIGHT_BG : DAY_BG, 0.08)
    scene.fog.color.copy(scene.background)
    scene.environmentIntensity += ((isNight ? 0.18 : 0.46) - scene.environmentIntensity) * 0.08

    hemiLight.color.lerp(isNight ? NIGHT_HEMI_SKY : DAY_HEMI_SKY, 0.08)
    hemiLight.groundColor.lerp(isNight ? NIGHT_HEMI_GND : DAY_HEMI_GND, 0.08)
    hemiLight.intensity += ((isNight ? 0.18 : 0.42) - hemiLight.intensity) * 0.08

    keyLight.color.lerp(isNight ? NIGHT_KEY_COLOR : DAY_KEY_COLOR, 0.08)
    keyLight.intensity += ((isNight ? 0.48 : 1.48) - keyLight.intensity) * 0.08
    rimLight.intensity += ((isNight ? 0.36 : 0.44) - rimLight.intensity) * 0.08
    coreLight.intensity += ((isNight ? 5.2 : 2.2) - coreLight.intensity) * 0.08

    if (sharedMats?.lightShaftMat) {
      sharedMats.lightShaftMat.opacity += ((isNight ? 0 : 0.2) - sharedMats.lightShaftMat.opacity) * 0.08
    }
    const targetPractical = isNight ? 3.2 : 1.05
    for (const light of animRefs.practicalLights || []) {
      light.intensity += (targetPractical - light.intensity) * 0.08
    }
    if (bloomPass) {
      bloomPass.strength += ((isNight ? 0.34 : 0.14) - bloomPass.strength) * 0.08
      bloomPass.threshold += ((isNight ? 1.02 : 1.42) - bloomPass.threshold) * 0.08
    }

    // AI 核心动态悬浮与轨道环
    const bob = Math.sin(elapsed * 2.0) * 0.075
    if (animRefs.aiOuterCore) {
      animRefs.aiOuterCore.rotation.y = elapsed * 0.55
      animRefs.aiOuterCore.rotation.x = Math.sin(elapsed * 0.6) * 0.18
      animRefs.aiOuterCore.position.y = 1.66 + bob
    }
    if (animRefs.aiInnerCore) {
      animRefs.aiInnerCore.rotation.y = -elapsed * 1.15
      animRefs.aiInnerCore.position.y = 1.66 + bob
    }
    if (animRefs.aiOuterRing) {
      animRefs.aiOuterRing.rotation.z = -elapsed * 0.72
      animRefs.aiOuterRing.position.y = 1.66 + bob
    }
    if (animRefs.aiInnerRing) {
      animRefs.aiInnerRing.rotation.z = elapsed * 0.95
      animRefs.aiInnerRing.position.y = 1.66 + bob
    }
    if (animRefs.rackLedMat) {
      animRefs.rackLedMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.8) * 0.35
    }
    circuitPulses?.update(elapsed)

    // 悬停/激活态光圈与局部柔光点亮
    let activeMeta = null
    for (const [id, meta] of stationMetaMap.entries()) {
      const isHovered = hoveredId.value === id
      const isActive =
        props.activeStationId === id ||
        (props.activeRoute === meta.station.route &&
          props.activeRoute !== '/manager/home' &&
          !props.activeStationId)
      if (isHovered || isActive) activeMeta = meta
      const targetScale = isHovered || isActive ? 1.07 : 1.0
      const targetOpacity = isHovered ? 0.78 : isActive ? 0.65 : meta.station.featured ? 0.34 : 0.14
      meta.ring.scale.lerp(new THREE.Vector3(targetScale, targetScale, 1), 0.14)
      meta.ringMat.opacity += (targetOpacity - meta.ringMat.opacity) * 0.14
      meta.ringMat.color.lerp(isNight ? ringNightColor : ringDayColor, 0.1)
    }

    if (hoverLight) {
      if (activeMeta) {
        hoverTargetPos.set(activeMeta.station.position[0], 2.7, activeMeta.station.position[2])
        hoverLight.position.lerp(hoverTargetPos, 0.14)
        hoverLight.intensity += ((isNight ? 2.8 : 1.35) - hoverLight.intensity) * 0.12
      } else {
        hoverLight.intensity += (0 - hoverLight.intensity) * 0.12
      }
    }

    if (cameraAnim.active) {
      camera.position.lerp(cameraAnim.targetPos, 0.08)
      controls.target.lerp(cameraAnim.targetLook, 0.08)
      if (
        camera.position.distanceTo(cameraAnim.targetPos) < 0.05 &&
        controls.target.distanceTo(cameraAnim.targetLook) < 0.05
      ) {
        cameraAnim.active = false
      }
    }

    controls.update()
    composer.render()

    // 同步 3D 悬浮图标投影坐标
    const cw = el.clientWidth || 1
    const ch = el.clientHeight || 1
    const nextCoords = {}
    for (const [id, meta] of stationMetaMap.entries()) {
      projectedVec.copy(meta.anchor).project(camera)
      const px = Math.round((projectedVec.x * 0.5 + 0.5) * cw)
      const py = Math.round((-projectedVec.y * 0.5 + 0.5) * ch)
      const inFrustum =
        projectedVec.z >= -1 &&
        projectedVec.z <= 1 &&
        px >= 40 &&
        px <= cw - 40 &&
        py >= 92 &&
        py <= ch - 60
      nextCoords[id] = {
        x: px,
        y: py,
        visible: inFrustum,
      }
    }
    pinCoords.value = nextCoords
  }

  animate()
}

function pickStation(event) {
  if (!containerRef.value || !camera || !hitMeshes.length) return null
  const rect = containerRef.value.getBoundingClientRect()
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)
  const hits = raycaster.intersectObjects(hitMeshes, false)
  if (!hits.length) return null
  return hits[0].object.userData.stationId || null
}

function onPointerMove(event) {
  if (event.target.closest('.spatial-pin')) return
  hoveredId.value = pickStation(event)
}

function onPointerDown(event) {
  pointerDownPos = { x: event.clientX, y: event.clientY }
}

function onPointerUp(event) {
  if (event.target.closest('.spatial-pin')) return
  const dist = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y)
  if (dist > 6) return
  const picked = pickStation(event)
  if (picked) {
    const station = props.stations.find((item) => item.id === picked)
    if (station) handleSelect(station)
  }
}

function onPointerLeave() {
  hoveredId.value = null
}

function setPreset(mode) {
  if (mode === 'top') {
    cameraAnim.targetPos.set(0, 22.0, 3.4)
    cameraAnim.targetLook.set(0, 0, -0.15)
  } else {
    cameraAnim.targetPos.set(0, 15.8, 15.2)
    cameraAnim.targetLook.set(0, 0, 0.05)
  }
  cameraAnim.active = true
}

function focusStation(stationId, offsetForPanel = false) {
  const meta = stationMetaMap.get(stationId)
  if (!meta) {
    setPreset('iso')
    return
  }
  const [sx, , sz] = meta.station.position
  const shiftX = offsetForPanel ? 2.6 : 0
  cameraAnim.targetLook.set(sx + shiftX, 0.2, sz)
  cameraAnim.targetPos.set(sx + shiftX + 0.8, 10.6, sz + 9.2)
  cameraAnim.active = true
}

defineExpose({
  setPreset,
  focusStation,
})

watch(
  () => props.stations,
  () => rebuildStations(),
  { deep: true },
)

watch(
  () => props.stats?.pendingAudits,
  () => updateAuditLampState(),
)

onMounted(() => {
  initThree()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(animFrameId)
  resizeObserver?.disconnect()
  controls?.dispose()
  pmremRT?.dispose()
  composer?.dispose()
  for (const res of createdResources) {
    if (typeof res.dispose === 'function') res.dispose()
  }
  createdResources.length = 0
  if (renderer) {
    renderer.dispose()
    renderer.domElement?.remove()
    renderer = null
  }
})
</script>

<style scoped>
.scene-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #dfe6ee;
  user-select: none;
}

.scene-root.is-night {
  background: #0c1522;
}

.scene-root.is-pointer {
  cursor: pointer;
}

.scene-root :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
  outline: none;
}

.webgl-fallback {
  position: absolute;
  top: 76px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  padding: 10px 16px;
  border-radius: 8px;
  background: var(--lab-surface);
  border: 1px solid var(--lab-border);
  color: var(--lab-text-secondary);
  font-size: 13px;
}

.pin-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
}

/* 统一低饱和建筑玻璃风悬浮图标 */
.spatial-pin {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 11px 5px 6px;
  border-radius: 10px;
  border: 1px solid rgba(15, 23, 42, 0.1);
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(12px);
  box-shadow:
    0 2px 6px rgba(15, 23, 42, 0.06),
    0 8px 20px rgba(15, 23, 42, 0.08);
  color: var(--lab-text);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition:
    box-shadow 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.pin-badge-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: #e7f2f5;
  color: #0e5a6e;
  font-size: 13.5px;
  flex-shrink: 0;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.spatial-pin.is-featured {
  border-color: rgba(14, 90, 110, 0.32);
  background: rgba(255, 255, 255, 0.96);
  box-shadow:
    0 4px 12px rgba(14, 90, 110, 0.14),
    0 10px 24px rgba(15, 23, 42, 0.1);
}

.spatial-pin.is-featured .pin-badge-icon,
.spatial-pin.is-hovered .pin-badge-icon,
.spatial-pin.is-active .pin-badge-icon {
  background: #0e5a6e;
  color: #ffffff;
}

.spatial-pin.is-hovered,
.spatial-pin.is-active {
  border-color: #0e5a6e;
  background: #ffffff;
  box-shadow:
    0 0 0 2px rgba(14, 90, 110, 0.14),
    0 10px 26px rgba(14, 90, 110, 0.18);
  z-index: 8;
}

.pin-copy {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.pin-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--lab-text);
  line-height: 1;
}

.pin-stat {
  font-family: var(--lab-font-mono);
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  padding: 3px 6px;
  border-radius: 5px;
  background: rgba(15, 23, 42, 0.055);
  color: var(--lab-text-secondary);
}

.spatial-pin.is-alert .pin-stat {
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fcd34d;
}

.pin-stem {
  position: absolute;
  left: 50%;
  top: 100%;
  width: 1.5px;
  height: 13px;
  background: linear-gradient(to bottom, rgba(14, 90, 110, 0.72), transparent);
  transform: translateX(-50%);
  pointer-events: none;
}

.pin-stem::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -2px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #0e5a6e;
  transform: translateX(-50%);
}

/* 夜景模式下悬浮图标无缝适配深色磨砂玻璃 */
.scene-root.is-night .spatial-pin {
  background: rgba(17, 27, 42, 0.84);
  border-color: rgba(148, 163, 184, 0.22);
  color: #f1f5f9;
  box-shadow: 0 8px 24px rgba(2, 6, 23, 0.45);
}

.scene-root.is-night .pin-title {
  color: #f1f5f9;
}

.scene-root.is-night .pin-stat {
  background: rgba(148, 163, 184, 0.16);
  color: #cbd5e1;
}

.scene-root.is-night .pin-badge-icon {
  background: rgba(45, 212, 191, 0.16);
  color: #5eead4;
}

.scene-root.is-night .spatial-pin.is-featured,
.scene-root.is-night .spatial-pin.is-hovered,
.scene-root.is-night .spatial-pin.is-active {
  border-color: rgba(45, 212, 191, 0.65);
  background: rgba(19, 34, 52, 0.94);
}

.scene-root.is-night .spatial-pin.is-featured .pin-badge-icon,
.scene-root.is-night .spatial-pin.is-hovered .pin-badge-icon,
.scene-root.is-night .spatial-pin.is-active .pin-badge-icon {
  background: #14b8a6;
  color: #06222c;
}

.scene-root.is-night .pin-stem {
  background: linear-gradient(to bottom, rgba(45, 212, 191, 0.8), transparent);
}

.scene-root.is-night .pin-stem::after {
  background: #2dd4bf;
}

/* 悬浮提示卡 */
.hover-card {
  position: absolute;
  left: 22px;
  bottom: 84px;
  z-index: 9;
  width: 286px;
  padding: 13px 15px;
  border-radius: var(--lab-radius-md);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(15, 23, 42, 0.1);
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.1);
  pointer-events: none;
}

.scene-root.is-night .hover-card {
  background: rgba(15, 25, 39, 0.9);
  border-color: rgba(148, 163, 184, 0.24);
  color: #f1f5f9;
}

.hover-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hover-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #0e5a6e;
  flex-shrink: 0;
}

.scene-root.is-night .hover-dot {
  background: #2dd4bf;
}

.hover-head strong {
  font-size: 14px;
  color: inherit;
}

.hover-sub {
  margin-left: auto;
  font-size: 12px;
  color: var(--lab-text-muted);
}

.scene-root.is-night .hover-sub {
  color: #94a3b8;
}

.hover-card p {
  margin-top: 7px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--lab-text-secondary);
}

.scene-root.is-night .hover-card p {
  color: #cbd5e1;
}

.hover-cta {
  display: inline-block;
  margin-top: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #0e5a6e;
}

.scene-root.is-night .hover-cta {
  color: #5eead4;
}

.fade-up-enter-active,
.fade-up-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 768px) {
  .spatial-pin {
    padding: 4px 8px 4px 5px;
    gap: 5px;
  }

  .pin-badge-icon {
    width: 20px;
    height: 20px;
    font-size: 11.5px;
  }

  .pin-title {
    font-size: 12px;
  }

  .pin-stat {
    display: none;
  }

  .hover-card {
    display: none;
  }
}
</style>
