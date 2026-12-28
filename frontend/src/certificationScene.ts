import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  BufferAttribute,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'

type Milestone = {
  code: string
  title: string
  detail: string
  status: string
  color: string
  position: Vector3
}

function makeMilestoneTexture(milestone: Milestone) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 420
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is unavailable for the certification scene.')

  const background = context.createLinearGradient(0, 0, 640, 420)
  background.addColorStop(0, '#24254d')
  background.addColorStop(1, '#0c142c')
  context.fillStyle = background
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = `${milestone.color}99`
  context.lineWidth = 4
  context.strokeRect(12, 12, canvas.width - 24, canvas.height - 24)

  context.fillStyle = milestone.color
  context.font = '600 25px Segoe UI, sans-serif'
  context.fillText(milestone.status.toUpperCase(), 42, 70)
  context.fillStyle = '#f3f3ff'
  context.font = '700 100px Segoe UI, sans-serif'
  context.fillText(milestone.code, 42, 210)
  context.fillStyle = '#c5c6e4'
  context.font = '500 27px Segoe UI, sans-serif'
  context.fillText(milestone.title, 44, 270, 550)
  context.fillStyle = '#9296b8'
  context.font = '400 22px Segoe UI, sans-serif'
  context.fillText(milestone.detail, 44, 325, 550)
  context.fillStyle = '#7e86a8'
  context.font = '500 18px Segoe UI, sans-serif'
  context.fillText('KOWSHIK B H  ·  KUBERNETES JOURNEY', 44, 380)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function mountCertificationScene(canvas: HTMLCanvasElement, host: HTMLElement) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(40, 1, 0.1, 50)
  camera.position.set(0, 0.12, 8.4)

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping

  scene.add(new AmbientLight('#ccd5ff', 2.2))
  const violetLight = new PointLight('#a28dff', 38, 14)
  violetLight.position.set(-3.5, 2, 4)
  scene.add(violetLight)
  const cyanLight = new PointLight('#66e2f3', 34, 14)
  cyanLight.position.set(3.5, -1.3, 3)
  scene.add(cyanLight)

  const milestones: Milestone[] = [
    {
      code: 'CKAD',
      title: 'Application development',
      detail: 'Verified on Credly',
      status: '01 · earned',
      color: '#75e1f2',
      position: new Vector3(-2.2, -0.62, -0.2),
    },
    {
      code: 'CKA',
      title: 'Cluster administration',
      detail: 'Verified on Credly',
      status: '02 · earned',
      color: '#aa9aff',
      position: new Vector3(0, 0.18, 0.34),
    },
    {
      code: 'CKS',
      title: 'Kubernetes security',
      detail: 'Next learning goal',
      status: '03 · next',
      color: '#edb5ff',
      position: new Vector3(2.2, 0.92, -0.05),
    },
  ]

  const journey = new Group()
  scene.add(journey)
  const path = new CatmullRomCurve3(milestones.map(item => item.position.clone()), false, 'centripetal')
  const pathMaterial = new MeshPhysicalMaterial({
    color: '#73dbf2',
    emissive: '#4f73d9',
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.28,
  })
  const pathMesh = new Mesh(new TubeGeometry(path, 100, 0.025, 8, false), pathMaterial)
  journey.add(pathMesh)

  const nodeGroups: Group[] = []
  const nodeMaterials: MeshPhysicalMaterial[] = []
  const textures: CanvasTexture[] = []
  const geometries: BufferGeometry[] = [pathMesh.geometry]

  milestones.forEach((milestone, index) => {
    const node = new Group()
    node.position.copy(milestone.position)
    journey.add(node)
    nodeGroups.push(node)

    const isGoal = index === milestones.length - 1
    const cardGeometry = new BoxGeometry(1.5, 0.98, 0.1)
    const cardMaterial = new MeshPhysicalMaterial({
      color: isGoal ? '#30234e' : '#181c3e',
      metalness: 0.58,
      roughness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.18,
      emissive: new Color(milestone.color),
      emissiveIntensity: isGoal ? 0.16 : 0.1,
      transparent: isGoal,
      opacity: isGoal ? 0.88 : 1,
    })
    nodeMaterials.push(cardMaterial)
    const card = new Mesh(cardGeometry, cardMaterial)
    node.add(card)
    geometries.push(cardGeometry)

    const texture = makeMilestoneTexture(milestone)
    textures.push(texture)
    const faceGeometry = new PlaneGeometry(1.42, 0.9)
    const face = new Mesh(faceGeometry, new MeshBasicMaterial({ map: texture }))
    face.position.z = 0.056
    node.add(face)
    geometries.push(faceGeometry)

    const ringGeometry = new TorusGeometry(isGoal ? 0.94 : 0.82, 0.012, 6, 96)
    const ringMaterial = new MeshBasicMaterial({
      color: milestone.color,
      transparent: true,
      opacity: isGoal ? 0.68 : 0.38,
    })
    const ring = new Mesh(ringGeometry, ringMaterial)
    ring.rotation.set(0.9 + index * 0.18, 0.18, -0.32)
    node.add(ring)
    geometries.push(ringGeometry)
  })

  const particleCount = 100
  const positions = new Float32Array(particleCount * 3)
  for (let index = 0; index < particleCount; index += 1) {
    const point = path.getPoint(Math.random())
    positions[index * 3] = point.x + (Math.random() - 0.5) * 1.6
    positions[index * 3 + 1] = point.y + (Math.random() - 0.5) * 1.7
    positions[index * 3 + 2] = point.z + (Math.random() - 0.5) * 2
  }
  const particleGeometry = new BufferGeometry()
  particleGeometry.setAttribute('position', new BufferAttribute(positions, 3))
  const particleMaterial = new PointsMaterial({
    color: '#c9c4ff',
    size: 0.025,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  })
  const particles = new Points(particleGeometry, particleMaterial)
  scene.add(particles)

  const resize = () => {
    const width = Math.max(host.clientWidth, 1)
    const height = Math.max(host.clientHeight, 1)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    renderer.render(scene, camera)
  }
  resize()

  const pointer = new Vector2()
  let targetX = 0
  let targetY = 0
  const onPointerMove = (event: PointerEvent) => {
    const bounds = host.getBoundingClientRect()
    targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.28
    targetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.18
  }
  const onPointerLeave = () => { targetX = 0; targetY = 0 }
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerleave', onPointerLeave)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const startTime = performance.now()
  let visible = false
  let frame = 0
  let mood = 'Listening'
  const draw = () => {
    frame = 0
    if (!visible || reducedMotion.matches) return

    const elapsed = (performance.now() - startTime) / 1000
    pointer.x += (targetX - pointer.x) * 0.035
    pointer.y += (targetY - pointer.y) * 0.035
    journey.rotation.y += (pointer.x - journey.rotation.y) * 0.025
    journey.rotation.x += (pointer.y - journey.rotation.x) * 0.025
    journey.rotation.y += 0.0008
    nodeGroups.forEach((node, index) => {
      node.position.y = milestones[index].position.y + Math.sin(elapsed * 0.8 + index * 1.4) * 0.07
      node.rotation.y = Math.sin(elapsed * 0.3 + index) * 0.035
    })
    particles.rotation.y += 0.00035
    pathMaterial.emissiveIntensity = mood === 'Thinking' ? 1 : mood === 'Responding' ? 0.82 : 0.55
    nodeMaterials[2].emissiveIntensity = mood === 'Responding'
      ? 0.42 + Math.sin(elapsed * 4) * 0.12
      : mood === 'Thinking' ? 0.3 : 0.16
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && !reducedMotion.matches && !frame) frame = requestAnimationFrame(draw)
    if (!visible && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  })
  observer.observe(host)
  const onMotionPreference = () => {
    if (reducedMotion.matches && frame) {
      cancelAnimationFrame(frame)
      frame = 0
      renderer.render(scene, camera)
    } else if (visible && !frame) {
      frame = requestAnimationFrame(draw)
    }
  }
  reducedMotion.addEventListener('change', onMotionPreference)
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host)

  return {
    setMood(status: string) {
      mood = status
      if (status === 'Thinking' && !reducedMotion.matches && visible && !frame) {
        frame = requestAnimationFrame(draw)
      }
      if (reducedMotion.matches || !visible) renderer.render(scene, camera)
    },
    cleanup() {
      observer.disconnect()
      resizeObserver.disconnect()
      reducedMotion.removeEventListener('change', onMotionPreference)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      if (frame) cancelAnimationFrame(frame)
      geometries.forEach(geometry => geometry.dispose())
      nodeMaterials.forEach(material => material.dispose())
      textures.forEach(texture => texture.dispose())
      pathMaterial.dispose()
      particleGeometry.dispose()
      particleMaterial.dispose()
      journey.traverse(object => {
        if (object instanceof Mesh && Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose())
        } else if (object instanceof Mesh && object.material !== pathMaterial && !nodeMaterials.includes(object.material as MeshPhysicalMaterial)) {
          object.material.dispose()
        }
      })
      renderer.dispose()
      host.classList.remove('cert-webgl-ready')
    },
  }
}
