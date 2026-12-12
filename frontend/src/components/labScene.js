import * as T from 'three'
import { buildDevice } from './labEquipment'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const ivory = '#fff5df',
  oak = '#d39965',
  honey = '#f4c78f',
  rust = '#d46b43'
const ink = '#364449',
  sage = '#749891',
  steel = '#a6b1ae',
  green = '#608559'

// 房间以米为单位，入口位于 +Z，Y 轴向上。
function disposeObjects(group) {
  group.traverse((obj) => {
    obj.geometry?.dispose()
    obj.material?.map?.dispose()
    obj.material?.dispose()
  })
}

function addBatch(batch, parent) {
  for (const [color, parts] of batch) {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({ color, roughness: 0.82 })
    )
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
  }
}

function furnish(scene) {
  const room = new Map(),
    windows = new Map()
  let batches = room
  function part(geometry, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry
    shape.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    if (!batches.has(color)) batches.set(color, [])
    batches.get(color).push(shape)
  }
  function box(color, x, y, z, w, h, d, r = 0, ...rotation) {
    part(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      color,
      x,
      y,
      z,
      ...rotation
    )
  }
  function tube(color, x, y, z, r, h, base = r, ...rotation) {
    part(new T.CylinderGeometry(r, base, h, 20), color, x, y, z, ...rotation)
  }
  function oval(color, x, y, z, w, h, d, ry = 0, rz = 0) {
    part(new T.SphereGeometry(1, 12, 8).scale(w, h, d), color, x, y, z, 0, ry, rz)
  }
  function plant(x, y, z, s) {
    tube(ivory, x, y + 0.21 * s, z, 0.29 * s, 0.42 * s, 0.21 * s)
    tube(oak, x, y + 0.42 * s, z, 0.25 * s, 0.02 * s)
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        spread = (0.09 + 0.08 * (i % 4)) * s
      oval(
        [green, '#99b365', '#42755b'][i % 3],
        x + Math.cos(a) * spread,
        y + (0.92 - 0.1 * (i % 4)) * s,
        z - Math.sin(a) * spread,
        0.105 * s,
        0.43 * s,
        0.052 * s,
        a,
        -0.16 - 0.29 * (i % 4)
      )
    }
  }
  function bottles(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const h = 0.24 + (i % 3) * 0.06,
        xx = x + i * 0.24
      tube([rust, sage, '#dfa448'][i % 3], xx, y + h / 2, z, 0.092, h)
      tube(ivory, xx, y + h * 0.54, z, 0.094, h * 0.39)
      tube(ink, xx, y + h + 0.035, z, 0.064, 0.07)
    }
  }
  // 磨砂瓷砖、木质底座和半开放外墙
  box(oak, 0, -0.23, 0, 10.4, 0.45, 8.4, 0.13)
  box('#c3ac95', 0, -0.045, 0, 10.32, 0.12, 8.32, 0.05)
  for (let x = -4.5; x < 5; x++)
    for (let z = -3.5; z < 4; z++) box('#f0e4cd', x, 0.02, z, 0.99, 0.055, 0.99)
  box('#ffebca', 0, 1.92, -4, 10.32, 3.84, 0.26, 0.04)
  box(honey, 0, 3.87, -4, 10.38, 0.1, 0.32, 0.035)
  box(oak, 0, 0.16, -3.84, 10, 0.22, 0.09)
  box('#ffebca', -5, 0.63, 0, 0.28, 1.26, 8, 0.04)
  batches = windows
  box('#ffebca', -5, 3.63, 0, 0.28, 0.48, 8)
  for (const z of [-3.62, 0, 3.62]) box('#ffebca', -5, 2.3, z, 0.28, 2.3, 0.76)
  box(honey, -5, 3.87, 0, 0.34, 0.1, 8.12, 0.03)
  box(honey, -5, 1.26, 0, 0.55, 0.12, 8, 0.04)
  for (const z of [-1.81, 1.81]) {
    box('#c6e5e2', -5, 2.35, z, 0.06, 2.12, 2.9)
    for (const offset of [-1.43, 0, 1.43]) box(ivory, -4.94, 2.35, z + offset, 0.2, 2.14, 0.095)
    box(ivory, -4.94, 2.8, z, 0.2, 0.09, 2.94)
    for (let i = 0; i < 3; i++) box(oak, -4.8, 3.34 - i * 0.1, z, 0.16, 0.055, 3)
  }
  batches = room
  // 黑板上绘制原子轨道与粉笔字
  const frame = new Map()
  batches = frame
  box(oak, -0.7, 2.45, -3.77, 4.4, 1.97, 0.14, 0.055)
  const board = document.createElement('canvas')
  board.width = 1024
  board.height = 432
  const ctx = board.getContext('2d')
  ctx.fillStyle = '#365c55'
  ctx.fillRect(0, 0, 1024, 432)
  ctx.strokeStyle = ctx.fillStyle = '#fff2d1'
  ctx.lineWidth = 6
  for (const angle of [0, Math.PI / 3, -Math.PI / 3]) {
    ctx.beginPath()
    ctx.ellipse(210, 216, 146, 54, angle, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(210, 216, 15, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = 'bold 108px Microsoft YaHei, sans-serif'
  ctx.fillText('整间预约', 426, 222)
  ctx.font = '42px Arial'
  ctx.fillText('L  A  B  O  R  A  T  O  R  Y', 438, 318)
  const map = new T.CanvasTexture(board)
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(4.16, 1.75), new T.MeshBasicMaterial({ map }))
  sign.position.set(-0.7, 2.45, -3.69)
  const boardGroup = new T.Group()
  boardGroup.add(sign)
  addBatch(frame, boardGroup)
  scene.add(boardGroup)
  batches = room
  box(honey, -0.7, 1.48, -3.63, 4.5, 0.09, 0.34, 0.03)
  box(rust, 0.7, 1.57, -3.57, 0.38, 0.1, 0.17, 0.025)
  // 后方试剂架、文件柜与洗手台
  for (const x of [-3.96, 3.83]) {
    box(oak, x, 1.76, -3.41, 1.67, 3.42, 0.76, 0.05)
    for (const h of [1.21, 1.94, 2.67]) {
      box('#a97049', x, h + 0.33, -3.012, 1.46, 0.68, 0.06)
      box(honey, x, h, -2.91, 1.66, 0.09, 0.48)
      if (h === 1.94) bottles(x - 0.58, h + 0.05, -2.88, 6)
      else
        for (let i = 0; i < 7; i++) {
          const xx = x - 0.6 + 0.18 * i
          box([sage, ivory, rust, ink][i % 4], xx, h + 0.3, -2.88, 0.155, 0.5, 0.33)
          box(ivory, xx, h + 0.2, -2.707, 0.11, 0.05, 0.02)
        }
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = -4.32 + i * 0.96
    box(i === 0 || i === 9 ? oak : '#aac0b2', x, 0.57, -3.34, 0.94, 1, 0.92, 0.025)
    box(ink, x, 0.94, -2.86, 0.32, 0.045, 0.05, 0.015)
  }
  box(ivory, 0, 1.12, -3.33, 9.68, 0.11, 1.07, 0.035)
  box(steel, 2.23, 1.18, -3.29, 1.2, 0.04, 0.66, 0.02)
  box(ink, 2.23, 1.2, -3.29, 1, 0.025, 0.48, 0.01)
  tube(steel, 2.23, 1.49, -3.58, 0.045, 0.59)
  box(steel, 2.23, 1.78, -3.44, 0.095, 0.09, 0.36, 0.035)
  bottles(-2.65, 1.18, -3.17, 5)
  plant(1, 1.18, -3.26, 0.65)
  plant(-4.36, 0.05, 3.15, 1.46)
  plant(4.33, 0.05, -1.94, 1.3)
  // 四组工作台，中间留出通道
  function workstation(x, z) {
    for (const dx of [-1.38, 1.38]) {
      box(ivory, x + dx, 0.55, z, 0.18, 1, 0.99, 0.045)
      box(ink, x + dx, 0.106, z, 0.21, 0.11, 1.03, 0.035)
    }
    box(oak, x, 0.93, z, 2.78, 0.24, 1.04)
    box(honey, x, 1.105, z, 3.32, 0.15, 1.36, 0.06)
    box(sage, x - 1.02, 0.54, z, 0.6, 0.82, 1.04, 0.035)
    for (const h of [0.32, 0.59, 0.84]) box(ivory, x - 1.02, h, z + 0.53, 0.25, 0.04, 0.035)
    // 带轮座椅
    const cx = x - 0.33,
      cz = z + 1.07
    tube(ink, cx, 0.42, cz, 0.065, 0.56)
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4
      box(ink, cx + 0.2 * Math.cos(a), 0.18, cz - 0.2 * Math.sin(a), 0.45, 0.068, 0.07, 0, 0, a)
      oval(ink, cx + 0.4 * Math.cos(a), 0.12, cz - 0.4 * Math.sin(a), 0.075, 0.075, 0.075)
    }
    box(rust, cx, 0.72, cz, 0.83, 0.18, 0.76, 0.085)
    box(ink, cx, 1, cz + 0.34, 0.18, 0.57, 0.09, 0.04)
    box(rust, cx, 1.25, cz + 0.39, 0.82, 0.62, 0.16, 0.08, 0.12)
    for (const dx of [-0.42, 0.42]) box(ink, cx + dx, 0.91, cz, 0.065, 0.29, 0.38, 0.03)
  }
  for (const x of [-2.35, 2.35]) for (const z of [-1.33, 1.55]) workstation(x, z)
  // 静态物件按材质合并，减少拖动时的绘制调用
  const windowGroup = new T.Group()
  scene.add(windowGroup)

  addBatch(room, scene)
  addBatch(windows, windowGroup)
  const targets = new Map()
  const desks = [
    [2.35, 1.55],
    [-2.35, 1.55],
    [2.35, -1.33],
    [-2.35, -1.33]
  ]
  const tableItems = new T.Group()
  scene.add(tableItems)
  function register(id, object, anchor, indicator) {
    targets.set(id, { object, anchor, indicator })
    object.traverse((child) => {
      child.userData.id = id
    })
  }

  const trim = new T.Mesh(new T.BoxGeometry(4.54, 2.1, 0.09), new T.MeshBasicMaterial())
  trim.position.set(-0.7, 2.45, -3.81)
  boardGroup.add(trim)
  register(null, boardGroup, new T.Vector3(-0.7, 3.51, -3.77), trim)

  function placeDevices(items) {
    disposeObjects(tableItems)
    tableItems.clear()
    for (const id of targets.keys()) if (id !== null) targets.delete(id)
    desks.forEach(([x, z], index) => {
      const item = items[index]
      batches = new Map()
      const object = new T.Group()
      object.position.set(x, 1.185, z)
      tableItems.add(object)
      if (!item) {
        // 空台面不摆放并不存在的可预约设备。
        box('#aa6445', -0.34, 0.047, 0.02, 1.13, 0.084, 0.77, 0.035, 0, 0.19)
        box(ivory, -0.34, 0.102, 0.02, 1.09, 0.041, 0.73, 0.018, 0, 0.19)
        box(ink, -0.34, 0.134, 0.02, 0.023, 0.019, 0.71, 0, 0, 0.19)
        for (let i = 0; i < 4; i++) box(steel, -0.07, 0.131, -0.21 + 0.1 * i, 0.32, 0.01, 0.018)
        tube(sage, 0.85, 0.17, -0.19, 0.14, 0.34)
        for (let i = 0; i < 3; i++)
          box(
            [oak, ink, rust][i],
            0.78 + 0.068 * i,
            0.42,
            -0.18,
            0.037,
            0.5,
            0.037,
            0,
            0,
            0,
            (1 - i) * 0.21
          )
        if (index === 1) plant(-1.18, 0, -0.29, 0.57)
        if (index === 2) bottles(-1.39, 0, -0.32, 3)
        addBatch(batches, object)
        return
      }
      buildDevice(item.name, { box, tube, oval })
      addBatch(batches, object)
      const top = new T.Box3().setFromObject(object).max.y
      const ring = new T.Mesh(new T.TorusGeometry(1.13, 0.047, 8, 64), new T.MeshBasicMaterial())
      ring.rotation.x = Math.PI / 2
      ring.scale.y = 0.55
      ring.position.y = 0.035
      object.add(ring)
      register(item.id, object, new T.Vector3(x, top + 0.1, z), ring)
    })
  }
  return { windows: windowGroup, targets, placeDevices }
}

export function createLab(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  const sun = new T.DirectionalLight('#fff2df', 2.2)
  sun.position.set(5, 10, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 28 })
  sun.shadow.normalBias = 0.018
  sun.shadow.radius = 4
  scene.add(sun, new T.HemisphereLight('#fffaff', '#ecd6cb', 1.95))
  const { windows, targets, placeDevices } = furnish(scene)
  const ray = new T.Raycaster()
  let pickable = []
  function setItems(items) {
    placeDevices(items)
    pickable = Array.from(targets.values(), (target) => target.object)
    renderer.shadowMap.needsUpdate = true
  }

  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect()
    const x = (clientX - rect.left) / rect.width
    const y = (clientY - rect.top) / rect.height
    ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera)
    // null 代表整间实验室，undefined 表示点击空白处。
    return ray.intersectObjects(pickable, true)[0]?.object.userData.id
  }

  function highlight(items, hovered) {
    for (const item of items) {
      const target = targets.get(item.id)
      if (!target) continue
      const active = item.selected || item.id === hovered
      target.indicator.material.color.set(active ? '#ef8432' : item.color)
      target.object.traverse((mesh) => {
        const material = mesh.material
        if (!material?.emissive) return
        material.emissive.set(active ? '#e87930' : item.color)
        material.emissiveIntensity = item.id === hovered ? 0.38 : item.selected ? 0.22 : 0.045
      })
    }
  }

  const bounds = new T.Box3(new T.Vector3(-5.2, -0.46, -4.2), new T.Vector3(5.2, 3.94, 4.2))
  function draw(yaw, elevation, zoom) {
    // 从左侧观察时切去上半段侧墙，避免挡住工位。
    const showWindows = yaw >= 0
    if (windows.visible !== showWindows) {
      windows.visible = showWindows
      renderer.shadowMap.needsUpdate = true
    }
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    if (
      canvas.width !== Math.floor(width * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(height * renderer.getPixelRatio())
    )
      renderer.setSize(width, height, false)
    camera.position.setFromSphericalCoords(
      24,
      T.MathUtils.degToRad(90 - elevation),
      T.MathUtils.degToRad(yaw)
    )
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    const projected = bounds.clone().applyMatrix4(camera.matrixWorldInverse)
    const size = projected.getSize(new T.Vector3())
    const center = projected.getCenter(new T.Vector3())
    const scale = (Math.max(size.x / width, size.y / height) * 1.06) / zoom
    camera.left = center.x - (width * scale) / 2
    camera.right = center.x + (width * scale) / 2
    camera.bottom = center.y - (height * scale) / 2
    camera.top = center.y + (height * scale) / 2
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    const pins = []
    for (const [id, target] of targets) {
      const point = target.anchor.clone().project(camera)
      const x = ((1 + point.x) * width) / 2,
        y = ((1 - point.y) * height) / 2
      if (x >= 0 && x <= width && y >= 0 && y <= height) pins.push({ id, x, y })
    }
    return pins
  }
  function dispose() {
    disposeObjects(scene)
    sun.shadow.dispose()
    renderer.dispose()
  }
  return { draw, setItems, pick, highlight, dispose }
}
