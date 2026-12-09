import { useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, SoftShadows } from '@react-three/drei'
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
  size = [0.12, 0.42, 0.32],
  rotation = [0, 0, 0] as [number, number, number],
}: {
  position: [number, number, number]
  color: string
  size?: [number, number, number]
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.72} metalness={0.05} />
    </mesh>
  )
}

function Bookshelf({ side, depthSpan }: { side: 'left' | 'right'; depthSpan: number }) {
  const x = side === 'left' ? -2.35 : 2.35
  const shelves = useMemo(() => {
    const items: ReactNode[] = []
    const units = 10
    for (let u = 0; u < units; u++) {
      const z = -u * (depthSpan / units) - 1.2
      // frame
      items.push(
        <mesh key={`f-${side}-${u}`} position={[x, 1.5, z]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 3.2, 1.05]} />
          <meshStandardMaterial color="#3B2A1C" roughness={0.85} />
        </mesh>,
      )
      // shelves + books
      for (let row = 0; row < 5; row++) {
        const y = 0.35 + row * 0.58
        items.push(
          <mesh key={`s-${side}-${u}-${row}`} position={[x, y, z]} receiveShadow>
            <boxGeometry args={[0.5, 0.05, 0.95]} />
            <meshStandardMaterial color="#5A4030" roughness={0.9} />
          </mesh>,
        )
        let bx = x + (side === 'left' ? 0.05 : -0.05)
        for (let b = 0; b < 7; b++) {
          const h = 0.28 + seeded(u * 40 + row * 10 + b) * 0.22
          const w = 0.07 + seeded(u * 17 + b) * 0.05
          const color = BOOK_COLORS[Math.floor(seeded(u * 9 + row + b) * BOOK_COLORS.length)]
          items.push(
            <BookMesh
              key={`b-${side}-${u}-${row}-${b}`}
              position={[bx, y + h / 2 + 0.03, z - 0.28 + b * 0.12]}
              color={color}
              size={[w, h, 0.28]}
            />,
          )
          bx += side === 'left' ? 0.01 : -0.01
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
      const lift = active ? Math.min(1, (progress - 0.32) / 0.12) : Math.max(0, 1 - (progress - 0.55) / 0.08)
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

    // come toward camera (camera is around z = progress * -depth)
    const camZ = -progress * 18
    ref.current.position.set(0, 1.35 - approach * 0.15, camZ - 2.2 + approach * 1.4)
    ref.current.rotation.y = THREE.MathUtils.lerp(0.4, 0, approach)
    ref.current.scale.setScalar(0.55 + approach * 0.75)
    ref.current.visible = progress > 0.48

    left.current.rotation.y = -open * 1.15
    right.current.rotation.y = open * 1.15

    // slight pulse during scan
    if (scan > 0) {
      ref.current.position.y += Math.sin(performance.now() / 400) * 0.01 * scan
    }
  })

  return (
    <group ref={ref} visible={false}>
      <mesh position={[0, 0, 0]} castShadow>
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
      {/* QR patch on cover when closed / during scan */}
      <mesh position={[0.01, -0.08, 0.205]}>
        <planeGeometry args={[0.12, 0.12]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0.01, -0.08, 0.21]}>
        <planeGeometry args={[0.08, 0.08]} />
        <meshBasicMaterial color="#F8F6EF" />
      </mesh>
    </group>
  )
}

function Dust({ count = 120 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 6
      arr[i * 3 + 1] = Math.random() * 3.5
      arr[i * 3 + 2] = -Math.random() * 20
    }
    return arr
  }, [count])

  useFrame((s) => {
    if (!ref.current) return
    ref.current.rotation.y = s.clock.elapsedTime * 0.01
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.015} color="#E8DCC0" transparent opacity={0.45} depthWrite={false} />
    </points>
  )
}

function Hall() {
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -9]} receiveShadow>
        <planeGeometry args={[8, 24]} />
        <meshStandardMaterial color="#5C4332" roughness={0.92} />
      </mesh>
      {/* carpet runner */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -9]} receiveShadow>
        <planeGeometry args={[1.4, 22]} />
        <meshStandardMaterial color="#6B2E2E" roughness={1} />
      </mesh>
      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.4, -9]}>
        <planeGeometry args={[8, 24]} />
        <meshStandardMaterial color="#2A2118" roughness={1} />
      </mesh>
      {/* back wall / entrance glow plane */}
      <mesh position={[0, 1.7, 1.5]}>
        <planeGeometry args={[8, 3.5]} />
        <meshStandardMaterial color="#1A1510" />
      </mesh>
      {/* warm window lights as emissive panels */}
      {[-6, -12, -18].map((z) => (
        <group key={z}>
          <mesh position={[-3.1, 2.2, z]}>
            <planeGeometry args={[0.8, 1.2]} />
            <meshStandardMaterial color="#F0D9A0" emissive="#C4A36A" emissiveIntensity={1.4} />
          </mesh>
          <mesh position={[3.1, 2.2, z]}>
            <planeGeometry args={[0.8, 1.2]} />
            <meshStandardMaterial color="#F0D9A0" emissive="#C4A36A" emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}
      {/* entrance pillars */}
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
    camera.position.lerp(new THREE.Vector3(0, y, z), 0.08)
    camTarget.current.lerp(new THREE.Vector3(0, 1.25, lookZ), 0.08)
    camera.lookAt(camTarget.current)
  })

  return (
    <>
      <color attach="background" args={['#140F0C']} />
      <fog attach="fog" args={['#140F0C', 6, 22]} />
      <ambientLight intensity={0.28} />
      <directionalLight
        castShadow
        position={[4, 8, 2]}
        intensity={1.1}
        color="#FFE2B8"
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={30}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <pointLight position={[0, 2.8, -4]} intensity={0.55} color="#C4A36A" distance={12} />
      <pointLight position={[0, 2.8, -10]} intensity={0.4} color="#E8C98A" distance={12} />
      <SoftShadows size={18} samples={8} focus={0.7} />
      <Hall />
      <Bookshelf side="left" depthSpan={18} />
      <Bookshelf side="right" depthSpan={18} />
      <FloatingBooks progress={progress} />
      <FeaturedBook progress={progress} />
      <Dust />
      <Float speed={0.6} floatIntensity={0.15}>
        <mesh position={[0, 2.9, -0.5]}>
          <boxGeometry args={[2.2, 0.15, 0.4]} />
          <meshStandardMaterial color="#C4A36A" metalness={0.3} roughness={0.4} />
        </mesh>
      </Float>
    </>
  )
}
