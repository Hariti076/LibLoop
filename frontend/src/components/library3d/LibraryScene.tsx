import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'

const BOOK_COLORS = [
  '#173D32', '#2A4A3E', '#3F2E1F', '#1E3A5F', '#4A3728',
  '#0F3D2E', '#5C4033', '#202722', '#14532D', '#6B4423',
  '#243B55', '#3D2914', '#1A3C34', '#4E342E', '#2C3E50',
]

function seeded(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

function BookMesh({
  position,
  color,
  size = [0.12, 0.42, 0.32] as [number, number, number],
}: {
  position: [number, number, number]
  color: string
  size?: [number, number, number]
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.72} metalness={0.05} />
    </mesh>
  )
}

function Bookshelf({ side, depthSpan }: { side: 'left' | 'right'; depthSpan: number }) {
  const x = side === 'left' ? -2.35 : 2.35
  const shelves = useMemo(() => {
    const items: ReactNode[] = []
    const units = 8
    for (let u = 0; u < units; u++) {
      const z = -u * (depthSpan / units) - 1.2
      items.push(
        <mesh key={`f-${side}-${u}`} position={[x, 1.5, z]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 3.2, 1.05]} />
          <meshStandardMaterial color="#6B4A32" roughness={0.75} />
        </mesh>,
      )
      for (let row = 0; row < 5; row++) {
        const y = 0.35 + row * 0.58
        items.push(
          <mesh key={`s-${side}-${u}-${row}`} position={[x, y, z]} receiveShadow>
            <boxGeometry args={[0.5, 0.05, 0.95]} />
            <meshStandardMaterial color="#8B6345" roughness={0.8} />
          </mesh>,
        )
        for (let b = 0; b < 6; b++) {
          const h = 0.28 + seeded(u * 40 + row * 10 + b) * 0.22
          const w = 0.08 + seeded(u * 17 + b) * 0.04
          const color = BOOK_COLORS[Math.floor(seeded(u * 9 + row + b) * BOOK_COLORS.length)]
          const zOff = z - 0.28 + b * 0.13
          items.push(
            <BookMesh
              key={`b-${side}-${u}-${row}-${b}`}
              position={[x + (side === 'left' ? 0.02 : -0.02), y + h / 2 + 0.03, zOff]}
              color={color}
              size={[w, h, 0.28]}
            />,
          )
        }
      }
    }
    return items
  }, [side, depthSpan, x])

  return <group>{shelves}</group>
}

function FloatingBooks({ progress }: { progress: number }) {
  const g = useRef<THREE.Group>(null)
  const books = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, i) => ({
        id: i,
        base: [
          (i % 2 === 0 ? -1.1 : 1.1) + (seeded(i) - 0.5) * 0.3,
          1.1 + seeded(i + 3) * 0.8,
          -4 - i * 1.4,
        ] as [number, number, number],
        color: BOOK_COLORS[i % BOOK_COLORS.length],
        phase: i * 0.7,
      })),
    [],
  )

  useFrame((state) => {
    if (!g.current) return
    const t = state.clock.elapsedTime
    const active = progress > 0.32 && progress < 0.58
    g.current.children.forEach((child, i) => {
      const b = books[i]
      const lift = active
        ? Math.min(1, (progress - 0.32) / 0.12)
        : Math.max(0, 1 - (progress - 0.55) / 0.08)
      const floatY = active ? Math.sin(t + b.phase) * 0.12 * lift : 0
      child.position.set(b.base[0], b.base[1] + floatY + lift * 0.55, b.base[2])
      child.rotation.y = active ? t * 0.35 + b.phase : 0
      child.rotation.x = active ? Math.sin(t * 0.5 + b.phase) * 0.15 : 0
    })
  })

  return (
    <group ref={g}>
      {books.map((b) => (
        <mesh key={b.id} castShadow>
          <boxGeometry args={[0.14, 0.4, 0.3]} />
          <meshStandardMaterial color={b.color} roughness={0.65} />
        </mesh>
      ))}
    </group>
  )
}

function FeaturedBook({ progress }: { progress: number }) {
  const ref = useRef<THREE.Group>(null)
  const left = useRef<THREE.Mesh>(null)
  const right = useRef<THREE.Mesh>(null)

  useFrame(() => {
    if (!ref.current || !left.current || !right.current) return
    const approach = THREE.MathUtils.clamp((progress - 0.52) / 0.14, 0, 1)
    const open = THREE.MathUtils.clamp((progress - 0.62) / 0.1, 0, 1)
    const scan = THREE.MathUtils.clamp((progress - 0.72) / 0.12, 0, 1)
    const camZ = -progress * 18
    ref.current.position.set(0, 1.35 - approach * 0.15, camZ - 2.2 + approach * 1.4)
    ref.current.rotation.y = THREE.MathUtils.lerp(0.4, 0, approach)
    ref.current.scale.setScalar(0.55 + approach * 0.75)
    ref.current.visible = progress > 0.48
    left.current.rotation.y = -open * 1.15
    right.current.rotation.y = open * 1.15
    if (scan > 0) {
      ref.current.position.y += Math.sin(performance.now() / 400) * 0.01 * scan
    }
  })

  return (
    <group ref={ref} visible={false}>
      <mesh castShadow>
        <boxGeometry args={[0.04, 0.55, 0.4]} />
        <meshStandardMaterial color="#173D32" />
      </mesh>
      <mesh ref={left} position={[-0.02, 0, 0]} castShadow>
        <boxGeometry args={[0.28, 0.54, 0.01]} />
        <meshStandardMaterial color="#F8F6EF" />
      </mesh>
      <mesh ref={right} position={[0.02, 0, 0]} castShadow>
        <boxGeometry args={[0.28, 0.54, 0.01]} />
        <meshStandardMaterial color="#F3EFE4" />
      </mesh>
      <mesh position={[0.01, -0.08, 0.205]}>
        <planeGeometry args={[0.12, 0.12]} />
        <meshStandardMaterial color="#111111" />
      </mesh>
    </group>
  )
}

function Dust() {
  const positions = useMemo(() => {
    const pts: [number, number, number][] = []
    for (let i = 0; i < 80; i++) {
      pts.push([(Math.random() - 0.5) * 6, Math.random() * 3.2, -Math.random() * 18])
    }
    return pts
  }, [])

  return (
    <group>
      {positions.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.012, 6, 6]} />
          <meshBasicMaterial color="#E8DCC0" transparent opacity={0.35} />
        </mesh>
      ))}
    </group>
  )
}

function Hall() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -9]} receiveShadow>
        <planeGeometry args={[8, 24]} />
        <meshStandardMaterial color="#7A5840" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -9]} receiveShadow>
        <planeGeometry args={[1.4, 22]} />
        <meshStandardMaterial color="#8B3A3A" roughness={0.9} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.4, -9]}>
        <planeGeometry args={[8, 24]} />
        <meshStandardMaterial color="#2A2118" roughness={1} />
      </mesh>
      <mesh position={[0, 1.7, 1.5]}>
        <planeGeometry args={[8, 3.5]} />
        <meshStandardMaterial color="#1A1510" />
      </mesh>
      {[-6, -12, -18].map((z) => (
        <group key={z}>
          <mesh position={[-3.1, 2.2, z]}>
            <planeGeometry args={[0.8, 1.2]} />
            <meshStandardMaterial color="#F0D9A0" emissive="#C4A36A" emissiveIntensity={1.2} />
          </mesh>
          <mesh position={[3.1, 2.2, z]}>
            <planeGeometry args={[0.8, 1.2]} />
            <meshStandardMaterial color="#F0D9A0" emissive="#C4A36A" emissiveIntensity={1.2} />
          </mesh>
        </group>
      ))}
      <mesh position={[-1.8, 1.5, 0.2]} castShadow>
        <boxGeometry args={[0.35, 3, 0.35]} />
        <meshStandardMaterial color="#4A3426" />
      </mesh>
      <mesh position={[1.8, 1.5, 0.2]} castShadow>
        <boxGeometry args={[0.35, 3, 0.35]} />
        <meshStandardMaterial color="#4A3426" />
      </mesh>
    </group>
  )
}

export function LibraryWorld({ progress }: { progress: number }) {
  const camTarget = useRef(new THREE.Vector3(0, 1.45, 0))

  useFrame(({ camera }) => {
    const z = THREE.MathUtils.lerp(0.8, -16.5, progress)
    const y = THREE.MathUtils.lerp(1.55, 1.35, progress)
    const lookZ = z - 3.2
    camera.position.lerp(new THREE.Vector3(0, y, z), 0.12)
    camTarget.current.lerp(new THREE.Vector3(0, 1.25, lookZ), 0.12)
    camera.lookAt(camTarget.current)
  })

  return (
    <>
      <color attach="background" args={['#1C1510']} />
      <fog attach="fog" args={['#1C1510', 10, 28]} />
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#FFE6C2', '#2A1C14', 0.65]} />
      <directionalLight
        castShadow
        position={[3, 7, 1]}
        intensity={1.6}
        color="#FFE2B8"
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[0, 2.6, -2]} intensity={1.2} color="#FFD89A" distance={16} />
      <pointLight position={[0, 2.6, -8]} intensity={1.0} color="#E8C98A" distance={16} />
      <pointLight position={[0, 2.4, -14]} intensity={0.8} color="#C4A36A" distance={16} />
      <Hall />
      <Bookshelf side="left" depthSpan={18} />
      <Bookshelf side="right" depthSpan={18} />
      <FloatingBooks progress={progress} />
      <FeaturedBook progress={progress} />
      <Dust />
      <Float speed={0.6} floatIntensity={0.12}>
        <mesh position={[0, 2.9, -0.5]}>
          <boxGeometry args={[2.2, 0.15, 0.4]} />
          <meshStandardMaterial color="#C4A36A" metalness={0.25} roughness={0.45} />
        </mesh>
      </Float>
    </>
  )
}
