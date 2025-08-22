import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

type GeometryDefinition = {
  name: string
  category: string
  description: string
  create: () => THREE.BufferGeometry
  color: string
}

export default function GeometryExplorer() {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const currentMeshRef = useRef<THREE.Mesh | null>(null)
  const animRef = useRef<number | null>(null)

  const [wireframe, setWireframe] = useState(() => localStorage.getItem("wireframe") === "true")
  const [autoRotate, setAutoRotate] = useState(() => localStorage.getItem("autoRotate") !== "false")

  const wireframeRef = useRef(wireframe)
  const autoRotateRef = useRef(autoRotate)

  useEffect(() => {
    wireframeRef.current = wireframe
    localStorage.setItem("wireframe", String(wireframe))
  }, [wireframe])

  useEffect(() => {
    autoRotateRef.current = autoRotate
    localStorage.setItem("autoRotate", String(autoRotate))
  }, [autoRotate])

  // Geometrías disponibles (useMemo)
  const geometries = useMemo<Record<string, GeometryDefinition>>(() => ({
    sphere: {
      name: 'Sphere',
      category: 'Primitivas',
      description: 'Esfera',
      create: () => new THREE.SphereGeometry(1, 32, 16),
      color: '#FF6B6B'
    },
    box: {
      name: 'Box',
      category: 'Primitivas',
      description: 'Caja',
      create: () => new THREE.BoxGeometry(1.5, 1.5, 1.5),
      color: '#44aa88'
    },
    cone: {
      name: 'Cone',
      category: 'Primitivas',
      description: 'Cono',
      create: () => new THREE.ConeGeometry(1, 2, 32),
      color: '#FFD93D'
    },
    cylinder: {
      name: 'Cylinder',
      category: 'Primitivas',
      description: 'Cilindro',
      create: () => new THREE.CylinderGeometry(1, 1, 2, 32),
      color: '#6BCB77'
    },
    torus: {
      name: 'Torus',
      category: 'Primitivas',
      description: 'Toroide',
      create: () => new THREE.TorusGeometry(1, 0.4, 16, 100),
      color: '#4D96FF'
    },
    torusKnot: {
      name: 'Torus Knot',
      category: 'Primitivas',
      description: 'Nudo toroide',
      create: () => new THREE.TorusKnotGeometry(1, 0.3, 100, 16),
      color: '#9D4EDD'
    },
    tetrahedron: {
      name: 'Tetrahedron',
      category: 'Primitivas',
      description: 'Tetraedro',
      create: () => new THREE.TetrahedronGeometry(1.2),
      color: '#F94C66'
    },
    octahedron: {
      name: 'Octahedron',
      category: 'Primitivas',
      description: 'Octaedro',
      create: () => new THREE.OctahedronGeometry(1.2),
      color: '#43AA8B'
    }
  }), [])

  // Inicialización escena
  useEffect(() => {
    if (!mountRef.current) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x0a0a0a)
    sceneRef.current = scene

    const { width, height } = mountRef.current.getBoundingClientRect()
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000)
    camera.position.set(3, 2, 4)
    cameraRef.current = camera

    if (rendererRef.current) {
      rendererRef.current.dispose()
      if (mountRef.current.contains(rendererRef.current.domElement)) {
        mountRef.current.removeChild(rendererRef.current.domElement)
      }
    }
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    rendererRef.current = renderer
    mountRef.current.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0xffffff, 0.35)
    const dir = new THREE.DirectionalLight(0xffffff, 0.9)
    dir.position.set(5, 5, 5)
    scene.add(ambient, dir)

    // Geometría inicial
    const initial = geometries.box
    const material = new THREE.MeshPhongMaterial({ color: initial.color, wireframe: wireframeRef.current })
    const mesh = new THREE.Mesh(initial.create(), material)
    currentMeshRef.current = mesh
    scene.add(mesh)

    const axes = new THREE.AxesHelper(2)
    const grid = new THREE.GridHelper(10, 10, 0x444444, 0x222222)
    scene.add(axes, grid)

    const animate = () => {
      animRef.current = requestAnimationFrame(animate)
      if (autoRotateRef.current && currentMeshRef.current) {
        currentMeshRef.current.rotation.x += 0.01
        currentMeshRef.current.rotation.y += 0.015
      }
      renderer.render(scene, camera)
    }
    animate()

    const handleResize = () => {
      if (!mountRef.current || !camera || !renderer) return
      const rect = mountRef.current.getBoundingClientRect()
      const w = rect.width || 800
      const h = rect.height || 600
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (animRef.current) cancelAnimationFrame(animRef.current)
      renderer.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
      scene.clear()
    }
  }, [])

  // Wireframe dinámico
  useEffect(() => {
    const mesh = currentMeshRef.current
    if (!mesh) return
    const mat = mesh.material as THREE.MeshPhongMaterial
    mat.wireframe = wireframe
    mat.needsUpdate = true
  }, [wireframe])

  // Función para cambiar geometría
  const handleGeometryChange = (geometry: GeometryDefinition) => {
    const mesh = currentMeshRef.current
    if (!mesh) return

    const newGeo = geometry.create()
    const newMat = new THREE.MeshPhongMaterial({ color: geometry.color, wireframe })


    mesh.geometry = newGeo
    mesh.material = newMat
  }

  return (
    <div style={{ width: '100%', height: '100vh', position: 'relative', display: 'flex' }}>
      {/* Panel lateral izquierdo */}
      <div style={{ width: 240, background: '#1e1e1e', color: 'white', padding: 12, overflowY: 'auto' }}>
        <h3 style={{ marginBottom: 12 }}>🧩 Geometrías</h3>
        {Object.entries(geometries).map(([key, geo]) => (
          <button
            key={key}
            onClick={() => handleGeometryChange(geo)}
            style={{
              display: 'block',
              width: '100%',
              marginBottom: 8,
              padding: '8px 12px',
              background: geo.color,
              border: 'none',
              color: '#000',
              fontWeight: 600,
              cursor: 'pointer',
              borderRadius: 4
            }}
          >
            {geo.name} - {geo.description}
          </button>
        ))}
      </div>

      {/* Canvas principal */}
      <div ref={mountRef} style={{ flex: 1 }} />

      {/* Controles UI */}
      <div style={{ position: 'absolute', right: 12, top: 12, display: 'grid', gap: 8 }}>
        <button onClick={() => setAutoRotate(!autoRotate)}>
          {autoRotate ? '⏸️ Pausar Rotación' : '▶️ Reanudar Rotación'}
        </button>
        <button onClick={() => setWireframe(!wireframe)}>
          {wireframe ? '🔲 Sólido' : '🔳 Wireframe'}
        </button>
      </div>
    </div>
  )
}
