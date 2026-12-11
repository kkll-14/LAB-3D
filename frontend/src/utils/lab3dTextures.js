import * as THREE from 'three'

/**
 * 统一低饱和度建筑石材地面贴图 + 粗糙度贴图
 */
export function createFloorTextures(track) {
  const width = 2048
  const height = 1536

  const cCanvas = document.createElement('canvas')
  cCanvas.width = width
  cCanvas.height = height
  const ctx = cCanvas.getContext('2d')

  // 温润中灰石材底色（保留高光余量，拉大阳光与阴影立体对比）
  ctx.fillStyle = '#dde3ea'
  ctx.fillRect(0, 0, width, height)

  // 微颗粒石材肌理
  for (let i = 0; i < 7000; i++) {
    const rx = (i * 7919) % width
    const ry = (i * 4253) % height
    ctx.fillStyle = i % 2 === 0 ? 'rgba(100, 116, 139, 0.06)' : 'rgba(255, 255, 255, 0.35)'
    ctx.fillRect(rx, ry, 2, 2)
  }

  // 柔和瓷砖勾缝网格
  ctx.strokeStyle = '#c5d0dc'
  ctx.lineWidth = 2
  for (let x = 0; x <= width; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = 0; y <= height; y += 64) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  // 统一建筑冷青灰分区底纹（告别彩虹多色块）
  const zones = [
    { x: 100, y: 96, w: 620, h: 430, tag: 'ZONE A1 · LAB BAY' },
    { x: 1320, y: 96, w: 628, h: 440, tag: 'ZONE B1 · INSTRUMENTS' },
    { x: 100, y: 616, w: 468, h: 344, tag: 'ZONE A2 · OPEN POD' },
    { x: 1474, y: 616, w: 472, h: 350, tag: 'ZONE B2 · AUDIT DESK' },
    { x: 118, y: 1030, w: 530, h: 382, tag: 'ZONE C1 · SCHEDULE' },
    { x: 1388, y: 1036, w: 546, h: 378, tag: 'ZONE C2 · PERSONAL' },
  ]

  for (const z of zones) {
    ctx.fillStyle = 'rgba(14, 90, 110, 0.042)'
    ctx.beginPath()
    ctx.roundRect(z.x, z.y, z.w, z.h, 28)
    ctx.fill()
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.fillStyle = 'rgba(71, 85, 105, 0.5)'
    ctx.font = '600 22px "JetBrains Mono", Consolas, monospace'
    ctx.textAlign = 'left'
    ctx.fillText(z.tag, z.x + 24, z.y + z.h - 22)
  }

  // 中央 AI 核心岛建筑同心圆地标
  const cx = width / 2
  const cy = 752
  ctx.beginPath()
  ctx.arc(cx, cy, 272, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(14, 90, 110, 0.06)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(14, 90, 110, 0.32)'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.setLineDash([14, 10])
  ctx.beginPath()
  ctx.arc(cx, cy, 298, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(14, 90, 110, 0.22)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.setLineDash([])

  // 导引电路线（统一深青蓝）
  const spokes = [
    [432, 348],
    [1618, 348],
    [360, 792],
    [1684, 796],
    [448, 1190],
    [1024, 1248],
    [1618, 1200],
  ]
  ctx.strokeStyle = 'rgba(14, 90, 110, 0.26)'
  ctx.lineWidth = 4
  for (const [tx, ty] of spokes) {
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    const midX = cx + (tx - cx) * 0.54
    ctx.lineTo(midX, cy)
    ctx.lineTo(tx, ty)
    ctx.stroke()

    ctx.fillStyle = '#0e5a6e'
    ctx.beginPath()
    ctx.arc(midX, cy, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(tx, ty, 9, 0, Math.PI * 2)
    ctx.fill()
  }

  // 入口铭牌区
  ctx.fillStyle = 'rgba(36, 50, 66, 0.055)'
  ctx.beginPath()
  ctx.roundRect(816, 1384, 416, 86, 14)
  ctx.fill()
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.fillStyle = '#334155'
  ctx.font = '600 30px "Microsoft YaHei", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('SMART LAB · 入口', 1024, 1438)

  const colorMap = new THREE.CanvasTexture(cCanvas)
  colorMap.colorSpace = THREE.SRGBColorSpace
  colorMap.anisotropy = 8

  // 匹配粗糙度贴图（瓷砖带轻微光泽，接缝哑光）
  const rCanvas = document.createElement('canvas')
  rCanvas.width = 512
  rCanvas.height = 512
  const rctx = rCanvas.getContext('2d')
  rctx.fillStyle = '#9c9c9c' // ~0.61 subtle satin reflection
  rctx.fillRect(0, 0, 512, 512)
  rctx.strokeStyle = '#efefef'
  rctx.lineWidth = 2
  for (let i = 0; i <= 512; i += 32) {
    rctx.beginPath()
    rctx.moveTo(i, 0)
    rctx.lineTo(i, 512)
    rctx.stroke()
    rctx.beginPath()
    rctx.moveTo(0, i)
    rctx.lineTo(512, i)
    rctx.stroke()
  }
  const roughnessMap = new THREE.CanvasTexture(rCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(4, 3)

  return {
    map: track(colorMap),
    roughnessMap: track(roughnessMap),
  }
}

/**
 * 低饱和温润北欧橡木纹理
 */
export function createWoodTexture(track) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#b99876'
  ctx.fillRect(0, 0, 512, 512)

  for (let y = 0; y < 512; y += 3) {
    const wave = Math.sin(y * 0.045) * 7 + Math.cos(y * 0.12) * 3
    ctx.strokeStyle = y % 6 === 0 ? 'rgba(116, 82, 51, 0.22)' : 'rgba(222, 196, 166, 0.16)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(170, y + wave, 340, y - wave, 512, y)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  return track(tex)
}

/**
 * 统一色调服务器机柜蜂窝网孔贴图
 */
export function createRackMeshTexture(track) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#1b2633'
  ctx.fillRect(0, 0, 256, 512)

  ctx.fillStyle = '#0f1722'
  for (let y = 16; y < 496; y += 10) {
    for (let x = 18; x < 238; x += 10) {
      ctx.fillRect(x, y, 5, 5)
    }
  }

  for (let i = 0; i < 6; i++) {
    const top = 26 + i * 76
    ctx.strokeStyle = '#3c4d60'
    ctx.lineWidth = 3
    ctx.strokeRect(14, top, 228, 62)

    ctx.fillStyle = '#2dd4bf'
    ctx.fillRect(208, top + 14, 14, 7)
    ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#2dd4bf'
    ctx.fillRect(186, top + 14, 14, 7)
    ctx.fillStyle = '#64748b'
    ctx.fillRect(26, top + 16, 76, 6)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return track(tex)
}

/**
 * 更具落地感的柔和接触阴影贴图
 */
export function createContactShadowTexture(track) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124)
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.44)')
  grad.addColorStop(0.48, 'rgba(15, 23, 42, 0.2)')
  grad.addColorStop(0.8, 'rgba(15, 23, 42, 0.05)')
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)

  const tex = new THREE.CanvasTexture(canvas)
  return track(tex)
}

/**
 * 窗外斜射日光光束渐变贴图（Volumetric Light Shaft）
 */
export function createLightShaftTexture(track) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  const grad = ctx.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, 'rgba(255, 246, 226, 0.48)')
  grad.addColorStop(0.45, 'rgba(255, 244, 220, 0.18)')
  grad.addColorStop(1, 'rgba(255, 244, 220, 0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 512)

  // 左右边缘柔和羽化
  ctx.globalCompositeOperation = 'destination-in'
  const mask = ctx.createLinearGradient(0, 0, 256, 0)
  mask.addColorStop(0, 'rgba(0,0,0,0)')
  mask.addColorStop(0.18, 'rgba(0,0,0,1)')
  mask.addColorStop(0.82, 'rgba(0,0,0,1)')
  mask.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = mask
  ctx.fillRect(0, 0, 256, 512)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return track(tex)
}

/**
 * 统一深青蓝冷灰风格的屏幕界面贴图（消除彩虹杂色）
 */
export function createScreenTexture(kind, track) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#0c1824'
  ctx.fillRect(0, 0, 512, 320)

  if (kind === 'ai') {
    const grad = ctx.createLinearGradient(0, 0, 512, 320)
    grad.addColorStop(0, '#0b2232')
    grad.addColorStop(1, '#0e5a6e')
    ctx.fillStyle = grad
    ctx.fillRect(10, 10, 492, 300)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.fillRect(10, 10, 492, 46)
    ctx.fillStyle = '#5eead4'
    ctx.font = 'bold 24px "JetBrains Mono", sans-serif'
    ctx.fillText('LAB AI AGENT', 28, 41)
    ctx.fillStyle = '#2dd4bf'
    ctx.beginPath()
    ctx.arc(468, 33, 8, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(94, 234, 212, 0.2)'
    ctx.beginPath()
    ctx.roundRect(28, 76, 178, 30, 15)
    ctx.fill()
    ctx.beginPath()
    ctx.roundRect(220, 76, 196, 30, 15)
    ctx.fill()

    ctx.fillStyle = 'rgba(241, 245, 249, 0.85)'
    ctx.fillRect(28, 128, 360, 12)
    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)'
    ctx.fillRect(28, 154, 290, 12)

    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'
    ctx.beginPath()
    ctx.roundRect(28, 188, 456, 102, 12)
    ctx.fill()
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(46, 208, 120, 12)
    ctx.fillStyle = 'rgba(226, 232, 240, 0.7)'
    ctx.fillRect(46, 234, 220, 10)
    ctx.fillStyle = '#14b8a6'
    ctx.beginPath()
    ctx.roundRect(356, 242, 108, 32, 8)
    ctx.fill()
  } else if (kind === 'oscilloscope') {
    ctx.fillStyle = '#091520'
    ctx.fillRect(10, 10, 492, 300)

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)'
    ctx.lineWidth = 1.5
    for (let x = 24; x <= 488; x += 46) {
      ctx.beginPath()
      ctx.moveTo(x, 20)
      ctx.lineTo(x, 270)
      ctx.stroke()
    }
    for (let y = 20; y <= 270; y += 50) {
      ctx.beginPath()
      ctx.moveTo(24, y)
      ctx.lineTo(488, y)
      ctx.stroke()
    }

    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 4
    ctx.beginPath()
    for (let x = 24; x <= 488; x += 4) {
      const y = 126 + Math.sin(x * 0.055) * 46 * Math.cos(x * 0.014)
      if (x === 24) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()

    ctx.strokeStyle = '#5eead4'
    ctx.lineWidth = 3
    ctx.beginPath()
    for (let x = 24; x <= 488; x += 4) {
      const y = 205 + (Math.sin(x * 0.04) > 0 ? -22 : 22)
      if (x === 24) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()

    ctx.fillStyle = '#94a3b8'
    ctx.font = 'bold 18px "JetBrains Mono", monospace'
    ctx.fillText('CH1 2.00V   CH2 1.00V   M 500us   TRIG: AUTO', 26, 298)
  } else if (kind === 'schedule') {
    // 统一冷灰+深青蓝单色系排期屏（告别杂乱红黄绿）
    ctx.fillStyle = '#f4f7fa'
    ctx.fillRect(10, 10, 492, 300)
    ctx.fillStyle = '#0e5a6e'
    ctx.fillRect(10, 10, 492, 52)
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif'
    ctx.fillText('实验室预约排期表', 28, 44)

    ctx.strokeStyle = '#dce4ec'
    ctx.lineWidth = 2
    for (let y = 104; y < 300; y += 50) {
      ctx.beginPath()
      ctx.moveTo(22, y)
      ctx.lineTo(490, y)
      ctx.stroke()
    }

    const blocks = [
      [34, 72, 168, 24, '#0e5a6e'],
      [218, 72, 146, 24, '#2c7a8c'],
      [34, 120, 244, 24, '#1b6b80'],
      [296, 120, 172, 24, '#64748b'],
      [34, 170, 134, 24, '#475569'],
      [186, 170, 212, 24, '#0e5a6e'],
      [34, 220, 260, 24, '#2c7a8c'],
      [310, 220, 148, 24, '#94a3b8'],
    ]
    for (const [x, y, w, h, color] of blocks) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 6)
      ctx.fill()
    }
  } else {
    ctx.fillStyle = '#0e2230'
    ctx.fillRect(10, 10, 492, 300)
    ctx.fillStyle = '#2dd4bf'
    ctx.beginPath()
    ctx.roundRect(28, 30, 122, 28, 14)
    ctx.fill()
    ctx.fillStyle = '#082f49'
    ctx.font = 'bold 16px sans-serif'
    ctx.fillText('OPEN · 开放', 40, 50)

    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)'
      ctx.beginPath()
      ctx.roundRect(28 + i * 156, 82, 142, 86, 10)
      ctx.fill()
      ctx.fillStyle = '#5eead4'
      ctx.fillRect(42 + i * 156, 104, 64, 18)
      ctx.fillStyle = 'rgba(203, 213, 225, 0.5)'
      ctx.fillRect(42 + i * 156, 134, 96, 10)
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
    ctx.fillRect(28, 198, 456, 16)
    ctx.fillStyle = '#14b8a6'
    ctx.fillRect(28, 198, 312, 16)
    ctx.fillStyle = 'rgba(203, 213, 225, 0.45)'
    ctx.fillRect(28, 236, 360, 12)
    ctx.fillRect(28, 262, 240, 12)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return track(tex)
}
