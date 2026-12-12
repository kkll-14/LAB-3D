import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// 每个功能独立成组。桌体和桌上的物品都指向同一个路由。
const cream = '#fff4dd',
  white = '#fffdf4',
  sand = '#ebcca5',
  wood = '#c18756'
const orange = '#df6936',
  apricot = '#ffab5f',
  dark = '#393c3d',
  glass = '#264547'
const sage = '#679383',
  mint = '#99e6cd',
  copper = '#975537'

const lightStrip = '#fff3bd'

// 玻璃单独绘制，不写入阴影贴图，让阳光从窗格之间投进室内。
function windowView(night) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const sky = ctx.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, night ? '#334564' : '#96cfdf')
  sky.addColorStop(0.73, night ? '#986c79' : '#fff2cb')
  sky.addColorStop(1, night ? '#d5946b' : '#ffe1ac')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1024, 256)
  ctx.fillStyle = '#fff4ce'
  ctx.beginPath()
  ctx.arc(night ? 780 : 164, 94, 29, 0, Math.PI * 2)
  ctx.fill()
  if (night) {
    for (let i = 0; i < 60; i++) ctx.fillRect((i * 147) % 1024, (i * i * 7) % 120, 2, 2)
  } else {
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = '#fffdf0a6'
      ctx.beginPath()
      ctx.ellipse(40 + i * 119, 80 + (i % 3) * 24, 54, 9, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  for (let i = 0; i < 22; i++) {
    const x = i * 48,
      y = 123 + Math.round(35 * Math.sin(i * 4.7) + 30 * Math.cos(i * 1.1))
    ctx.fillStyle = night ? (i % 2 ? '#3f475a' : '#545266') : i % 2 ? '#c3cfc6' : '#d4dbcc'
    ctx.fillRect(x, y + 31, 44, 200)
    for (let j = 0; j < 12; j++) {
      ctx.fillStyle = night ? ((i + j) % 3 ? '#ffcd81' : '#606174') : '#fbedd3'
      ctx.fillRect(x + 6 + (j % 3) * 12, y + 40 + Math.floor(j / 3) * 14, 6, 8)
    }
  }
  for (let i = 0; i < 47; i++) {
    ctx.fillStyle = (night ? ['#294753', '#3c5a5c'] : ['#90b49a', '#adbe89'])[i % 2]
    ctx.beginPath()
    ctx.arc(i * 23, 225 + Math.sin(i * 7) * 25, 25 + (i % 4) * 8, 0, Math.PI * 2)
    ctx.fill()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

function addLighting(scene) {
  const sunlight = new T.DirectionalLight('#ffe0a5', 3.45)
  sunlight.position.set(-6, 8, -11)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(2048, 2048)
  Object.assign(sunlight.shadow.camera, {
    left: -13,
    right: 13,
    top: 13,
    bottom: -13,
    near: 0.1,
    far: 40
  })
  sunlight.shadow.normalBias = 0.018
  sunlight.shadow.bias = -0.00013
  sunlight.shadow.radius = 4
  const sky = new T.HemisphereLight('#fff8ef', '#e8c2ab')
  const bounce = new T.DirectionalLight('#fff0dc')
  bounce.position.set(4, 8, 7)
  scene.add(sunlight, sky, bounce)
  const outside = [windowView(false), windowView(true)]
  const lamps = [],
    glassPanes = []
  const halo = document.createElement('canvas')
  halo.width = halo.height = 128
  const ctx = halo.getContext('2d')
  const light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  light.addColorStop(0, '#fff9c9eb')
  light.addColorStop(0.22, '#ffcd7b72')
  light.addColorStop(1, '#ffac4900')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 128, 128)
  const glowMap = new T.CanvasTexture(halo)
  glowMap.colorSpace = T.SRGBColorSpace
  const glow = new T.SpriteMaterial({
    map: glowMap,
    blending: T.AdditiveBlending,
    depthWrite: false
  })
  for (const side of [-1, 1]) {
    const pane = new T.PlaneGeometry(4.92, 2.62)
    const uv = pane.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (side === 1 ? 1 : 0)) * 0.5)
    const windowMesh = new T.Mesh(pane, new T.MeshBasicMaterial({ map: outside[0] }))
    windowMesh.position.set(side * 5.72, 2.51, -5.18)
    scene.add(windowMesh)
    glassPanes.push(windowMesh.material)
    const lamp = new T.PointLight('#ffbb66', 0, 7, 2)
    lamp.position.set(side * 3.04, 3.21, -3.93)
    const bulb = new T.Sprite(glow)
    bulb.position.set(side * 3.04, 3.43, -4.32)
    bulb.scale.setScalar(2.1)
    scene.add(lamp, bulb)
    lamps.push(lamp)
  }
  const key = new T.PointLight('#ffd99c', 0, 9, 2)
  key.position.set(-0.6, 5.2, 2)
  scene.add(key)
  const entryLights = [-1, 1].map((side) => {
    const light = new T.PointLight('#ffca82', 0, 4.7, 2)
    light.position.set(side * 5.68, 3.5, 4.18)
    scene.add(light)
    return light
  })
  function setNight(night) {
    for (const pane of glassPanes) pane.map = outside[Number(night)]
    sunlight.intensity = night ? 0.54 : 2.91
    sunlight.color.set(night ? '#b0d4ff' : '#ffe6bc')
    sky.color.set(night ? '#babfdc' : '#fffaff')
    sky.intensity = night ? 1.18 : 1.82
    bounce.intensity = night ? 0.73 : 1.17
    key.intensity = night ? 32 : 5
    for (const lamp of lamps) lamp.intensity = night ? 18 : 3
    for (const light of entryLights) light.intensity = night ? 7 : 0
    glow.opacity = night ? 0.96 : 0.45
  }
  setNight(false)
  function dispose() {
    sunlight.shadow.dispose()
    outside.forEach((texture) => texture.dispose())
    glowMap.dispose()
    glow.dispose()
  }
  return { setNight, dispose }
}

function buildRoom(scene, admin) {
  const stations = []
  const objects = new Map()
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 128
  const ctx = shadowCanvas.getContext('2d')
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#4e230db0')
  fade.addColorStop(0.55, '#54290960')
  fade.addColorStop(1, '#5a321400')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 128, 128)
  const shadeMap = new T.CanvasTexture(shadowCanvas)
  shadeMap.colorSpace = T.SRGBColorSpace

  function shadow(x, z, w, d, level = 0.014, opacity = 0.62) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: shadeMap, transparent: true, opacity, depthWrite: false })
    )
    plane.rotation.x = -Math.PI / 2
    plane.position.set(x, level, z)
    scene.add(plane)
  }
  // 同一物品的同色几何体合批，保留整组拾取能力。
  function model(key, x, z, top, build) {
    const group = new T.Group()
    group.position.set(x, 0, z)
    scene.add(group)
    const batches = new Map()
    function piece(shape, color, a, b, c, rx = 0, ry = 0, rz = 0) {
      const g = shape.index ? shape.toNonIndexed() : shape
      g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(a, b, c)
      if (!batches.has(color)) batches.set(color, [])
      batches.get(color).push(g)
    }
    function box(color, x, y, z, w, h, d, r = 0, ...rotation) {
      piece(
        r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
        color,
        x,
        y,
        z,
        ...rotation
      )
    }
    function tube(color, x, y, z, r, h, base = r, ...rotation) {
      piece(new T.CylinderGeometry(r, base, h, 32), color, x, y, z, ...rotation)
    }
    function oval(color, x, y, z, w, h, d, rz = 0, ry = 0) {
      piece(new T.SphereGeometry(1, 24, 14).scale(w, h, d), color, x, y, z, 0, ry, rz)
    }
    function ring(color, x, y, z, r, t, rx = 0, ry = 0, rz = 0) {
      piece(new T.TorusGeometry(r, t, 8, 56), color, x, y, z, rx, ry, rz)
    }
    function desk(w = 3.38, body = cream) {
      shadow(x, z, w * 1.48, 2.62)
      box(dark, 0, 0.1, 0, w - 0.41, 0.18, 1.08, 0.07)
      box(body, 0, 0.57, 0, w - 0.25, 0.95, 1.21, 0.085)
      box(wood, 0, 1.075, 0, w, 0.16, 1.52, 0.068)
      box(sand, 0, 1.164, 0, w - 0.05, 0.05, 1.47, 0.024)
      for (let i = 0; i < 6; i++)
        box(wood, -w / 2 + 0.35 + i * 0.105, 0.58, 0.619, 0.05, 0.79, 0.055, 0.02)
      box(white, 0.41, 0.59, 0.61, w - 1.45, 0.71, 0.038, 0.018)
      box(copper, 0.41, 0.79, 0.64, 0.46, 0.055, 0.042, 0.018)
    }
    function plant(a, b, c, s) {
      tube(cream, a, b + 0.3 * s, c, 0.4 * s, 0.6 * s, 0.31 * s)
      tube(wood, a, b + 0.61 * s, c, 0.35 * s, 0.025 * s)
      for (let i = 0; i < 12; i++) {
        const angle = i * 2.4,
          j = i % 4
        oval(
          [sage, '#96af64', '#497860'][i % 3],
          a + Math.cos(angle) * (0.07 + 0.145 * j) * s,
          b + (1.37 - 0.135 * j) * s,
          c - Math.sin(angle) * (0.07 + 0.145 * j) * s,
          0.16 * s,
          0.57 * s,
          0.085 * s,
          -0.12 - j * 0.36,
          angle
        )
      }
    }
    function bottles(a, b, c) {
      for (let i = 0; i < 4; i++) {
        const xx = a + i * 0.285,
          h = 0.28 + (i % 3) * 0.1
        tube([sage, apricot, orange, glass][i], xx, b + h / 2, c, 0.115, h)
        tube(cream, xx, b + h * 0.46, c, 0.117, h * 0.38)
        tube(dark, xx, b + h + 0.055, c, 0.078, 0.105)
      }
    }
    function avatar(a, b, c, s, color) {
      oval(color, a, b + 0.23 * s, c, 0.38 * s, 0.21 * s, 0.045 * s)
      oval(color, a, b + 0.72 * s, c, 0.245 * s, 0.245 * s, 0.065 * s)
    }
    build({ box, tube, oval, ring, desk, plant, bottles, avatar })
    for (const [color, geometries] of batches) {
      const material = new T.MeshStandardMaterial({
        color,
        roughness: color === glass ? 0.3 : 0.69
      })
      if (color === lightStrip || color === mint) {
        material.emissive.set(color)
        material.emissiveIntensity = 0.81
      }
      const mesh = new T.Mesh(mergeGeometries(geometries), material)
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
    }
    if (key) {
      for (const child of group.children) child.userData.key = key
      objects.set(key, group)
      stations.push({ key, point: new T.Vector3(x, top, z) })
    }
  }

  model(null, 0, 0, 0, ({ box, oval, tube, ring, plant, bottles }) => {
    // 奶油色瓷砖、木饰面基座和开放式前厅
    box(copper, 0, -0.48, 0, 18.56, 0.32, 11.8, 0.14)
    box(wood, 0, -0.28, 0, 18.64, 0.27, 11.92, 0.11)
    box(cream, 0, -0.135, 0, 18.58, 0.19, 11.85, 0.08)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 8; j++) {
        box(
          (i + j) % 2 ? '#f6ead6' : '#f3e5cd',
          (i - 5.5) * 1.5,
          -0.044,
          (j - 3.5) * 1.4,
          1.48,
          0.088,
          1.38
        )
      }
    // 在实体后墙上为两扇窗留出透光区。
    box('#f4e3c9', 0, 0.55, -5.57, 18.4, 1.1, 0.29)
    box('#f4e3c9', 0, 4.01, -5.57, 18.4, 0.4, 0.29)
    box('#f4e3c9', 0, 2.45, -5.57, 6.52, 2.71, 0.29)
    for (const side of [-1, 1]) box('#f4e3c9', side * 8.69, 2.45, -5.57, 1.02, 2.71, 0.29)
    box(sand, 0, 4.24, -5.57, 18.53, 0.15, 0.43, 0.06)
    box(wood, 0, 0.18, -5.39, 18.18, 0.35, 0.1)
    // 背墙中央的原子标识与木格栅
    for (let i = -12; i <= 12; i++)
      box(i % 2 ? wood : '#d6a071', i * 0.219, 2.1, -5.35, 0.154, 4.16, 0.16, 0.03)
    box(cream, 0, 2.33, -5.15, 4.31, 3.55, 0.34, 0.17)
    tube(copper, 0, 2.57, -4.925, 1.34, 0.1, 1.34, Math.PI / 2)
    tube(orange, 0, 2.57, -4.857, 1.24, 0.09, 1.24, Math.PI / 2)
    for (const angle of [0, 1.047, -1.047]) {
      const orbit = new T.Mesh(
        new T.TorusGeometry(1, 0.036, 10, 60).scale(1, 0.37, 1),
        new T.MeshBasicMaterial({ color: cream })
      )
      orbit.position.set(0, 2.57, -4.76)
      orbit.rotation.z = angle
      scene.add(orbit)
    }
    oval(cream, 0, 2.57, -4.72, 0.14, 0.14, 0.1)
    for (const side of [-1, 1]) {
      const x = side * 5.72
      // 采光窗与百叶
      for (const edge of [-1, 1]) {
        box(wood, x + edge * 2.5, 2.51, -5.34, 0.117, 2.79, 0.3, 0.039)
        box(wood, x, 2.51 + edge * 1.337, -5.34, 5.12, 0.12, 0.3, 0.04)
      }
      for (const offset of [-1.22, 0, 1.22]) box(white, x + offset, 2.51, -5.15, 0.075, 2.61, 0.1)
      box(white, x, 3.09, -5.136, 4.96, 0.074, 0.11)
      box(sand, x, 1.14, -5, 5.3, 0.12, 0.86, 0.04)
      for (let i = 0; i < 3; i++)
        box(cream, x, 3.81 - i * 0.125, -5.04, 5.04, 0.078, 0.23, 0.03, -0.18)
      box('#f1dec3', side * 9.08, 1.87, -3.73, 0.27, 3.76, 3.89, 0.065)
      box(sand, side * 9.08, 3.8, -3.73, 0.38, 0.14, 3.99, 0.05)
      box('#eddbbf', side * 9.08, 0.38, 1.92, 0.25, 0.76, 7.42, 0.05)
      box(sand, side * 9.08, 0.79, 1.92, 0.35, 0.12, 7.51, 0.04)
      for (let i = 0; i < 5; i++) {
        box(sage, x + (i - 2) * 0.99, 0.57, -5.01, 0.97, 1.09, 0.73, 0.055)
        box(cream, x + (i - 2) * 0.99, 0.94, -4.64, 0.33, 0.048, 0.05, 0.018)
      }
      plant(side * 7.68, 1.21, -4.97, 0.83)
      bottles(x - 0.36, 1.21, -4.96)
      // 两侧盆栽与嵌铜导向线
      plant(side * 8.1, 0, 4.54, 1.28)
      shadow(side * 8.1, 4.54, 2.18, 1.65)
      plant(side * 8.31, 0, -0.65, 0.96)
      box('#d8b58a', side * 2.66, 0.013, 1.13, 0.052, 0.018, 7.73)
      for (const z of [-2.73, 0.47, 3.74]) {
        box('#d8b58a', side * 3.19, 0.014, z, 1.1, 0.018, 0.05)
        tube(wood, side * 2.66, 0.025, z, 0.095, 0.025)
      }
      if (!admin) {
        // 学生空间的后排为收纳台，不产生管理入口
        for (const i of [-1, 0, 1]) {
          box(wood, x + i * 1.12, 0.58, -3.62, 1.1, 1.14, 1.09, 0.065)
          box(cream, x + i * 1.12, 0.6, -3.06, 1, 0.94, 0.07, 0.035)
          box(copper, x + i * 1.12, 0.89, -3.02, 0.29, 0.05, 0.055)
        }
        box(sand, x, 1.21, -3.62, 3.62, 0.16, 1.32, 0.06)
        bottles(x - 0.15, 1.29, -3.5)
        plant(x - 1.16, 1.29, -3.47, 0.65)
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        box(wood, side * (1.56 + i * 0.18), 0.017, 5.125, 0.09, 0.028, 0.38, 0.01)
    }
    // 入口和两侧低墙内嵌灯带，保留中央通道。
    box(lightStrip, 0, -0.174, 5.932, 17.72, 0.054, 0.045, 0.018)
    for (const side of [-1, 1]) {
      box(lightStrip, side * 8.944, 0.657, 1.99, 0.04, 0.049, 7.06)
      for (let j = 0; j < 3; j++) {
        const z = -2.73 + j * 3.2
        tube(lightStrip, side * 2.66, 0.049, z, 0.068, 0.025)
      }
      // 铜臂壁灯与磨砂玻璃罩
      const wx = side * 3.04
      box(copper, wx, 3.64, -5.22, 0.29, 0.55, 0.15, 0.07)
      box(wood, wx, 3.82, -4.87, 0.09, 0.1, 0.74, 0.03)
      tube(copper, wx, 3.715, -4.51, 0.07, 0.28)
      tube(wood, wx, 3.56, -4.51, 0.139, 0.21, 0.34)
      oval(lightStrip, wx, 3.421, -4.51, 0.223, 0.16, 0.223)
      // 两边窗台的书脊、文件标签和细长花槽
      for (let i = 0; i < 4; i++) {
        const x = side * (4.04 + i * 0.156),
          h = 0.42 + (i % 3) * 0.104
        box([copper, orange, sage, glass][i], x, 1.215 + h / 2, -4.98, 0.143, h, 0.4, 0.016)
        box(cream, x, 1.37, -4.77, 0.09, 0.055, 0.022)
      }
      shadow(8.3 * side, -0.65, 1.56, 1.43)
      box(wood, side * 8.47, 0.226, 2.04, 0.72, 0.437, 2.34, 0.075)
      box('#704d3a', side * 8.47, 0.456, 2.04, 0.58, 0.06, 2.21, 0.029)
      for (let j = -3; j <= 3; j++) {
        const z = 2.04 + j * 0.313
        oval(sage, side * 8.48, 0.665, z, 0.119, 0.341, 0.108, -0.52)
        oval('#96af64', side * 8.33, 0.691, z, 0.1, 0.35, 0.132, 0.42)
        oval(j % 2 ? apricot : cream, side * 8.396, 0.99, z, 0.106, 0.132, 0.103)
      }
      shadow(side * 8.43, 2.04, 1.55, 3.66)
    }
    if (!admin) {
      // 学生空间前排左侧是一张带软垫的阅读长椅和书桌。
      const seat = -5.65
      shadow(seat, 3.05, 4.57, 2.39)
      box(wood, seat, 0.289, 3, 2.94, 0.53, 1.15, 0.074)
      box(sage, seat, 0.631, 3, 3.03, 0.267, 1.21, 0.117)
      box(sage, seat, 1.045, 2.526, 3.05, 0.94, 0.289, 0.137, -0.12)
      for (const s of [-1, 1]) {
        box(wood, seat + s * 1.51, 0.71, 3, 0.14, 0.83, 1.17, 0.055)
        box(
          s < 0 ? apricot : cream,
          seat + s * 0.963,
          1.009,
          2.91,
          0.673,
          0.636,
          0.273,
          0.13,
          -0.198,
          0,
          s * 0.17
        )
      }
      for (let i = 0; i < 4; i++)
        oval('#416e60', seat - 0.69 + 0.46 * i, 1.245, 2.696, 0.032, 0.032, 0.024)
      shadow(seat, 4.417, 2.6, 1.592)
      tube(copper, seat, 0.076, 4.417, 0.484, 0.123, 0.553)
      tube(wood, seat, 0.383, 4.417, 0.11, 0.575)
      tube(sand, seat, 0.703, 4.417, 0.926, 0.125, 0.952)
      for (let i = 0; i < 2; i++) {
        const cover = i ? orange : glass
        box(
          cover,
          seat - 0.147,
          0.813 + i * 0.115,
          4.483,
          0.844,
          0.087,
          0.528,
          0.026,
          0,
          0.267 - i * 0.44
        )
        box(
          cream,
          seat - 0.147,
          0.852 + i * 0.115,
          4.483,
          0.813,
          0.063,
          0.51,
          0.018,
          0,
          0.267 - i * 0.44
        )
      }
      tube(white, seat + 0.499, 0.934, 4.307, 0.143, 0.32, 0.13)
      tube(copper, seat + 0.499, 1.097, 4.307, 0.119, 0.009)
      ring(white, seat + 0.637, 0.951, 4.307, 0.088, 0.026)
      // 右侧展示架放置螺旋模型与标本瓶。
      shadow(5.55, 3.58, 4.6, 2.91)
      box(copper, 5.55, 0.11, 3.58, 2.9, 0.2, 1.22, 0.07)
      box(cream, 5.55, 0.599, 3.58, 3.11, 0.868, 1.306, 0.072)
      box(wood, 5.55, 1.065, 3.58, 3.3, 0.152, 1.438, 0.054)
      box('#93664c', 5.55, 0.608, 4.237, 2.79, 0.635, 0.027)
      for (let i = 0; i < 11; i++) {
        const x = 4.341 + i * 0.171
        box([cream, sage, apricot, glass][i % 4], x, 0.578, 4.276, 0.148, 0.52, 0.147, 0.014)
        box(white, x, 0.427, 4.354, 0.088, 0.035, 0.017)
      }
      box(sand, 6.575, 0.609, 4.297, 0.654, 0.504, 0.125, 0.034)
      box(copper, 6.575, 0.694, 4.367, 0.207, 0.072, 0.039, 0.017)
      bottles(5.802, 1.143, 3.62)
      tube(glass, 4.934, 1.205, 3.552, 0.604, 0.132)
      ring(lightStrip, 4.934, 1.279, 3.552, 0.485, 0.027, Math.PI / 2)
      for (let j = 0; j < 11; j++) {
        const angle = j * 0.467,
          level = 1.37 + j * 0.151
        box(sand, 4.934, level, 3.552, 0.763, 0.048, 0.048, 0, 0, angle)
        for (const side of [-1, 1]) {
          oval(
            side === 1 ? orange : sage,
            4.934 + side * 0.387 * Math.cos(angle),
            level,
            3.552 - side * 0.387 * Math.sin(angle),
            0.127,
            0.127,
            0.127
          )
        }
      }
    }
    box(wood, 0, 0.012, 5.125, 2.74, 0.024, 0.052)
  })
  // 中央助手
  model('AIChat', 0, admin ? -0.36 : -0.99, 3.38, ({ tube, box, oval, ring }) => {
    shadow(0, admin ? -0.36 : -0.99, 5.35, 4.62)
    tube(wood, 0, 0.13, 0, 2.01, 0.25, 2.06)
    tube(white, 0, 0.31, 0, 1.88, 0.2, 1.97)
    ring(orange, 0, 0.425, 0, 1.71, 0.047, Math.PI / 2)
    tube(sage, 0, 0.51, 0, 0.95, 0.18, 1.05)
    oval(white, 0, 1.19, 0, 0.73, 0.76, 0.62)
    box(orange, 0, 1.22, 0.588, 0.52, 0.29, 0.092, 0.045)
    box(cream, 0, 1.22, 0.645, 0.29, 0.055, 0.035)
    box(cream, 0, 1.22, 0.645, 0.055, 0.186, 0.035)
    tube(dark, 0, 1.84, 0, 0.4, 0.29)
    box(white, 0, 2.46, 0, 2.14, 1.52, 1.44, 0.58)
    box(glass, 0, 2.48, 0.57, 1.82, 1.1, 0.45, 0.22)
    for (const s of [-1, 1]) {
      oval(mint, s * 0.384, 2.56, 0.798, 0.092, 0.177, 0.044)
      oval(apricot, s * 0.57, 2.29, 0.796, 0.116, 0.044, 0.019)
      oval(orange, s * 1.035, 2.44, 0.02, 0.21, 0.39, 0.39)
      oval(white, s * 0.866, 1.29, 0, 0.215, 0.498, 0.29, s * 0.41)
    }
    for (let i = -3; i <= 3; i++)
      oval(mint, i * 0.049, 2.285 + i * i * 0.007, 0.798, 0.033, 0.03, 0.025)
    tube(copper, 0, 3.33, 0, 0.042, 0.27)
    oval(orange, 0, 3.55, 0, 0.15, 0.15, 0.15)
  })
  // 桌历
  model('StudentLab', -5.64, admin ? 0.3 : -0.04, 2.91, ({ desk, box, ring, plant }) => {
    desk()
    box(copper, 0, 1.28, 0, 2.11, 0.15, 0.83, 0.06)
    box(white, 0, 2.065, 0, 2.04, 1.58, 0.26, 0.095)
    box(orange, 0, 2.62, 0.058, 2.06, 0.44, 0.26, 0.09)
    for (const x of [-0.62, 0.62]) ring(dark, x, 2.86, 0.045, 0.165, 0.043, 0, Math.PI / 2)
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        box(
          i === 2 && j === 1 ? orange : j === 2 ? sage : sand,
          (i - 2) * 0.347,
          1.52 + j * 0.325,
          0.149,
          0.224,
          0.2,
          0.066,
          0.03
        )
      }
    plant(-1.37, 1.19, 0.21, 0.47)
  })
  // 查询机，学生版放在入口处
  model('MyReservation', admin ? -5.64 : 0, 3.7, 2.24, ({ box }) => {
    shadow(admin ? -5.64 : 0, 3.7, 3.71, 2.38)
    box(dark, 0, 0.1, 0, 2.43, 0.18, 1.28, 0.07)
    box(sage, 0, 0.84, 0, 2.19, 1.45, 0.96, 0.15)
    box(cream, 0, 1.59, 0, 2.33, 1.46, 1.02, 0.15)
    box(glass, 0, 1.64, 0.526, 2.06, 1.14, 0.11, 0.055)
    for (let i = 0; i < 3; i++) {
      box(i === 0 ? apricot : mint, -0.73, 1.97 - i * 0.323, 0.602, 0.19, 0.183, 0.05, 0.02)
      box(white, 0.04, 1.97 - i * 0.323, 0.6, 1.09 - 0.174 * i, 0.1, 0.045, 0.018)
    }
    box(dark, 0, 0.68, 0.515, 1.19, 0.137, 0.126, 0.048)
    box(white, 0, 0.548, 0.663, 0.86, 0.044, 0.49, 0.013, 0.55)
  })
  // 工牌与个人资料台
  model('Profile', 5.64, admin ? 3.7 : -0.04, 2.4, ({ desk, box, avatar, plant }) => {
    desk(3.18, sage)
    box(copper, 0, 1.27, 0, 1.86, 0.13, 0.62, 0.056)
    box(white, 0, 1.91, 0, 1.8, 1.21, 0.22, 0.104)
    box(orange, 0, 2.48, 0.07, 0.47, 0.23, 0.15, 0.066)
    avatar(-0.43, 1.528, 0.119, 0.81, sage)
    for (let i = 0; i < 3; i++)
      box(
        i ? wood : orange,
        0.376,
        2.101 - i * 0.191,
        0.128,
        0.684 - i * 0.102,
        0.087,
        0.047,
        0.019
      )
    plant(1.21, 1.19, 0, 0.52)
  })
  if (admin) {
    model('LabManage', -5.64, -3.05, 2.96, ({ desk, box }) => {
      desk(3.65)
      box(sage, 0, 1.27, 0, 2.94, 0.14, 1.17, 0.058)
      for (const [x, height] of [
        [-0.886, 1.15],
        [0, 1.87],
        [0.886, 1.44]
      ]) {
        box(white, x, 1.34 + height / 2, 0, 0.81, height, 0.9, 0.065)
        box(orange, x, 1.36 + height, 0, 0.89, 0.11, 0.98, 0.035)
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < Math.floor(height / 0.36); j++)
            box(glass, x - 0.169 + i * 0.34, 1.53 + 0.338 * j, 0.462, 0.194, 0.195, 0.041, 0.014)
      }
    })
    model('EquipmentManage', 5.64, -3.05, 3.12, ({ desk, box, tube, oval, bottles }) => {
      desk(3.68)
      box(white, -0.21, 1.32, 0, 1.25, 0.25, 1, 0.09)
      box(sage, 0.11, 1.95, -0.165, 0.41, 1.27, 0.41, 0.13)
      box(dark, -0.242, 1.83, 0.06, 1.07, 0.129, 0.67, 0.057)
      box(mint, -0.33, 1.92, 0.06, 0.54, 0.05, 0.26)
      tube(dark, -0.35, 2.21, 0.03, 0.191, 0.34)
      tube(cream, -0.31, 2.62, 0, 0.282, 0.69, 0.28, 0.22, 0, -0.21)
      tube(glass, -0.22, 3.074, 0.102, 0.17, 0.349, 0.17, 0.22, 0, -0.21)
      oval(orange, 0.27, 2.29, 0.142, 0.215, 0.215, 0.142)
      bottles(0.57, 1.19, 0.35)
    })
    model('ReservationAudit', 5.64, 0.3, 2.99, ({ desk, box }) => {
      desk()
      box(copper, 0, 1.284, 0, 1.96, 0.18, 0.75, 0.06)
      box(wood, 0, 2.16, 0, 1.67, 1.92, 0.23, 0.09)
      box(white, 0, 2.148, 0.112, 1.466, 1.651, 0.077, 0.03)
      box(dark, 0, 3.001, 0.114, 0.752, 0.319, 0.168, 0.077)
      for (let i = 0; i < 3; i++) {
        box(sand, 0.228, 2.56 - i * 0.431, 0.163, 0.68, 0.098, 0.039, 0.018)
        box(sage, -0.505, 2.494 - i * 0.431, 0.176, 0.235, 0.082, 0.05, 0.023, 0, 0, -0.79)
        box(sage, -0.355, 2.54 - i * 0.431, 0.181, 0.339, 0.082, 0.056, 0.024, 0, 0, 0.87)
      }
      box(orange, 1.16, 1.22, 0.1, 0.182, 0.075, 0.899, 0.035, 0, 0.37)
    })
    model('UserManage', 0, 3.69, 1.69, ({ box, avatar }) => {
      shadow(0, 3.69, 4.57, 2.26)
      for (const s of [-1, 1]) {
        box(dark, s * 1.336, 0.077, 0, 0.596, 0.154, 1.69, 0.061)
        box(cream, s * 1.336, 0.742, 0, 0.486, 1.34, 1.52, 0.092)
        box(glass, s * 1.336, 1.443, 0, 0.497, 0.166, 1.52, 0.078)
        box(mint, s * 1.336, 1.537, 0.304, 0.31, 0.044, 0.472, 0.021)
        box(sage, s * 1.336, 0.808, 0.763, 0.134, 0.771, 0.039, 0.019)
        box('#b0d6c7', s * 0.831, 0.809, 0, 0.573, 0.85, 0.09, 0.042)
      }
      box(wood, 0, 0.71, 0, 0.206, 1.42, 0.28, 0.05)
      box(glass, 0, 1.446, 0, 1.34, 1.036, 0.25, 0.117)
      avatar(-0.205, 1.044, 0.141, 0.84, mint)
      avatar(0.289, 1.044, 0.14, 0.61, apricot)
    })
  }
  return { stations, objects }
}

export function createControlRoom(canvas, admin) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 90)
  const lighting = addLighting(scene)
  const { objects, stations } = buildRoom(scene, admin)
  const ray = new T.Raycaster()
  const targets = Array.from(objects.values())
  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height),
      camera
    )
    return ray.intersectObjects(targets, true)[0]?.object.userData.key
  }
  // 根据实际的地板和墙顶投影取景，保持物件与屏幕标记共用同一摄影机。
  const edges = []
  for (const x of [-9.4, 9.4]) {
    for (const [y, z] of [
      [-0.64, 6],
      [-0.64, -6],
      [4.34, -6],
      [3.87, -1.75],
      [1, 5.75]
    ])
      edges.push(new T.Vector3(x, y, z))
  }
  function frameCamera(yaw, tilt, w, h, preview = false) {
    camera.aspect = w / h
    camera.position.setFromSphericalCoords(
      30,
      T.MathUtils.degToRad(90 - tilt),
      T.MathUtils.degToRad(yaw)
    )
    camera.position.y += 1.48
    camera.lookAt(0, 1.48, 0)
    camera.updateMatrixWorld()
    camera.zoom = 1
    camera.updateProjectionMatrix()
    const bounds = new T.Box3().setFromPoints(edges.map((p) => p.clone().project(camera)))
    const size = bounds.getSize(new T.Vector3())
    const mid = bounds.getCenter(new T.Vector3())
    const inset = preview ? 6 : h < 460 ? 76 : 130
    camera.zoom = Math.min(1.94 / size.x, (2 - inset / h) / size.y)
    camera.updateProjectionMatrix()
    const m = camera.projectionMatrix
    m.elements[8] = mid.x * camera.zoom
    m.elements[9] = mid.y * camera.zoom + (!preview && h < 460 ? 16 : 0) / h
    camera.projectionMatrixInverse.copy(m).invert()
  }

  // 在同一个 WebGL 上下文内绘制竖屏预览，完成后立即恢复主视口。
  function previews(views, targets, night) {
    lighting.setNight(night)
    const ratio = renderer.getPixelRatio()
    const size = renderer.getSize(new T.Vector2())
    const w = 144,
      h = 110
    renderer.setViewport(0, 0, w / ratio, h / ratio)
    try {
      for (const target of targets) {
        const view = views[Number(target.dataset.index)]
        frameCamera(view.yaw, view.tilt, w, h, true)
        renderer.render(scene, camera)
        target.width = w
        target.height = h
        target.getContext('2d').drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h)
      }
    } finally {
      renderer.setViewport(0, 0, size.x, size.y)
    }
  }
  let previous
  function render(yaw, tilt, active, night) {
    lighting.setNight(night)
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return []
    if (previous !== active) {
      for (const [key, group] of objects) {
        for (const mesh of group.children) {
          if (mesh.material.color.getHexString() === mint.slice(1)) continue
          mesh.material.emissive.set('#f78234')
          mesh.material.emissiveIntensity = key === active ? 0.31 : 0
        }
      }
      previous = active
    }
    if (
      canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
      canvas.height !== Math.floor(h * renderer.getPixelRatio())
    )
      renderer.setSize(w, h, false)
    frameCamera(yaw, tilt, w, h)
    renderer.render(scene, camera)
    return stations.map(({ key, point }) => {
      const p = point.clone().project(camera)
      return { key, x: (w * (1 + p.x)) / 2, y: (h * (1 - p.y)) / 2 }
    })
  }
  function dispose() {
    scene.traverse((mesh) => {
      if (mesh.isSprite) return
      mesh.geometry?.dispose()
      mesh.material?.map?.dispose()
      mesh.material?.dispose()
    })
    lighting.dispose()
    renderer.dispose()
  }
  return { render, previews, pick, dispose }
}
