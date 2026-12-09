import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Canvas } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, BookOpen, QrCode, RotateCcw, Wrench, LayoutDashboard } from 'lucide-react'
import { Button } from '@/components/ui'
import { LibraryWorld } from './LibraryScene'
import { stageFromProgress, type WalkStage } from './types'

gsap.registerPlugin(ScrollTrigger)

const COPY: Record<WalkStage, { kicker: string; title: string; body: string }> = {
  entrance: {
    kicker: 'LibLoop · Immersive library',
    title: 'Step inside the stacks.',
    body: 'Scroll to walk the aisle. This cinematic walkthrough leads into the live LibLoop portals.',
  },
  aisle: {
    kicker: 'Aisle walk',
    title: 'Every shelf holds identities waiting to be claimed.',
    body: 'Tall stacks on either side. Warm wood. Quiet light. Keep scrolling to move deeper.',
  },
  floating: {
    kicker: 'Living collection',
    title: 'Books rise to meet you.',
    body: 'Selected volumes leave the shelf, float, and settle again — discovery before circulation.',
  },
  openBook: {
    kicker: 'A single volume',
    title: 'One book comes into focus.',
    body: 'It drifts toward you and opens — a physical copy becoming a manageable digital story.',
  },
  scan: {
    kicker: 'QR recognition',
    title: 'Scan. Identify. Act.',
    body: 'Illustrative laser readout. In the live app: camera, upload, or accession entry.',
  },
  home: {
    kicker: 'Smart Library',
    title: 'Your circulation desk starts here.',
    body: 'Enter the working LibLoop system — student tools and librarian operations, fully connected.',
  },
}

class SceneErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

function StaticLibraryFallback({ reason }: { reason?: string }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#140F0C] text-[#F8F6EF]">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 20% 15%, rgba(196,163,106,.28), transparent 45%), radial-gradient(ellipse at 80% 70%, rgba(23,61,50,.55), transparent 50%), linear-gradient(#1A1510, #0C0907)',
        }}
      />
      <header className="relative z-10 flex h-16 items-center justify-between px-4 md:px-8">
        <div className="font-display text-2xl">LibLoop</div>
        <div className="flex gap-2">
          <Link to="/login?role=librarian"><Button size="sm" variant="outline" className="border-white/25 text-white hover:bg-white/10">Librarian</Button></Link>
          <Link to="/login?role=student"><Button size="sm" variant="secondary">Student</Button></Link>
        </div>
      </header>
      <div className="relative z-10 mx-auto flex max-w-4xl flex-col px-6 pb-16 pt-10">
        <p className="text-xs uppercase tracking-[0.28em] text-[#C4A36A]">{reason || 'Smart Library'}</p>
        <h1 className="mt-4 font-display text-5xl md:text-6xl">Every book has an identity.</h1>
        <p className="mt-4 max-w-xl text-lg text-white/70">
          A smarter way to discover, borrow, return, and manage library books.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/login?role=student"><Button size="lg" variant="secondary">Explore LibLoop</Button></Link>
          <Link to="/login?role=librarian"><Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">Librarian Portal</Button></Link>
        </div>
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { to: '/login?role=student', icon: BookOpen, label: 'Explore Books' },
            { to: '/login?role=student', icon: QrCode, label: 'Scan QR to Retrieve' },
            { to: '/login?role=student', icon: RotateCcw, label: 'Book Return' },
            { to: '/login?role=librarian', icon: Wrench, label: 'Library Maintenance' },
            { to: '/login?role=student', icon: LayoutDashboard, label: 'Student Dashboard' },
            { to: '/login?role=librarian', icon: LayoutDashboard, label: 'Librarian Desk' },
          ].map((item) => (
            <Link key={item.label} to={item.to} className="rounded-2xl border border-white/10 bg-white/5 p-4 hover:border-[#C4A36A]/40">
              <item.icon className="text-[#C4A36A]" size={18} />
              <div className="mt-3 font-medium">{item.label}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

export function LibraryExperience() {
  const pinRef = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState<WalkStage>('entrance')
  const [webglFailed, setWebglFailed] = useState(false)
  const reduce = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  useEffect(() => {
    if (reduce || webglFailed || !pinRef.current) return
    const trigger = pinRef.current
    const st = ScrollTrigger.create({
      trigger,
      start: 'top top',
      end: '+=400%',
      pin: true,
      scrub: 0.7,
      anticipatePin: 1,
      onUpdate: (self) => {
        setProgress(self.progress)
        setStage(stageFromProgress(self.progress))
      },
    })
    return () => {
      st.kill()
    }
  }, [reduce, webglFailed])

  if (reduce) return <StaticLibraryFallback reason="Reduced motion" />
  if (webglFailed) return <StaticLibraryFallback reason="Graphics fallback" />

  const copy = COPY[stage]
  const showHome = stage === 'home'
  const showScanHud = stage === 'scan' || (progress > 0.7 && progress < 0.86)

  return (
    <div className="bg-[#0C0907] text-[#F8F6EF]">
      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between px-4 md:px-8">
        <div className="font-display text-2xl tracking-tight">LibLoop</div>
        <div className="flex items-center gap-2">
          <Link to="/login?role=librarian">
            <Button size="sm" variant="outline" className="hidden border-white/25 text-white hover:bg-white/10 sm:inline-flex">Librarian</Button>
          </Link>
          <Link to="/login?role=student"><Button size="sm" variant="secondary">Student</Button></Link>
        </div>
      </header>

      <div ref={pinRef} className="relative h-screen w-full overflow-hidden">
        <div className="absolute inset-0 bg-[#140F0C]">
          <SceneErrorBoundary onError={() => setWebglFailed(true)}>
            <Canvas
              shadows
              dpr={[1, 1.25]}
              camera={{ position: [0, 1.55, 0.8], fov: 55, near: 0.1, far: 40 }}
              gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
              onCreated={({ gl }) => {
                gl.setClearColor('#140F0C')
              }}
            >
              <Suspense fallback={null}>
                <LibraryWorld progress={progress} />
              </Suspense>
            </Canvas>
          </SceneErrorBoundary>
        </div>

        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,.5))]" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-10 pt-28 md:px-10">
          <div className="mx-auto max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C4A36A]">{copy.kicker}</p>
            <h1 className="mt-2 font-display text-3xl leading-tight md:text-5xl">{copy.title}</h1>
            <p className="mt-3 max-w-2xl text-sm text-white/75 md:text-base">{copy.body}</p>
            {stage === 'entrance' && (
              <p className="mt-5 text-xs uppercase tracking-[0.2em] text-white/45">Scroll to walk forward</p>
            )}
          </div>
        </div>

        {showScanHud && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="relative h-48 w-48 overflow-hidden rounded-2xl border border-[#C4A36A]/60 bg-black/30 backdrop-blur-sm md:h-56 md:w-56">
              <div className="absolute inset-x-3 top-0 h-0.5 scan-beam" />
              <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-[#F8F6EF] p-3 text-[#202722]">
                <div className="text-[10px] uppercase tracking-wider text-[#173D32]/70">Recognized copy</div>
                <div className="font-display text-lg">ACC · Demo label</div>
                <div className="text-xs text-[#5C6B63]">Illustrative — not a live transaction</div>
              </div>
            </div>
          </div>
        )}

        {showHome && (
          <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/50 px-4 pb-8 pt-24 backdrop-blur-[2px] md:items-center md:pb-0">
            <div className="pointer-events-auto w-full max-w-4xl rounded-3xl border border-white/10 bg-[#173D32]/95 p-6 shadow-2xl md:p-8">
              <p className="text-xs uppercase tracking-[0.28em] text-[#C4A36A]">Smart Library home</p>
              <h2 className="mt-2 font-display text-3xl md:text-4xl">Scan. Borrow. Return. Repeat.</h2>
              <p className="mt-2 max-w-2xl text-sm text-white/70">Continue into the live LibLoop application.</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { to: '/login?role=student', icon: BookOpen, label: 'Explore Books', hint: 'Discover availability & shelves' },
                  { to: '/login?role=student', icon: QrCode, label: 'Scan QR to Retrieve', hint: 'Camera, upload, or manual ID' },
                  { to: '/login?role=student', icon: RotateCcw, label: 'Book Return', hint: 'Request return for verification' },
                  { to: '/login?role=librarian', icon: Wrench, label: 'Library Maintenance', hint: 'Inventory, QR Studio, settings' },
                  { to: '/login?role=student', icon: LayoutDashboard, label: 'Student Dashboard', hint: 'Loans, fines, reservations' },
                  { to: '/login?role=librarian', icon: LayoutDashboard, label: 'Librarian Desk', hint: 'Approve circulation & analytics' },
                ].map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="group rounded-2xl border border-white/10 bg-white/5 p-4 transition hover:border-[#C4A36A]/50 hover:bg-white/10"
                  >
                    <item.icon className="text-[#C4A36A]" size={20} />
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="font-medium">{item.label}</div>
                      <ArrowRight size={16} className="opacity-0 transition group-hover:opacity-100" />
                    </div>
                    <div className="mt-1 text-xs text-white/55">{item.hint}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="absolute right-4 top-1/2 z-30 hidden -translate-y-1/2 md:block">
          <div className="h-28 w-1 overflow-hidden rounded-full bg-white/15">
            <div className="w-full rounded-full bg-[#C4A36A]" style={{ height: `${Math.max(8, progress * 100)}%` }} />
          </div>
        </div>
      </div>

      <footer className="border-t border-white/10 px-6 py-8 text-sm text-white/45">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="font-display text-lg text-[#C4A36A]">LibLoop</div>
          <p>3D walkthrough is illustrative. Live borrowing requires librarian verification.</p>
        </div>
      </footer>
    </div>
  )
}
