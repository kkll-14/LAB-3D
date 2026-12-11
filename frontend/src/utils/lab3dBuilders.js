import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  createContactShadowTexture,
  createFloorTextures,
  createLightShaftTexture,
  createRackMeshTexture,
  createScreenTexture,
  createWoodTexture,
} from './lab3dTextures'

export function createDetailedMaterials(track) {
  const floorTex = createFloorTextures(track)
  const woodTex = createWoodTexture(track)
  const rackTex = createRackMeshTexture(track)
  const shadowTex = createContactShadowTexture(track)
  const shaftTex = createLightShaftTexture(track)

  const mats = {
    plinthMat: track(
      new THREE.MeshStandardMaterial({
        color: '#1b2634',
        roughness: 0.62,
        metalness: 0.18,
      }),
    ),
    floorMat: track(
      new THREE.MeshStandardMaterial({
        map: floorTex.map,
        roughnessMap: floorTex.roughnessMap,
        roughness: 0.62,
        metalness: 0.06,
      }),
    ),
    wallMat: track(
      new THREE.MeshStandardMaterial({
        color: '#e8e7e2',
        roughness: 0.86,
        metalness: 0.02,
      }),
    ),
    wallCapMat: track(
      new THREE.MeshStandardMaterial({
        color: '#cfd7e0',
        roughness: 0.6,
        metalness: 0.1,
      }),
    ),
    baseboardMat: track(
      new THREE.MeshStandardMaterial({
        color: '#8898aa',
        roughness: 0.42,
        metalness: 0.4,
      }),
    ),
    whiteLacquerMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#f8f9fb',
        roughness: 0.28,
        metalness: 0.03,
        clearcoat: 0.4,
        clearcoatRoughness: 0.24,
      }),
    ),
    ceramicTopMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#f3f5f8',
        roughness: 0.2,
        metalness: 0.02,
        clearcoat: 0.5,
        clearcoatRoughness: 0.18,
      }),
    ),
    slateLightMat: track(
      new THREE.MeshStandardMaterial({
        color: '#d8e0e9',
        roughness: 0.5,
        metalness: 0.1,
      }),
    ),
    slateDarkMat: track(
      new THREE.MeshStandardMaterial({
        color: '#253344',
        roughness: 0.42,
        metalness: 0.25,
      }),
    ),
    graphiteMat: track(
      new THREE.MeshStandardMaterial({
        color: '#16202d',
        roughness: 0.36,
        metalness: 0.38,
      }),
    ),
    oakMat: track(
      new THREE.MeshStandardMaterial({
        map: woodTex,
        roughness: 0.58,
        metalness: 0.04,
      }),
    ),
    brushedMetalMat: track(
      new THREE.MeshStandardMaterial({
        color: '#c4cfdc',
        roughness: 0.24,
        metalness: 0.84,
      }),
    ),
    chromeMat: track(
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        roughness: 0.12,
        metalness: 0.94,
      }),
    ),
    glassPartitionMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#d4edf5',
        transparent: true,
        opacity: 0.32,
        roughness: 0.07,
        metalness: 0.05,
        transmission: 0.38,
        ior: 1.48,
        clearcoat: 0.7,
      }),
    ),
    glassWareMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#def5fa',
        transparent: true,
        opacity: 0.48,
        roughness: 0.06,
        metalness: 0.02,
        clearcoat: 0.9,
      }),
    ),
    rackFrontMat: track(
      new THREE.MeshStandardMaterial({
        map: rackTex,
        roughness: 0.42,
        metalness: 0.46,
      }),
    ),
    // 统一高质感青蓝发光体（精准触发 Bloom 柔和光晕）
    accentEmissiveMat: track(
      new THREE.MeshStandardMaterial({
        color: '#22b8cf',
        emissive: '#0e7490',
        emissiveIntensity: 1.85,
        roughness: 0.2,
      }),
    ),
    coveLightMat: track(
      new THREE.MeshStandardMaterial({
        color: '#fff9ed',
        emissive: '#fde68a',
        emissiveIntensity: 1.7,
        roughness: 0.2,
      }),
    ),
    warmBulbMat: track(
      new THREE.MeshStandardMaterial({
        color: '#fff7e0',
        emissive: '#fcd34d',
        emissiveIntensity: 2.4,
      }),
    ),
    aiOuterGlassMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#7dd3fc',
        emissive: '#0e5a6e',
        emissiveIntensity: 0.42,
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.45,
        transparent: true,
        opacity: 0.78,
        clearcoat: 1.0,
        ior: 1.52,
      }),
    ),
    aiInnerCoreMat: track(
      new THREE.MeshStandardMaterial({
        color: '#99f6e4',
        emissive: '#14b8a6',
        emissiveIntensity: 2.6,
        roughness: 0.15,
      }),
    ),
    // 统一克制青绿指示条（替代刺眼亮绿）
    statusTealMat: track(
      new THREE.MeshStandardMaterial({
        color: '#2dd4bf',
        emissive: '#0f766e',
        emissiveIntensity: 1.15,
        roughness: 0.25,
      }),
    ),
    liquidCyanMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#0e7490',
        emissive: '#0e5a6e',
        emissiveIntensity: 0.25,
        roughness: 0.15,
        transparent: true,
        opacity: 0.85,
      }),
    ),
    liquidSageMat: track(
      new THREE.MeshPhysicalMaterial({
        color: '#3b828e',
        emissive: '#1e5a68',
        emissiveIntensity: 0.2,
        roughness: 0.15,
        transparent: true,
        opacity: 0.85,
      }),
    ),
    folderTealMat: track(new THREE.MeshStandardMaterial({ color: '#0e5a6e', roughness: 0.6 })),
    folderSandMat: track(new THREE.MeshStandardMaterial({ color: '#cfc4b2', roughness: 0.65 })),
    soilMat: track(new THREE.MeshStandardMaterial({ color: '#544033', roughness: 0.95 })),
    // 低饱和建筑高级灰绿植物，与整体冷青灰建筑色调协调
    leafDarkMat: track(new THREE.MeshStandardMaterial({ color: '#355c50', roughness: 0.65 })),
    leafMidMat: track(new THREE.MeshStandardMaterial({ color: '#467365', roughness: 0.62 })),
    leafLightMat: track(new THREE.MeshStandardMaterial({ color: '#5f8f7e', roughness: 0.58 })),
    contactShadowMat: track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
    lightShaftMat: track(
      new THREE.MeshBasicMaterial({
        map: shaftTex,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    ),
  }

  const screenMats = {
    ai: track(new THREE.MeshBasicMaterial({ map: createScreenTexture('ai', track) })),
    oscilloscope: track(
      new THREE.MeshBasicMaterial({ map: createScreenTexture('oscilloscope', track) }),
    ),
    schedule: track(new THREE.MeshBasicMaterial({ map: createScreenTexture('schedule', track) })),
    status: track(new THREE.MeshBasicMaterial({ map: createScreenTexture('status', track) })),
  }

  return { mats, screenMats }
}

function addRoundedBox(
  track,
  parent,
  w,
  h,
  d,
  radius,
  mat,
  x,
  y,
  z,
  castShadow = true,
  receiveShadow = true,
) {
  const safeR = Math.min(radius, w * 0.45, h * 0.45, d * 0.45)
  const geo = track(new RoundedBoxGeometry(w, h, d, 3, safeR))
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = castShadow
  mesh.receiveShadow = receiveShadow
  parent.add(mesh)
  return mesh
}

function addCylinder(track, parent, rt, rb, h, segs, mat, x, y, z, castShadow = true) {
  const geo = track(new THREE.CylinderGeometry(rt, rb, h, segs))
  const mesh = new THREE.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function addContactShadow(track, parent, w, d, mat, x, z, y = 0.008) {
  const geo = track(new THREE.PlaneGeometry(w, d))
  const mesh = new THREE.Mesh(geo, mat)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}

function addTube(track, parent, points, radius, mat, tubularSegments = 20) {
  const curve = new THREE.CatmullRomCurve3(points)
  const geo = track(new THREE.TubeGeometry(curve, tubularSegments, radius, 10, false))
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function addArchitecturalPlant(track, parent, x, z, mats, scale = 1) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.scale.setScalar(scale)
  addContactShadow(track, g, 1.15, 1.15, mats.contactShadowMat, 0, 0)

  const potPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.0),
    new THREE.Vector2(0.32, 0.24),
    new THREE.Vector2(0.34, 0.44),
    new THREE.Vector2(0.31, 0.48),
    new THREE.Vector2(0.28, 0.44),
  ]
  const pot = new THREE.Mesh(track(new THREE.LatheGeometry(potPts, 24)), mats.whiteLacquerMat)
  pot.castShadow = true
  pot.receiveShadow = true
  g.add(pot)

  addCylinder(track, g, 0.28, 0.28, 0.05, 20, mats.soilMat, 0, 0.42, 0, false)

  const branches = [
    { angle: 0.2, tilt: 0.28, len: 0.55, leafMat: mats.leafDarkMat, size: 0.24 },
    { angle: 1.4, tilt: 0.36, len: 0.48, leafMat: mats.leafMidMat, size: 0.21 },
    { angle: 2.6, tilt: 0.22, len: 0.64, leafMat: mats.leafLightMat, size: 0.23 },
    { angle: 3.9, tilt: 0.34, len: 0.5, leafMat: mats.leafMidMat, size: 0.2 },
    { angle: 5.1, tilt: 0.26, len: 0.58, leafMat: mats.leafDarkMat, size: 0.22 },
  ]
  const leafGeo = track(new THREE.SphereGeometry(1, 10, 8))
  for (const b of branches) {
    const tipX = Math.cos(b.angle) * Math.sin(b.tilt) * b.len
    const tipZ = Math.sin(b.angle) * Math.sin(b.tilt) * b.len
    const tipY = 0.42 + Math.cos(b.tilt) * b.len
    addTube(
      track,
      g,
      [
        new THREE.Vector3(0, 0.42, 0),
        new THREE.Vector3(tipX * 0.5, 0.42 + (tipY - 0.42) * 0.6, tipZ * 0.5),
        new THREE.Vector3(tipX, tipY, tipZ),
      ],
      0.018,
      mats.leafDarkMat,
      8,
    )
    const leaf = new THREE.Mesh(leafGeo, b.leafMat)
    leaf.position.set(tipX, tipY + 0.04, tipZ)
    leaf.scale.set(b.size, b.size * 0.45, b.size * 0.72)
    leaf.rotation.set(0.25, -b.angle, 0.2)
    leaf.castShadow = true
    g.add(leaf)
  }
  parent.add(g)
}

function addMonitorRig(track, parent, x, y, z, rotY, w, h, screenMat, mats, withPeripherals = true) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = rotY

  addRoundedBox(track, g, w * 0.42, 0.024, 0.18, 0.008, mats.brushedMetalMat, 0, 0.012, 0)
  addRoundedBox(track, g, 0.05, 0.22, 0.032, 0.008, mats.brushedMetalMat, 0, 0.13, -0.04)
  addRoundedBox(track, g, w, h, 0.036, 0.014, mats.graphiteMat, 0, 0.22 + h * 0.5, -0.01)

  const scr = new THREE.Mesh(track(new THREE.PlaneGeometry(w - 0.045, h - 0.045)), screenMat)
  scr.position.set(0, 0.22 + h * 0.5, 0.01)
  g.add(scr)

  if (withPeripherals) {
    addRoundedBox(track, g, 0.36, 0.018, 0.13, 0.006, mats.slateDarkMat, -0.04, 0.01, 0.22)
    addRoundedBox(track, g, 0.32, 0.006, 0.095, 0.002, mats.slateLightMat, -0.04, 0.02, 0.22, false)
    addRoundedBox(track, g, 0.14, 0.005, 0.15, 0.002, mats.slateDarkMat, 0.24, 0.004, 0.22, false)
    addRoundedBox(track, g, 0.048, 0.02, 0.078, 0.012, mats.whiteLacquerMat, 0.24, 0.016, 0.22)
  }

  parent.add(g)
}

function addErgonomicChair(track, parent, x, z, rotY, mats, withArmrests = true) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  g.rotation.y = rotY
  addContactShadow(track, g, 0.92, 0.92, mats.contactShadowMat, 0, 0)

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const legX = Math.cos(a) * 0.26
    const legZ = Math.sin(a) * 0.26
    addTube(
      track,
      g,
      [new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(legX, 0.055, legZ)],
      0.018,
      mats.brushedMetalMat,
      6,
    )
    addCylinder(track, g, 0.026, 0.026, 0.04, 10, mats.graphiteMat, legX, 0.026, legZ)
  }

  addCylinder(track, g, 0.032, 0.036, 0.38, 14, mats.chromeMat, 0, 0.26, 0)
  addRoundedBox(track, g, 0.48, 0.075, 0.46, 0.028, mats.slateDarkMat, 0, 0.47, 0)
  addRoundedBox(track, g, 0.07, 0.34, 0.035, 0.01, mats.brushedMetalMat, 0, 0.62, 0.23)
  addRoundedBox(track, g, 0.44, 0.42, 0.055, 0.022, mats.slateDarkMat, 0, 0.78, 0.21)
  addRoundedBox(track, g, 0.36, 0.32, 0.02, 0.01, mats.slateLightMat, 0, 0.78, 0.18, false)

  if (withArmrests) {
    for (const side of [-1, 1]) {
      addTube(
        track,
        g,
        [
          new THREE.Vector3(side * 0.23, 0.46, 0.04),
          new THREE.Vector3(side * 0.27, 0.52, 0.04),
          new THREE.Vector3(side * 0.27, 0.64, 0.02),
          new THREE.Vector3(side * 0.27, 0.65, -0.14),
        ],
        0.02,
        mats.graphiteMat,
        12,
      )
    }
  }

  parent.add(g)
}

function addErlenmeyerFlask(track, parent, x, y, z, glassMat, liquidMat, scale = 1) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.scale.setScalar(scale)

  const flaskPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.115, 0.03),
    new THREE.Vector2(0.042, 0.19),
    new THREE.Vector2(0.042, 0.28),
    new THREE.Vector2(0.052, 0.295),
  ]
  const flask = new THREE.Mesh(track(new THREE.LatheGeometry(flaskPts, 20)), glassMat)
  flask.castShadow = true
  g.add(flask)

  const liqPts = [
    new THREE.Vector2(0.0, 0.01),
    new THREE.Vector2(0.095, 0.01),
    new THREE.Vector2(0.098, 0.035),
    new THREE.Vector2(0.068, 0.11),
    new THREE.Vector2(0.0, 0.11),
  ]
  const liquid = new THREE.Mesh(track(new THREE.LatheGeometry(liqPts, 18)), liquidMat)
  g.add(liquid)
  parent.add(g)
}

function addTestTubeRack(track, parent, x, y, z, mats) {
  const g = new THREE.Group()
  g.position.set(x, y, z)

  addRoundedBox(track, g, 0.34, 0.018, 0.1, 0.005, mats.oakMat, 0, 0.01, 0)
  addRoundedBox(track, g, 0.34, 0.016, 0.1, 0.005, mats.oakMat, 0, 0.12, 0)
  addRoundedBox(track, g, 0.018, 0.13, 0.08, 0.004, mats.oakMat, -0.155, 0.065, 0)
  addRoundedBox(track, g, 0.018, 0.13, 0.08, 0.004, mats.oakMat, 0.155, 0.065, 0)

  const liquidMats = [
    mats.liquidCyanMat,
    mats.liquidSageMat,
    mats.liquidCyanMat,
    mats.liquidSageMat,
    mats.liquidCyanMat,
  ]
  for (let i = 0; i < 5; i++) {
    const tx = -0.11 + i * 0.055
    addCylinder(track, g, 0.014, 0.014, 0.2, 12, mats.glassWareMat, tx, 0.11, 0)
    addCylinder(track, g, 0.011, 0.011, 0.09 + (i % 3) * 0.02, 10, liquidMats[i], tx, 0.065, 0, false)
  }

  parent.add(g)
}

function addArticulatedLamp(track, parent, x, y, z, rotY, mats) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = rotY

  addCylinder(track, g, 0.09, 0.1, 0.028, 20, mats.slateDarkMat, 0, 0.014, 0)
  addTube(
    track,
    g,
    [
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(-0.04, 0.24, 0),
      new THREE.Vector3(0.05, 0.42, 0),
      new THREE.Vector3(0.18, 0.4, 0),
    ],
    0.014,
    mats.brushedMetalMat,
    16,
  )
  const shadePts = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.08, -0.05),
    new THREE.Vector2(0.1, -0.09),
  ]
  const shade = new THREE.Mesh(track(new THREE.LatheGeometry(shadePts, 18)), mats.slateDarkMat)
  shade.position.set(0.2, 0.41, 0)
  shade.rotation.z = -0.35
  shade.castShadow = true
  g.add(shade)

  const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 12, 10)), mats.warmBulbMat)
  bulb.position.set(0.19, 0.35, 0)
  g.add(bulb)
  parent.add(g)
}

function addMicroscope(track, parent, x, y, z, mats) {
  const g = new THREE.Group()
  g.position.set(x, y, z)

  addRoundedBox(track, g, 0.38, 0.065, 0.46, 0.02, mats.whiteLacquerMat, 0, 0.032, 0.04)
  addCylinder(track, g, 0.075, 0.085, 0.024, 18, mats.accentEmissiveMat, 0, 0.072, 0.1, false)

  addTube(
    track,
    g,
    [
      new THREE.Vector3(0, 0.06, -0.11),
      new THREE.Vector3(0, 0.24, -0.17),
      new THREE.Vector3(0, 0.44, -0.13),
      new THREE.Vector3(0, 0.52, 0.02),
    ],
    0.038,
    mats.whiteLacquerMat,
    18,
  )

  for (const side of [-1, 1]) {
    const knob = addCylinder(track, g, 0.045, 0.045, 0.028, 16, mats.graphiteMat, side * 0.06, 0.22, -0.14)
    knob.rotation.z = Math.PI / 2
  }

  addRoundedBox(track, g, 0.26, 0.024, 0.24, 0.008, mats.graphiteMat, 0, 0.24, 0.08)
  addRoundedBox(track, g, 0.14, 0.008, 0.055, 0.002, mats.glassWareMat, 0, 0.258, 0.08, false)

  addCylinder(track, g, 0.072, 0.062, 0.035, 18, mats.slateDarkMat, 0, 0.42, 0.07)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2
    addCylinder(
      track,
      g,
      0.016,
      0.012,
      0.085,
      12,
      mats.chromeMat,
      Math.cos(a) * 0.034,
      0.36,
      0.07 + Math.sin(a) * 0.034,
    )
  }

  addRoundedBox(track, g, 0.13, 0.1, 0.14, 0.024, mats.whiteLacquerMat, 0, 0.53, 0.04)
  for (const ex of [-0.036, 0.036]) {
    const tube = addCylinder(track, g, 0.022, 0.026, 0.19, 14, mats.graphiteMat, ex, 0.62, 0.14)
    tube.rotation.x = 0.68
  }

  parent.add(g)
}

function addOscilloscope(track, parent, x, y, z, screenMat, mats) {
  const g = new THREE.Group()
  g.position.set(x, y, z)

  addRoundedBox(track, g, 0.84, 0.48, 0.42, 0.028, mats.slateDarkMat, 0, 0.24, 0)
  addTube(
    track,
    g,
    [
      new THREE.Vector3(-0.24, 0.48, 0),
      new THREE.Vector3(-0.24, 0.54, 0),
      new THREE.Vector3(0.24, 0.54, 0),
      new THREE.Vector3(0.24, 0.48, 0),
    ],
    0.014,
    mats.brushedMetalMat,
    12,
  )
  const scr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.5, 0.34)), screenMat)
  scr.position.set(-0.11, 0.25, 0.214)
  g.add(scr)

  const knobPositions = [
    [0.24, 0.36],
    [0.34, 0.36],
    [0.24, 0.25],
    [0.34, 0.25],
  ]
  for (const [kx, ky] of knobPositions) {
    const knob = addCylinder(track, g, 0.026, 0.028, 0.032, 14, mats.brushedMetalMat, kx, ky, 0.22)
    knob.rotation.x = Math.PI / 2
  }
  for (const bx of [0.23, 0.33]) {
    const bnc = addCylinder(track, g, 0.018, 0.018, 0.04, 12, mats.chromeMat, bx, 0.11, 0.22)
    bnc.rotation.x = Math.PI / 2
  }

  addTube(
    track,
    g,
    [
      new THREE.Vector3(0.23, 0.11, 0.24),
      new THREE.Vector3(0.24, 0.05, 0.36),
      new THREE.Vector3(0.05, 0.018, 0.44),
      new THREE.Vector3(-0.22, 0.018, 0.38),
    ],
    0.011,
    mats.graphiteMat,
    16,
  )

  parent.add(g)
}

function addCoffeeMug(track, parent, x, y, z, mats) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  const mugPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.045, 0),
    new THREE.Vector2(0.048, 0.095),
    new THREE.Vector2(0.042, 0.095),
    new THREE.Vector2(0.038, 0.015),
  ]
  const body = new THREE.Mesh(track(new THREE.LatheGeometry(mugPts, 16)), mats.whiteLacquerMat)
  body.castShadow = true
  g.add(body)
  const handle = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.028, 0.007, 8, 14, Math.PI)),
    mats.whiteLacquerMat,
  )
  handle.position.set(0.046, 0.05, 0)
  handle.rotation.z = -Math.PI / 2
  g.add(handle)
  parent.add(g)
}

/**
 * 构建高精度建筑外壳 + 底部悬浮柔影 + 窗外斜射阳光体积光束
 */
export function buildArchitecturalRoom(track, root, mats) {
  // 整个建筑模型的底部柔和投影（增强空间悬浮与立体感）
  addContactShadow(track, root, 21.5, 16.2, mats.contactShadowMat, 0.25, 0.35, -0.51)

  // 建筑底座双层阶梯
  addRoundedBox(track, root, 17.45, 0.46, 12.85, 0.08, mats.plinthMat, 0, -0.27, 0, false, true)
  addRoundedBox(track, root, 17.08, 0.07, 12.48, 0.02, mats.brushedMetalMat, 0, -0.04, 0, false, true)
  addRoundedBox(track, root, 16.82, 0.06, 12.22, 0.01, mats.floorMat, 0, -0.02, 0, false, true)

  // 后墙主体 + 踢脚线 + 顶部暖白嵌入式灯槽
  addRoundedBox(track, root, 16.86, 0.64, 0.3, 0.03, mats.wallMat, 0, 0.32, -6.02)
  addRoundedBox(track, root, 16.86, 0.28, 0.32, 0.03, mats.wallMat, 0, 2.52, -6.02)
  addRoundedBox(track, root, 16.9, 0.07, 0.35, 0.02, mats.wallCapMat, 0, 2.68, -6.02)
  addRoundedBox(track, root, 1.85, 2.64, 0.32, 0.03, mats.wallMat, -7.5, 1.32, -6.02)
  addRoundedBox(track, root, 1.85, 2.64, 0.32, 0.03, mats.wallMat, 7.5, 1.32, -6.02)

  addRoundedBox(track, root, 16.6, 0.12, 0.04, 0.01, mats.baseboardMat, 0, 0.06, -5.86, false)
  addRoundedBox(track, root, 14.4, 0.045, 0.04, 0.01, mats.coveLightMat, 0, 2.38, -5.85, false, false)

  // 中央橡木格栅背景墙
  addRoundedBox(track, root, 3.85, 2.6, 0.28, 0.03, mats.wallMat, 0, 1.3, -6.02)
  for (let i = -8; i <= 8; i++) {
    addRoundedBox(track, root, 0.11, 2.22, 0.09, 0.015, mats.oakMat, i * 0.21, 1.3, -5.85, true, true)
  }

  // 后墙全景双层玻璃窗 + 窗外斜射阳光光束（Volumetric Light Shafts）
  const sunbeamMeshes = []
  const shaftGeo = track(new THREE.PlaneGeometry(4.3, 5.2))
  for (const side of [-1, 1]) {
    const cx = side * 4.25
    addRoundedBox(track, root, 4.72, 1.72, 0.06, 0.01, mats.glassPartitionMat, cx, 1.5, -6.02, false, false)
    addRoundedBox(track, root, 4.8, 0.06, 0.38, 0.015, mats.brushedMetalMat, cx, 0.65, -5.98)
    for (const dx of [-2.34, -0.78, 0.78, 2.34]) {
      addRoundedBox(track, root, 0.065, 1.76, 0.11, 0.01, mats.brushedMetalMat, cx + dx, 1.5, -6.02, false)
    }
    addRoundedBox(track, root, 4.72, 0.045, 0.08, 0.01, mats.brushedMetalMat, cx, 1.25, -6.02, false)

    // 斜射入室内的柔光束
    const shaft = new THREE.Mesh(shaftGeo, mats.lightShaftMat)
    shaft.position.set(cx - 0.55, 1.15, -3.9)
    shaft.rotation.set(-0.92, 0.18, 0.22)
    root.add(shaft)
    sunbeamMeshes.push(shaft)
  }

  // 左右剖面墙 + 踢脚线
  for (const side of [-1, 1]) {
    const wx = side * 8.32
    addRoundedBox(track, root, 0.3, 2.64, 7.05, 0.03, mats.wallMat, wx, 1.32, -2.62)
    addRoundedBox(track, root, 0.34, 0.07, 7.1, 0.02, mats.wallCapMat, wx, 2.68, -2.62)
    addRoundedBox(track, root, 0.3, 0.44, 5.25, 0.03, mats.wallMat, wx, 0.22, 3.48)
    addRoundedBox(track, root, 0.33, 0.06, 5.28, 0.02, mats.wallCapMat, wx, 0.46, 3.48)
    addRoundedBox(track, root, 0.04, 0.12, 11.9, 0.01, mats.baseboardMat, wx - side * 0.16, 0.06, 0, false)
  }

  // 前边界与入口金属门槛
  addRoundedBox(track, root, 6.2, 0.15, 0.24, 0.025, mats.wallCapMat, -5.22, 0.075, 6.02, false, true)
  addRoundedBox(track, root, 6.2, 0.15, 0.24, 0.025, mats.wallCapMat, 5.22, 0.075, 6.02, false, true)
  addRoundedBox(track, root, 4.15, 0.03, 0.32, 0.008, mats.brushedMetalMat, 0, 0.015, 6.02, false, true)

  // 低饱和灰绿建筑盆栽
  addArchitecturalPlant(track, root, -7.42, -5.12, mats, 1.05)
  addArchitecturalPlant(track, root, 7.42, -5.12, mats, 1.05)
  addArchitecturalPlant(track, root, 7.42, 5.12, mats, 0.96)

  return { sunbeamMeshes }
}

/**
 * 构建各站点高精度模型，并返回动画引用与实际发光点光源列表
 */
export function buildDetailedStationProp(track, group, station, mats, screenMats) {
  const id = station.id
  const refs = { practicalLights: [] }

  if (id === 'ai-chat') {
    addContactShadow(track, group, 4.3, 4.3, mats.contactShadowMat, 0, 0)
    addCylinder(track, group, 1.76, 1.88, 0.14, 48, mats.whiteLacquerMat, 0, 0.07, 0)
    addCylinder(track, group, 1.48, 1.56, 0.11, 48, mats.slateLightMat, 0, 0.19, 0)

    const stepRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.48, 0.022, 10, 56)),
      mats.accentEmissiveMat,
    )
    stepRing.rotation.x = Math.PI / 2
    stepRing.position.y = 0.245
    group.add(stepRing)

    const pedPts = [
      new THREE.Vector2(0.0, 0.24),
      new THREE.Vector2(0.58, 0.24),
      new THREE.Vector2(0.52, 0.36),
      new THREE.Vector2(0.42, 0.72),
      new THREE.Vector2(0.48, 0.94),
      new THREE.Vector2(0.44, 0.98),
      new THREE.Vector2(0.0, 0.98),
    ]
    const pedestal = new THREE.Mesh(track(new THREE.LatheGeometry(pedPts, 32)), mats.slateDarkMat)
    pedestal.castShadow = true
    pedestal.receiveShadow = true
    group.add(pedestal)

    addCylinder(track, group, 0.45, 0.45, 0.035, 32, mats.accentEmissiveMat, 0, 0.995, 0, false)
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      addCylinder(
        track,
        group,
        0.018,
        0.018,
        0.48,
        8,
        mats.brushedMetalMat,
        Math.cos(a) * 0.4,
        1.22,
        Math.sin(a) * 0.4,
      )
    }

    const innerCore = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.24, 0)),
      mats.aiInnerCoreMat,
    )
    innerCore.position.set(0, 1.66, 0)
    group.add(innerCore)

    const outerCore = new THREE.Mesh(
      track(new THREE.IcosahedronGeometry(0.42, 0)),
      mats.aiOuterGlassMat,
    )
    outerCore.position.set(0, 1.66, 0)
    outerCore.castShadow = true
    group.add(outerCore)

    const outerRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.72, 0.026, 12, 56)),
      mats.accentEmissiveMat,
    )
    outerRing.position.set(0, 1.66, 0)
    outerRing.rotation.x = Math.PI * 0.36
    group.add(outerRing)

    const innerRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.56, 0.018, 10, 48)),
      mats.chromeMat,
    )
    innerRing.position.set(0, 1.66, 0)
    innerRing.rotation.x = -Math.PI * 0.32
    innerRing.rotation.y = Math.PI * 0.25
    group.add(innerRing)

    addRoundedBox(track, group, 1.76, 0.075, 0.62, 0.024, mats.oakMat, 0, 0.88, 1.04)
    addRoundedBox(track, group, 1.48, 0.62, 0.38, 0.03, mats.whiteLacquerMat, 0, 0.54, 1.02)
    addMonitorRig(track, group, -0.4, 0.92, 0.94, 0.22, 0.66, 0.39, screenMats.ai, mats, false)
    addMonitorRig(track, group, 0.4, 0.92, 0.94, -0.22, 0.66, 0.39, screenMats.ai, mats, false)
    addRoundedBox(track, group, 0.44, 0.018, 0.14, 0.006, mats.slateDarkMat, -0.1, 0.926, 1.18)
    addRoundedBox(track, group, 0.16, 0.014, 0.13, 0.005, mats.accentEmissiveMat, 0.28, 0.924, 1.18, false)

    refs.aiInnerCore = innerCore
    refs.aiOuterCore = outerCore
    refs.aiOuterRing = outerRing
    refs.aiInnerRing = innerRing
    return refs
  }

  if (id === 'lab' || (id === 'lab-list' && station.position[2] < -1)) {
    addContactShadow(track, group, 3.1, 1.7, mats.contactShadowMat, -0.1, 0)

    addRoundedBox(track, group, 3.16, 1.68, 0.05, 0.01, mats.glassPartitionMat, 0, 0.86, -1.24, false, false)
    addRoundedBox(track, group, 3.22, 0.07, 0.09, 0.015, mats.brushedMetalMat, 0, 1.72, -1.24)
    addRoundedBox(track, group, 0.05, 1.68, 2.24, 0.01, mats.glassPartitionMat, 1.56, 0.86, -0.14, false, false)
    addRoundedBox(track, group, 0.09, 0.07, 2.28, 0.015, mats.brushedMetalMat, 1.56, 1.72, -0.14)
    for (const [px, pz] of [
      [-1.56, -1.24],
      [0, -1.24],
      [1.56, -1.24],
      [1.56, 0.96],
    ]) {
      addRoundedBox(track, group, 0.075, 1.74, 0.075, 0.012, mats.brushedMetalMat, px, 0.87, pz)
    }

    addRoundedBox(track, group, 2.48, 0.085, 1.12, 0.025, mats.ceramicTopMat, -0.08, 0.84, 0)
    addRoundedBox(track, group, 2.34, 0.03, 0.035, 0.008, mats.statusTealMat, -0.08, 0.895, 0.54, false, false)
    for (const cx of [-0.95, 0.78]) {
      addRoundedBox(track, group, 0.56, 0.78, 0.94, 0.02, mats.slateLightMat, cx, 0.4, 0)
      for (const dy of [0.22, 0.48, 0.68]) {
        addRoundedBox(track, group, 0.48, 0.16, 0.02, 0.006, mats.whiteLacquerMat, cx, dy, 0.47)
        addRoundedBox(track, group, 0.14, 0.018, 0.024, 0.006, mats.brushedMetalMat, cx, dy + 0.02, 0.49)
      }
    }

    addMonitorRig(track, group, -0.62, 0.88, -0.14, 0.08, 0.74, 0.44, screenMats.status, mats, true)
    addTestTubeRack(track, group, 0.25, 0.88, -0.18, mats)
    addErlenmeyerFlask(track, group, 0.66, 0.88, -0.02, mats.glassWareMat, mats.liquidCyanMat, 1.0)
    addErlenmeyerFlask(track, group, 0.84, 0.88, -0.24, mats.glassWareMat, mats.liquidSageMat, 0.82)
    addArticulatedLamp(track, group, 0.94, 0.88, -0.38, -2.2, mats)

    // 真实暖光台灯光源，照亮桌面烧瓶与试剂架
    const deskLampLight = new THREE.PointLight('#ffdca8', 1.1, 4.6, 1.8)
    deskLampLight.position.set(0.75, 1.32, -0.22)
    group.add(deskLampLight)
    refs.practicalLights.push(deskLampLight)

    addErgonomicChair(track, group, -0.58, 0.92, 0.12, mats, false)
    addErgonomicChair(track, group, 0.48, 0.92, -0.18, mats, false)
    return refs
  }

  if (id === 'equ' || id === 'student-equ') {
    addContactShadow(track, group, 2.8, 1.55, mats.contactShadowMat, -0.32, 0.15)
    addContactShadow(track, group, 1.35, 1.35, mats.contactShadowMat, 1.38, -0.04)

    addRoundedBox(track, group, 2.48, 0.09, 1.14, 0.025, mats.ceramicTopMat, -0.32, 0.85, 0.15)
    addRoundedBox(track, group, 2.34, 0.78, 0.96, 0.025, mats.slateLightMat, -0.32, 0.41, 0.15)
    for (let i = 0; i < 3; i++) {
      const dx = -1.04 + i * 0.72
      addRoundedBox(track, group, 0.62, 0.3, 0.025, 0.008, mats.whiteLacquerMat, dx, 0.58, 0.64)
      addRoundedBox(track, group, 0.18, 0.02, 0.025, 0.006, mats.brushedMetalMat, dx, 0.64, 0.66)
      addRoundedBox(track, group, 0.62, 0.3, 0.025, 0.008, mats.whiteLacquerMat, dx, 0.24, 0.64)
      addRoundedBox(track, group, 0.18, 0.02, 0.025, 0.006, mats.brushedMetalMat, dx, 0.3, 0.66)
    }

    addMicroscope(track, group, -1.02, 0.895, 0.16, mats)
    addOscilloscope(track, group, 0.14, 0.895, 0.06, screenMats.oscilloscope, mats)
    addErlenmeyerFlask(track, group, -0.52, 0.895, -0.22, mats.glassWareMat, mats.liquidCyanMat, 0.85)

    // 仪器台柔冷光点光源（凸显显微镜与示波器金属光泽）
    const benchLight = new THREE.PointLight('#bae6fd', 0.9, 4.5, 1.8)
    benchLight.position.set(-0.2, 1.65, 0.4)
    group.add(benchLight)
    refs.practicalLights.push(benchLight)

    addRoundedBox(track, group, 0.94, 1.94, 0.96, 0.035, mats.graphiteMat, 1.38, 0.97, -0.04)
    const rackFace = new THREE.Mesh(track(new THREE.PlaneGeometry(0.8, 1.76)), mats.rackFrontMat)
    rackFace.position.set(1.38, 0.97, 0.445)
    group.add(rackFace)
    addRoundedBox(track, group, 0.035, 1.84, 0.03, 0.008, mats.brushedMetalMat, 0.95, 0.97, 0.45)
    addRoundedBox(track, group, 0.035, 1.84, 0.03, 0.008, mats.brushedMetalMat, 1.81, 0.97, 0.45)
    addRoundedBox(track, group, 0.025, 0.36, 0.04, 0.008, mats.chromeMat, 1.74, 1.0, 0.47)

    const rackLedMat = track(
      new THREE.MeshStandardMaterial({
        color: '#5eead4',
        emissive: '#0e7490',
        emissiveIntensity: 1.25,
      }),
    )
    addRoundedBox(track, group, 0.46, 0.03, 0.04, 0.01, rackLedMat, 1.38, 1.94, 0.36, false, false)
    refs.rackLedMat = rackLedMat
    return refs
  }

  if (id === 'lab-list') {
    addContactShadow(track, group, 2.45, 1.65, mats.contactShadowMat, 0, 0)
    addRoundedBox(track, group, 1.96, 0.08, 1.24, 0.03, mats.oakMat, 0, 0.78, 0)
    for (const [lx, lz] of [
      [-0.84, -0.48],
      [0.84, -0.48],
      [-0.84, 0.48],
      [0.84, 0.48],
    ]) {
      addCylinder(track, group, 0.038, 0.026, 0.76, 12, mats.brushedMetalMat, lx, 0.38, lz)
    }
    addRoundedBox(track, group, 1.06, 0.03, 0.68, 0.01, mats.graphiteMat, 0, 0.825, 0)
    const topScr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.98, 0.6)), screenMats.status)
    topScr.rotation.x = -Math.PI / 2
    topScr.position.set(0, 0.843, 0)
    group.add(topScr)
    addRoundedBox(track, group, 0.24, 0.024, 0.32, 0.005, mats.folderTealMat, 0.72, 0.832, 0.14)

    addCylinder(track, group, 0.13, 0.16, 0.08, 20, mats.slateDarkMat, -1.14, 0.04, -0.58)
    addCylinder(track, group, 0.065, 0.075, 1.22, 18, mats.brushedMetalMat, -1.14, 0.66, -0.58)
    addCylinder(track, group, 0.09, 0.09, 0.24, 20, mats.statusTealMat, -1.14, 1.38, -0.58, false)
    addErgonomicChair(track, group, 0, 0.96, 0, mats, false)
    return refs
  }

  if (id === 'audit') {
    addContactShadow(track, group, 2.35, 1.45, mats.contactShadowMat, 0, 0)
    addRoundedBox(track, group, 1.92, 0.075, 1.08, 0.028, mats.whiteLacquerMat, 0, 0.81, 0)
    addRoundedBox(track, group, 1.78, 0.025, 0.96, 0.01, mats.glassPartitionMat, 0, 0.86, 0, false, false)
    addRoundedBox(track, group, 0.56, 0.76, 0.9, 0.024, mats.slateLightMat, 0.58, 0.38, -0.02)
    for (const dy of [0.22, 0.5]) {
      addRoundedBox(track, group, 0.48, 0.22, 0.02, 0.006, mats.whiteLacquerMat, 0.58, dy, 0.44)
      addRoundedBox(track, group, 0.16, 0.018, 0.022, 0.005, mats.brushedMetalMat, 0.58, dy + 0.02, 0.46)
    }
    addRoundedBox(track, group, 0.07, 0.78, 0.86, 0.015, mats.brushedMetalMat, -0.84, 0.39, 0)

    addRoundedBox(track, group, 0.22, 0.024, 0.2, 0.008, mats.brushedMetalMat, -0.22, 0.88, -0.08)
    const pad = addRoundedBox(track, group, 0.72, 0.46, 0.032, 0.014, mats.graphiteMat, -0.22, 1.12, -0.08)
    pad.rotation.x = -0.34
    const padScr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.65, 0.39)), screenMats.schedule)
    padScr.position.set(-0.22, 1.13, -0.056)
    padScr.rotation.x = -0.34
    group.add(padScr)

    const folder1 = addRoundedBox(track, group, 0.26, 0.024, 0.34, 0.005, mats.folderSandMat, -0.7, 0.884, 0.12)
    folder1.rotation.y = 0.14
    const folder2 = addRoundedBox(track, group, 0.26, 0.024, 0.34, 0.005, mats.folderTealMat, -0.68, 0.908, 0.11)
    folder2.rotation.y = -0.08
    addArticulatedLamp(track, group, -0.78, 0.87, -0.34, -0.65, mats)

    const auditDeskLight = new THREE.PointLight('#ffdca8', 1.1, 4.4, 1.8)
    auditDeskLight.position.set(-0.62, 1.32, -0.18)
    group.add(auditDeskLight)
    refs.practicalLights.push(auditDeskLight)

    addCylinder(track, group, 0.13, 0.17, 0.1, 20, mats.brushedMetalMat, 0.62, 0.92, -0.14)
    const auditLampMat = track(
      new THREE.MeshStandardMaterial({
        color: '#22b8cf',
        emissive: '#0e5a6e',
        emissiveIntensity: 1.0,
        roughness: 0.18,
      }),
    )
    const orb = new THREE.Mesh(track(new THREE.SphereGeometry(0.145, 24, 20)), auditLampMat)
    orb.position.set(0.62, 1.1, -0.14)
    group.add(orb)
    refs.auditLampMat = auditLampMat

    addErgonomicChair(track, group, -0.1, 0.92, 0.05, mats, true)
    return refs
  }

  if (id === 'my-reservation') {
    addContactShadow(track, group, 2.1, 1.35, mats.contactShadowMat, 0, 0)
    addRoundedBox(track, group, 1.72, 0.12, 0.84, 0.03, mats.slateLightMat, 0, 0.06, 0)
    addRoundedBox(track, group, 1.48, 1.56, 0.15, 0.04, mats.graphiteMat, 0, 0.9, -0.08)
    addRoundedBox(track, group, 1.52, 1.6, 0.08, 0.03, mats.brushedMetalMat, 0, 0.9, -0.12)
    const kioskScr = new THREE.Mesh(track(new THREE.PlaneGeometry(1.3, 0.98)), screenMats.schedule)
    kioskScr.position.set(0, 1.06, 0.002)
    group.add(kioskScr)

    addRoundedBox(track, group, 1.24, 0.065, 0.4, 0.02, mats.oakMat, 0, 0.56, 0.2)
    addRoundedBox(track, group, 0.26, 0.016, 0.18, 0.006, mats.slateDarkMat, 0.36, 0.6, 0.22)
    addRoundedBox(track, group, 0.18, 0.01, 0.025, 0.004, mats.statusTealMat, 0.36, 0.612, 0.29, false, false)
    return refs
  }

  if (id === 'user') {
    addContactShadow(track, group, 2.3, 1.6, mats.contactShadowMat, 0, 0)
    addRoundedBox(track, group, 1.85, 0.022, 1.3, 0.01, mats.slateLightMat, 0, 0.012, 0, false, true)
    for (const gx of [-0.74, 0.74]) {
      addRoundedBox(track, group, 0.28, 1.0, 1.22, 0.055, mats.brushedMetalMat, gx, 0.51, 0)
      addRoundedBox(track, group, 0.22, 0.025, 0.96, 0.01, mats.graphiteMat, gx, 1.02, 0)
      addRoundedBox(track, group, 0.16, 0.02, 0.2, 0.008, mats.accentEmissiveMat, gx, 1.035, 0.34, false, false)
      addRoundedBox(track, group, 0.06, 0.26, 0.02, 0.006, mats.statusTealMat, gx, 0.72, 0.62, false, false)
    }
    for (const side of [-1, 1]) {
      addCylinder(track, group, 0.032, 0.032, 0.82, 12, mats.chromeMat, side * 0.58, 0.56, 0)
      addRoundedBox(track, group, 0.54, 0.76, 0.038, 0.015, mats.glassPartitionMat, side * 0.31, 0.56, 0, false, false)
    }
    addContactShadow(track, group, 0.9, 0.8, mats.contactShadowMat, -1.5, -0.1)
    addRoundedBox(track, group, 0.64, 0.94, 0.5, 0.03, mats.whiteLacquerMat, -1.5, 0.47, -0.1)
    const term = addRoundedBox(track, group, 0.46, 0.32, 0.03, 0.012, mats.graphiteMat, -1.5, 1.08, -0.1)
    term.rotation.x = -0.38
    const termScr = new THREE.Mesh(track(new THREE.PlaneGeometry(0.4, 0.25)), screenMats.status)
    termScr.position.set(-1.5, 1.09, -0.08)
    termScr.rotation.x = -0.38
    group.add(termScr)
    return refs
  }

  // profile
  addContactShadow(track, group, 2.25, 1.05, mats.contactShadowMat, 0.12, -0.46)
  addContactShadow(track, group, 1.65, 1.05, mats.contactShadowMat, -0.18, 0.56)

  addRoundedBox(track, group, 1.82, 1.46, 0.56, 0.03, mats.slateDarkMat, 0.12, 0.73, -0.46)
  addRoundedBox(track, group, 1.88, 0.075, 0.6, 0.02, mats.oakMat, 0.12, 1.49, -0.46)
  for (let col = -1; col <= 1; col++) {
    const cx = 0.12 + col * 0.57
    for (const cy of [0.42, 1.06]) {
      addRoundedBox(track, group, 0.51, 0.58, 0.03, 0.012, mats.slateLightMat, cx, cy, -0.17)
      addRoundedBox(track, group, 0.024, 0.16, 0.022, 0.006, mats.brushedMetalMat, cx + 0.19, cy, -0.145)
      addRoundedBox(
        track,
        group,
        0.045,
        0.014,
        0.012,
        0.004,
        mats.statusTealMat,
        cx - 0.16,
        cy + 0.21,
        -0.15,
        false,
        false,
      )
    }
  }

  addRoundedBox(track, group, 1.28, 0.07, 0.68, 0.024, mats.ceramicTopMat, -0.18, 0.78, 0.56)
  for (const [lx, lz] of [
    [-0.74, 0.3],
    [0.38, 0.3],
    [-0.74, 0.82],
    [0.38, 0.82],
  ]) {
    addCylinder(track, group, 0.03, 0.024, 0.75, 12, mats.brushedMetalMat, lx, 0.375, lz)
  }
  addMonitorRig(track, group, -0.26, 0.815, 0.44, 0, 0.56, 0.34, screenMats.status, mats, true)
  addCoffeeMug(track, group, 0.26, 0.815, 0.64, mats)
  return refs
}

/**
 * 地面导引电路动态发光脉冲
 */
export function createCircuitPulses(track, parent) {
  const targets = [
    [-5.1, -3.5],
    [4.9, -3.4],
    [-5.5, 0.3],
    [5.5, 0.4],
    [-4.7, 3.4],
    [0.0, 4.1],
    [4.9, 3.6],
  ]

  const beadGeo = track(new THREE.SphereGeometry(0.068, 12, 10))
  const beadMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5eead4',
      emissive: '#14b8a6',
      emissiveIntensity: 1.75,
      roughness: 0.2,
    }),
  )

  const pulses = targets.map(([tx, tz], index) => {
    const midX = tx * 0.54
    const p0 = new THREE.Vector3(0, 0.038, -0.1)
    const p1 = new THREE.Vector3(midX, 0.038, -0.1)
    const p2 = new THREE.Vector3(tx, 0.038, tz)
    const seg1Len = p0.distanceTo(p1)
    const seg2Len = p1.distanceTo(p2)
    const mesh = new THREE.Mesh(beadGeo, beadMat)
    parent.add(mesh)
    return {
      mesh,
      p0,
      p1,
      p2,
      seg1Ratio: seg1Len / (seg1Len + seg2Len || 1),
      phase: (index * 0.14) % 1,
      speed: 0.16 + (index % 3) * 0.02,
    }
  })

  return {
    update(elapsed) {
      for (const item of pulses) {
        const t = (elapsed * item.speed + item.phase) % 1
        if (t < item.seg1Ratio) {
          const k = t / (item.seg1Ratio || 1)
          item.mesh.position.lerpVectors(item.p0, item.p1, k)
        } else {
          const k = (t - item.seg1Ratio) / (1 - item.seg1Ratio || 1)
          item.mesh.position.lerpVectors(item.p1, item.p2, k)
        }
      }
    },
  }
}
