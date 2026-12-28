import {
  ACESFilmicToneMapping,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  WebGLRenderer,
} from 'three'

export function mountHeroScene(canvas: HTMLCanvasElement, host: HTMLElement) {
  const scene = new Scene()
  const camera = new PerspectiveCamera(38, 1, 0.1, 50)
  camera.position.z = 4.2

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping

  scene.add(new AmbientLight('#c8d6ff', 1.6))
  const keyLight = new PointLight('#b8a5ff', 75, 12)
  keyLight.position.set(-2.5, 2.2, 3)
  scene.add(keyLight)
  const rimLight = new PointLight('#51ddf4', 55, 12)
  rimLight.position.set(2.5, -1.3, 2)
  scene.add(rimLight)

  const core = new Group()
  scene.add(core)
  const orbMaterial = new MeshPhysicalMaterial({
    color: '#9a9df4',
    metalness: 0.54,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.14,
    emissive: '#281c80',
    emissiveIntensity: 0.38,
  })
  const sphere = new Mesh(new SphereGeometry(1.08, 48, 32), orbMaterial)
  core.add(sphere)

  const wireMaterial = new MeshBasicMaterial({
    color: '#c9c5ff',
    wireframe: true,
    transparent: true,
    opacity: 0.09,
  })
  const wire = new Mesh(new SphereGeometry(1.095, 24, 16), wireMaterial)
  core.add(wire)

  const ringMaterial = new MeshBasicMaterial({ color: '#8be7ff', transparent: true, opacity: 0.6 })
  const ring = new Mesh(new TorusGeometry(1.43, 0.008, 6, 112), ringMaterial)
  ring.rotation.set(1.14, 0.18, -0.25)
  core.add(ring)

  const pointCount = 84
  const positions = new Float32Array(pointCount * 3)
  for (let i = 0; i < pointCount; i++) {
    const radius = 1.8 + Math.random() * 1.05
    const angle = Math.random() * Math.PI * 2
    const height = (Math.random() - 0.5) * 3.5
    positions[i * 3] = Math.cos(angle) * radius
    positions[i * 3 + 1] = height
    positions[i * 3 + 2] = Math.sin(angle) * radius
  }
  const pointsGeometry = new BufferGeometry()
  pointsGeometry.setAttribute('position', new BufferAttribute(positions, 3))
  const pointsMaterial = new PointsMaterial({
    color: '#b6c9ff',
    size: 0.018,
    transparent: true,
    opacity: 0.62,
  })
  const points = new Points(pointsGeometry, pointsMaterial)
  scene.add(points)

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
    targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.6
    targetY = ((event.clientY - bounds.top) / bounds.height - 0.5) * 0.5
  }
  const onPointerLeave = () => { targetX = 0; targetY = 0 }
  host.addEventListener('pointermove', onPointerMove)
  host.addEventListener('pointerleave', onPointerLeave)

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let frame = 0
  const draw = () => {
    frame = 0
    if (!visible || reducedMotion.matches) return
    pointer.x += (targetX - pointer.x) * 0.035
    pointer.y += (targetY - pointer.y) * 0.035
    core.rotation.y += 0.002 + (pointer.x - core.rotation.y * 0.2) * 0.012
    core.rotation.x += (pointer.y - core.rotation.x) * 0.012
    points.rotation.y -= 0.0004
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
      orbMaterial.emissiveIntensity = status === 'Thinking' ? 0.8 : status === 'Responding' ? 0.62 : 0.38
    },
    cleanup() {
      observer.disconnect()
      resizeObserver.disconnect()
      reducedMotion.removeEventListener('change', onMotionPreference)
      host.removeEventListener('pointermove', onPointerMove)
      host.removeEventListener('pointerleave', onPointerLeave)
      if (frame) cancelAnimationFrame(frame)
      sphere.geometry.dispose()
      wire.geometry.dispose()
      pointsGeometry.dispose()
      ring.geometry.dispose()
      orbMaterial.dispose()
      wireMaterial.dispose()
      pointsMaterial.dispose()
      ringMaterial.dispose()
      renderer.dispose()
      host.classList.remove('webgl-ready')
    },
  }
}
