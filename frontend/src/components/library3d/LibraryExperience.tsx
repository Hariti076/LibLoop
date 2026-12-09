import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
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
    body: 'Scroll to walk the aisle. This is a cinematic walkthrough — your real catalog and QR tools live in the portals ahead.',
  },
  aisle: {
    kicker: 'Aisle walk',
    title: 'Every shelf holds identities waiting to be claimed.',
    body: 'Tall stacks on either side. Warm wood. Quiet light. Keep scrolling to move deeper into the hall.',
  },
  floating: {
    kicker: 'Living collection',
    title: 'Books rise to meet you.',
    body: 'Selected volumes leave the shelf, float, and settle again — a metaphor for discovery before circulation.',
  },
  openBook: {
    kicker: 'A single volume',
    title: 'One book comes into focus.',
    body: 'It drifts toward you and opens — the moment a physical copy becomes a story you can manage digitally.',
  },
  scan: {
    kicker: 'QR recognition',
    title: 'Scan. Identify. Act.',
    body: 'An illustrative laser reads the label. In the live app, camera, image upload, or accession entry do this for real.',
  },
  home: {
    kicker: 'Smart Library',
    title: 'Your circulation desk starts here.',
    body: 'Leave the walkthrough and enter the working LibLoop system — student tools and librarian operations, fully connected.',
  },
}

function ReducedFallback() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#140F0C] text-[#F8F6EF]">
      <div className="absolute inset-0 opacity-40" style={{ background: 'radial-gradient(ellipse at 30% 20%, #C4A36A55, transparent 50%), linear-gradient(#1A1510, #0C0907)' }} />
      <div className="relative mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-20">
        <p className="text-xs uppercase tracking-[0.28em] text-[#C4A36A]">Reduced motion</p>
        <h1 className="mt-4 font-display text-5xl">Every book has an identity.</h1>
        <p className="mt-4 text-lg text-white/70">3D walkthrough disabled for accessibility. Enter LibLoop to explore, scan, borrow, and manage books.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/login?role=student"><Button size="lg" variant="secondary">Student Portal</Button></Link>
          <Link to="/login?role=librarian"><Button size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">Librarian Portal</Button></Link>
        </div>
      </div>
    </div>
  )
}

export function LibraryExperience() {
  const pinRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef(0)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState<WalkStage>('entrance')
  const [ready, setReady] = useState(false)
  const reduce = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  )

  useEffect(() => {
    if (reduce || !pinRef.current) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: pinRef.current,
        start: 'top top',
        end: '+=420%',
        pin: true,
        scrub: 0.65,
        anticipatePin: 1,
        onUpdate: (self) => {
          progressRef.current = self.progress
          setProgress(self.progress)
          setStage(stageFromProgress(self.progress))
        },
      })
    }, pinRef)
    setReady(true)
    return () => ctx.revert()
  }, [reduce])

  if (reduce) return <ReducedFallback />

  const copy = COPY[stage]
  const showHome = stage === 'home'
  const showScanHud = stage === 'scan' || (progress > 0.7 && progress < 0.86)

  return (
    <div className="bg-[#0C0907] text-[#F8F6EF]">
      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between px-4 md:px-8">
        <div className="font-display text-2xl tracking-tight">LibLoop</div>
        <div className="flex items-center gap-2">
          <Link to="/login?role=librarian"><Button size="sm" variant="outline" className="hidden border-white/25 text-white hover:bg-white/10 sm:inline-flex">Librarian</Button></Link>
          <Link to="/login?role=student"><Button size="sm" variant="secondary">Student</Button></Link>
        </div>
      </header>

      <div ref={pinRef} className="relative h-screen w-full overflow-hidden">
        <div className="absolute inset-0">
          <Canvas
            shadows
            dpr={[1, 1.5]}
            camera={{ position: [0, 1.55, 0.8], fov: 55, near: 0.1, far: 40 }}
            gl={{ antialias: true, powerPreference: 'high-performance' }}
            onCreated={() => setReady(true)}
          >
            <Suspense fallback={null}>
              <LibraryWorld progress={progress} />
            </Suspense>
          </Canvas>
        </div>

        {/* vignette + film */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,.55))]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'2\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.55\'/%3E%3C/svg%3E")' }} />

        {!ready && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[#0C0907]">
            <div className="text-center">
              <div className="font-display text-3xl text-[#C4A36A]">Entering the library…</div>
              <p className="mt-2 text-sm text-white/50">Preparing shelves and light</p>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pb-10 pt-28 md:px-10">
          <div className="mx-auto max-w-3xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#C4A36A]">{copy.kicker}</p>
            <h1 className="mt-2 font-display text-3xl leading-tight md:text-5xl">{copy.title}</h1>
            <p className="mt-3 max-w-2xl text-sm text-white/70 md:text-base">{copy.body}</p>
            {stage === 'entrance' && (
              <p className="pointer-events-auto mt-5 text-xs uppercase tracking-[0.2em] text-white/45">Scroll to walk forward</p>
            )}
          </div>
        </div>

        {/* Scan HUD */}
        {showScanHud && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="relative h-48 w-48 overflow-hidden rounded-2xl border border-[#C4A36A]/60 bg-black/25 backdrop-blur-sm md:h-56 md:w-56">
              <div className="absolute inset-x-3 top-0 h-0.5 scan-beam" />
              <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-[#F8F6EF] p-3 text-[#202722]">
                <div className="text-[10px] uppercase tracking-wider text-[#173D32]/70">Recognized copy</div>
                <div className="font-display text-lg">ACC · Demo label</div>
                <div className="text-xs text-[#5C6B63]">Illustrative scan — not a live transaction</div>
              </div>
            </div>
          </div>
        )}

        {/* Smart Library home overlay */}
        {showHome && (
          <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/45 px-4 pb-8 pt-24 backdrop-blur-[2px] md:items-center md:pb-0">
            <div className="pointer-events-auto w-full max-w-4xl rounded-3xl border border-white/10 bg-[#173D32]/92 p-6 shadow-2xl md:p-8">
              <p className="text-xs uppercase tracking-[0.28em] text-[#C4A36A]">Smart Library home</p>
              <h2 className="mt-2 font-display text-3xl md:text-4xl">Scan. Borrow. Return. Repeat.</h2>
              <p className="mt-2 max-w-2xl text-sm text-white/70">Continue into the live LibLoop application — every action here connects to your real backend.</p>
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
            <div className="w-full rounded-full bg-[#C4A36A] transition-[height] duration-150" style={{ height: `${Math.max(8, progress * 100)}%` }} />
          </div>
        </div>
      </div>

      <footer className="border-t border-white/10 px-6 py-8 text-sm text-white/45">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="font-display text-lg text-[#C4A36A]">LibLoop</div>
          <p>3D walkthrough is illustrative. Live borrowing requires librarian verification in the app.</p>
          <p>© {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  )
}
