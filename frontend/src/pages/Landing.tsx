import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
  AnimatePresence,
} from 'framer-motion'
import { ArrowRight, Camera, Keyboard, ImageUp, ShieldCheck, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui'
import api, { type Book } from '@/lib/api'

const FALLBACK_BOOKS = [
  { title: 'Clean Code', author: 'Robert C. Martin', color: '#173D32', available: true },
  { title: 'Operating Systems', author: 'Silberschatz', color: '#2A4A3E', available: true },
  { title: 'Digital Design', author: 'Morris Mano', color: '#3F2E1F', available: false },
  { title: 'Thermodynamics', author: 'Cengel', color: '#1E3A5F', available: true },
  { title: 'Concrete Technology', author: 'M S Shetty', color: '#4A3728', available: true },
  { title: 'Python Crash Course', author: 'Eric Matthes', color: '#202722', available: true },
  { title: 'Signals and Systems', author: 'Oppenheim', color: '#14532D', available: false },
  { title: 'Discrete Mathematics', author: 'Rosen', color: '#0F3D2E', available: true },
]

function Cover({ title, author, color, className = '' }: { title: string; author: string; color: string; className?: string }) {
  return (
    <div className={`book-spine flex aspect-[2/3] flex-col justify-between rounded-md p-3 text-white ${className}`} style={{ ['--cover' as string]: color }}>
      <div className="text-[9px] uppercase tracking-[0.22em] opacity-70">LibLoop</div>
      <div>
        <div className="font-display text-sm leading-tight line-clamp-4">{title}</div>
        <div className="mt-2 text-[11px] opacity-75 line-clamp-1">{author}</div>
      </div>
    </div>
  )
}

export default function Landing() {
  const reduce = useReducedMotion()
  const journeyRef = useRef<HTMLElement>(null)
  const galleryRef = useRef<HTMLElement>(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 40, damping: 20 })
  const sy = useSpring(my, { stiffness: 40, damping: 20 })
  const [books, setBooks] = useState(FALLBACK_BOOKS)
  const [activeBook, setActiveBook] = useState(0)
  const [portal, setPortal] = useState<'librarian' | 'student'>('librarian')
  const [catalogNote, setCatalogNote] = useState('Illustrative covers — live availability loads when the API is reachable.')

  useEffect(() => {
    api.get<Book[]>('/books').then((r) => {
      if (!r.data?.length) return
      setBooks(
        r.data.slice(0, 10).map((b) => ({
          title: b.title,
          author: b.author,
          color: b.cover_color || '#173D32',
          available: b.available_copies > 0,
        })),
      )
      setCatalogNote('Titles from the live LibLoop catalog. Availability reflects the current database.')
    }).catch(() => undefined)
  }, [])

  const { scrollYProgress: journeyProgress } = useScroll({
    target: journeyRef,
    offset: ['start start', 'end end'],
  })
  const { scrollYProgress: galleryProgress } = useScroll({
    target: galleryRef,
    offset: ['start end', 'end start'],
  })

  const stage = useTransform(journeyProgress, [0, 0.14, 0.28, 0.42, 0.58, 0.74, 0.9, 1], [0, 1, 2, 3, 4, 5, 6, 6])
  const [stageN, setStageN] = useState(0)
  useEffect(() => stage.on('change', (v) => setStageN(Math.round(v))), [stage])

  const bookRotate = useTransform(journeyProgress, [0, 0.2, 0.35], [18, 0, -8])
  const qrOpacity = useTransform(journeyProgress, [0.22, 0.35], [0, 1])
  const scanOpacity = useTransform(journeyProgress, [0.35, 0.48], [0, 1])
  const studentOpacity = useTransform(journeyProgress, [0.48, 0.62], [0, 1])
  const librarianOpacity = useTransform(journeyProgress, [0.62, 0.76], [0, 1])
  const recordOpacity = useTransform(journeyProgress, [0.76, 0.9], [0, 1])
  const galleryX = useTransform(galleryProgress, [0.1, 0.9], ['0%', '-55%'])

  const p1x = useTransform(sx, (v) => (reduce ? 0 : v * 18))
  const p1y = useTransform(sy, (v) => (reduce ? 0 : v * 10))
  const p2x = useTransform(sx, (v) => (reduce ? 0 : v * -22))
  const p2y = useTransform(sy, (v) => (reduce ? 0 : v * 14))
  const p3x = useTransform(sx, (v) => (reduce ? 0 : v * 12))
  const p3y = useTransform(sy, (v) => (reduce ? 0 : v * -16))

  const stages = useMemo(
    () => [
      'A physical book arrives',
      'Identity awakens',
      'QR label affixed',
      'Scan recognizes the copy',
      'Student requests to borrow',
      'Librarian verifies & approves',
      'Circulation record created',
    ],
    [],
  )

  return (
    <div
      className="overflow-x-hidden bg-ivory text-ink"
      onMouseMove={(e) => {
        if (reduce) return
        const { innerWidth: w, innerHeight: h } = window
        mx.set((e.clientX / w - 0.5) * 2)
        my.set((e.clientY / h - 0.5) * 2)
      }}
    >
      <header className="no-print fixed inset-x-0 top-0 z-50 border-b border-forest/5 bg-ivory/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a href="#top" className="font-display text-2xl text-forest">LibLoop</a>
          <nav className="hidden items-center gap-6 text-sm text-ink/70 md:flex">
            <a href="#journey" className="hover:text-forest">Journey</a>
            <a href="#showcase" className="hover:text-forest">Catalog</a>
            <a href="#how" className="hover:text-forest">How it works</a>
            <a href="#product" className="hover:text-forest">Product</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login?role=librarian"><Button variant="outline" size="sm" className="hidden sm:inline-flex">Librarian</Button></Link>
            <Link to="/login?role=student"><Button size="sm">Student</Button></Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section id="top" className="relative min-h-[100svh] overflow-hidden paper-grain pt-16">
        <div className="pointer-events-none absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(23,61,50,.06) 1px, transparent 0)', backgroundSize: '28px 28px' }} />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 pb-16 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:pb-24 lg:pt-20">
          <div>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 text-xs font-semibold uppercase tracking-[0.28em] text-forest/60"
            >
              PVPSIT Central Library · Demonstration
            </motion.p>
            <div className="overflow-hidden">
              {['Every book', 'has an identity.'].map((line, i) => (
                <motion.h1
                  key={line}
                  initial={reduce ? false : { y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className="font-display text-[clamp(2.6rem,7vw,5.2rem)] leading-[1.02] text-forest"
                >
                  {line}
                </motion.h1>
              ))}
            </div>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="mt-6 max-w-lg text-lg text-ink/70"
            >
              A smarter way to discover, borrow, return, and manage library books.
            </motion.p>
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <a href="#journey"><Button size="lg">Explore LibLoop <ArrowRight size={18} /></Button></a>
              <a href="#how"><Button size="lg" variant="outline">See How It Works</Button></a>
            </motion.div>
            <motion.div
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="mt-8 flex flex-wrap gap-4 text-sm"
            >
              <Link to="/login?role=student" className="text-forest underline-offset-4 hover:underline">Enter Student Portal</Link>
              <Link to="/login?role=librarian" className="text-forest underline-offset-4 hover:underline">Enter Librarian Portal</Link>
            </motion.div>
          </div>

          <div className="relative mx-auto h-[420px] w-full max-w-md lg:h-[520px]">
            <motion.div style={{ x: p1x, y: p1y }} className="absolute left-[8%] top-[8%] w-[42%]">
              <div style={{ ['--tilt' as string]: '-8deg' } as CSSProperties} className={reduce ? '' : 'float-book'}>
                <Cover title={books[0]?.title || 'Clean Code'} author={books[0]?.author || ''} color={books[0]?.color || '#173D32'} className="rotate-[-8deg]" />
              </div>
            </motion.div>
            <motion.div style={{ x: p2x, y: p2y }} className="absolute right-[4%] top-[18%] w-[46%]">
              <div style={{ ['--tilt' as string]: '6deg', animationDelay: '0.8s' } as CSSProperties} className={reduce ? '' : 'float-book'}>
                <Cover title={books[1]?.title || 'Networks'} author={books[1]?.author || ''} color={books[1]?.color || '#2A4A3E'} className="rotate-[6deg]" />
              </div>
            </motion.div>
            <motion.div style={{ x: p3x, y: p3y }} className="absolute bottom-[6%] left-[22%] w-[48%]">
              <div style={{ ['--tilt' as string]: '-2deg', animationDelay: '1.4s' } as CSSProperties} className={reduce ? '' : 'float-book'}>
                <Cover title={books[2]?.title || 'Digital Design'} author={books[2]?.author || ''} color={books[2]?.color || '#3F2E1F'} className="rotate-[-2deg]" />
              </div>
            </motion.div>
            <div className="absolute bottom-0 left-1/2 h-3 w-[70%] -translate-x-1/2 rounded-full bg-forest/10 blur-md" />
          </div>
        </div>
      </section>

      {/* SCROLL JOURNEY */}
      <section id="journey" ref={journeyRef} className="relative h-[320vh] bg-forest text-ivory">
        <div className="sticky top-0 flex h-screen items-center overflow-hidden">
          <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-gold">Scroll-driven journey</p>
              <h2 className="mt-3 font-display text-4xl md:text-5xl">From shelf to system</h2>
              <p className="mt-3 max-w-md text-ivory/70">An illustrative story of how LibLoop turns a physical copy into accountable circulation. No live transaction runs here.</p>
              <ol className="mt-8 space-y-2">
                {stages.map((label, i) => (
                  <li key={label} className={`flex items-center gap-3 text-sm transition ${stageN === i ? 'text-gold' : 'text-ivory/40'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${stageN === i ? 'bg-gold' : 'bg-ivory/30'}`} />
                    {label}
                  </li>
                ))}
              </ol>
            </div>
            <div className="relative mx-auto aspect-square w-full max-w-md">
              <motion.div style={{ rotate: reduce ? 0 : bookRotate }} className="absolute inset-[18%] z-10">
                <Cover title="Introduction to Algorithms" author="Cormen et al." color="#0F3D2E" className="h-full w-full" />
                <motion.div style={{ opacity: qrOpacity }} className="absolute bottom-6 right-4 rounded-md bg-white p-2 shadow-lg">
                  <div className="grid h-14 w-14 grid-cols-4 grid-rows-4 gap-0.5">
                    {Array.from({ length: 16 }).map((_, i) => (
                      <div key={i} className={`${[0, 1, 2, 4, 8, 10, 12, 13, 14].includes(i) ? 'bg-forest' : 'bg-forest/20'}`} />
                    ))}
                  </div>
                  <div className="mt-1 text-[8px] font-mono text-forest">LL-DEMO</div>
                </motion.div>
              </motion.div>
              <motion.div style={{ opacity: scanOpacity }} className="absolute inset-[12%] z-20 overflow-hidden rounded-2xl border border-white/20 bg-black/20 backdrop-blur-sm">
                <div className="absolute inset-x-6 top-0 h-1 scan-beam" />
                <div className="absolute bottom-4 left-4 right-4 rounded-lg bg-ivory/95 p-3 text-ink">
                  <div className="text-xs uppercase tracking-wider text-forest/60">Recognized</div>
                  <div className="font-display text-lg">ACC-10001 · Available</div>
                </div>
              </motion.div>
              <motion.div style={{ opacity: studentOpacity }} className="absolute inset-x-[8%] bottom-[8%] z-30 rounded-2xl border border-white/15 bg-ivory p-4 text-ink shadow-2xl">
                <div className="text-xs text-muted">Student request</div>
                <div className="mt-1 font-display text-xl">Borrow this copy?</div>
                <div className="mt-3 h-9 rounded-lg bg-forest text-center text-sm leading-9 text-ivory">Submit request</div>
              </motion.div>
              <motion.div style={{ opacity: librarianOpacity }} className="absolute inset-x-[8%] top-[10%] z-30 rounded-2xl border border-white/15 bg-[#1A2420] p-4 shadow-2xl">
                <div className="text-xs text-gold">Librarian desk</div>
                <div className="mt-1 font-display text-xl">Approve issue?</div>
                <div className="mt-3 flex gap-2">
                  <div className="h-8 flex-1 rounded-lg bg-gold/90 text-center text-sm leading-8 text-ink">Approve</div>
                  <div className="h-8 flex-1 rounded-lg border border-white/20 text-center text-sm leading-8">Reject</div>
                </div>
              </motion.div>
              <motion.div style={{ opacity: recordOpacity }} className="absolute inset-[16%] z-40 flex items-center justify-center rounded-2xl bg-ivory p-6 text-center text-ink shadow-2xl">
                <div>
                  <Sparkles className="mx-auto text-gold" />
                  <div className="mt-2 font-display text-2xl">Circulation record</div>
                  <p className="mt-2 text-sm text-muted">Issued · Due in 14 days · Receipt ISS-…</p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* HORIZONTAL SHOWCASE */}
      <section id="showcase" ref={galleryRef} className="relative overflow-hidden py-24">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-forest/50">Catalog showcase</p>
              <h2 className="mt-2 font-display text-4xl text-forest">Books with presence</h2>
            </div>
            <p className="max-w-sm text-sm text-muted">{catalogNote}</p>
          </div>
        </div>
        <div className="mt-10 overflow-hidden">
          <motion.div style={{ x: reduce ? 0 : galleryX }} className="flex w-max gap-5 px-4 md:px-[12vw]">
            {books.map((b, i) => (
              <button
                key={`${b.title}-${i}`}
                type="button"
                onClick={() => setActiveBook(i)}
                className={`w-40 shrink-0 text-left transition md:w-48 ${activeBook === i ? 'scale-105' : 'opacity-80 hover:opacity-100'}`}
              >
                <Cover title={b.title} author={b.author} color={b.color} />
              </button>
            ))}
          </motion.div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeBook}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mx-auto mt-10 max-w-6xl px-4"
          >
            <div className="rounded-2xl border border-[var(--border)] bg-white/70 p-5 backdrop-blur dark:bg-[var(--card)]">
              <div className="font-display text-2xl text-forest dark:text-ivory">{books[activeBook]?.title}</div>
              <div className="mt-1 text-muted">{books[activeBook]?.author}</div>
              <div className="mt-3 inline-flex rounded-md bg-sage px-2 py-1 text-xs font-semibold text-forest">
                {books[activeBook]?.available ? 'Available in catalog' : 'Currently unavailable'}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="border-y border-[var(--border)] bg-white py-24 dark:bg-[var(--card)]">
        <div className="mx-auto max-w-6xl px-4">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.28em] text-forest/50">How it works</p>
            <h2 className="mt-2 font-display text-4xl text-forest dark:text-ivory">Register → Generate QR → Scan → Borrow → Approve → Return</h2>
            <p className="mt-3 text-muted">Animated demonstration only — approvals remain librarian-controlled in the live app.</p>
          </div>
          <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_.9fr]">
            <div className="grid gap-3 sm:grid-cols-2">
              {['Register existing books', 'Generate unique QR labels', 'Scan with camera / upload / manual', 'Student submits borrow request', 'Librarian physically verifies', 'Return closes the loan'].map((step, i) => (
                <motion.div
                  key={step}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ delay: i * 0.06 }}
                  className="rounded-2xl border border-[var(--border)] bg-ivory/80 p-5 dark:bg-forest/20"
                >
                  <div className="font-display text-3xl text-gold">{String(i + 1).padStart(2, '0')}</div>
                  <div className="mt-2 font-medium">{step}</div>
                </motion.div>
              ))}
            </div>
            <div className="relative overflow-hidden rounded-3xl bg-forest p-6 text-ivory">
              <div className="text-xs uppercase tracking-[0.2em] text-gold">Illustrative scanner</div>
              <div className="relative mx-auto mt-6 aspect-[4/5] max-w-[220px] overflow-hidden rounded-xl border border-white/15 bg-black/20">
                <Cover title="Signals and Systems" author="Oppenheim" color="#14532D" className="absolute inset-6" />
                <div className="absolute inset-x-4 top-0 h-0.5 scan-beam" />
              </div>
              <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className="rounded-lg bg-white/10 p-2"><Camera className="mx-auto mb-1" size={14} />Camera</div>
                <div className="rounded-lg bg-white/10 p-2"><ImageUp className="mx-auto mb-1" size={14} />Upload</div>
                <div className="rounded-lg bg-white/10 p-2"><Keyboard className="mx-auto mb-1" size={14} />Manual</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PRODUCT TOGGLE */}
      <section id="product" className="py-24">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-forest/50">Product</p>
              <h2 className="mt-2 font-display text-4xl text-forest">Built for both desks and pockets</h2>
            </div>
            <div className="inline-flex rounded-full border border-[var(--border)] bg-white p-1 dark:bg-[var(--card)]">
              {(['librarian', 'student'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPortal(p)}
                  className={`rounded-full px-4 py-2 text-sm capitalize transition ${portal === p ? 'bg-forest text-ivory' : 'text-muted hover:text-forest'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={portal}
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="mt-10 overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-xl dark:bg-[var(--card)]"
            >
              {portal === 'librarian' ? (
                <div className="grid md:grid-cols-[220px_1fr]">
                  <div className="bg-forest p-5 text-ivory">
                    <div className="font-display text-xl">Librarian</div>
                    <div className="mt-6 space-y-2 text-sm text-ivory/70">
                      {['Overview', 'QR Studio', 'Requests', 'Analytics'].map((n) => (
                        <div key={n} className={`rounded-lg px-3 py-2 ${n === 'Overview' ? 'bg-white/15 text-white' : ''}`}>{n}</div>
                      ))}
                    </div>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      {['Copies', 'Available', 'Issued', 'Pending'].map((s) => (
                        <div key={s} className="rounded-xl bg-sage/60 p-4 dark:bg-forest/30">
                          <div className="text-xs text-muted">{s}</div>
                          <div className="mt-2 h-6 w-12 rounded bg-forest/20" />
                        </div>
                      ))}
                    </div>
                    <p className="mt-6 text-sm text-muted">Live metrics load from SQLite once you sign in — this panel is a visual preview only.</p>
                    <Link to="/login?role=librarian" className="mt-4 inline-flex"><Button>Open librarian portal</Button></Link>
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-sm p-6">
                  <div className="rounded-[2rem] border border-[var(--border)] bg-ivory p-4 shadow-inner dark:bg-forest/20">
                    <div className="rounded-2xl bg-forest p-5 text-ivory">
                      <div className="text-xs uppercase tracking-[0.2em] text-ivory/60">Digital Library ID</div>
                      <div className="mt-2 font-display text-2xl">Student Card</div>
                      <div className="mt-4 h-28 w-28 rounded-xl bg-white/95" />
                    </div>
                    <div className="mt-4 grid grid-cols-4 gap-2 text-center text-[10px] text-muted">
                      {['Home', 'Discover', 'Scan', 'Loans'].map((n) => <div key={n} className="rounded-lg bg-white py-2 dark:bg-forest/40">{n}</div>)}
                    </div>
                  </div>
                  <Link to="/login?role=student" className="mt-5 inline-flex"><Button>Open student portal</Button></Link>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* INNOVATION */}
      <section className="bg-sage/40 py-24 dark:bg-forest/20">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-4xl text-forest dark:text-ivory">Designed for libraries that already exist</h2>
          <div className="mt-12 space-y-16">
            {[
              { t: 'Digitize books without QR codes', d: 'Register accession numbers and generate unique identities for every physical copy already on the shelf.', align: 'left' },
              { t: 'Three ways to scan', d: 'Camera, image upload, or manual accession entry — circulation never depends on a perfect camera day.', align: 'right' },
              { t: 'Human-verified circulation', d: 'Students request. Librarians confirm. Inventory and loans update only after physical verification.', align: 'left' },
            ].map((item) => (
              <motion.div
                key={item.t}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                className={`max-w-xl ${item.align === 'right' ? 'ml-auto text-right' : ''}`}
              >
                <div className="font-display text-3xl text-forest dark:text-ivory">{item.t}</div>
                <p className="mt-3 text-muted">{item.d}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-16 flex items-start gap-3 rounded-2xl border border-forest/10 bg-white/70 p-5 text-sm text-muted dark:bg-[var(--card)]">
            <ShieldCheck className="mt-0.5 shrink-0 text-forest" />
            Real-time inventory and audit history stay accountable — every critical action is logged in the live application.
          </div>
        </div>
      </section>

      {/* CLOSING */}
      <section className="relative overflow-hidden bg-forest py-28 text-ivory">
        <div className="pointer-events-none absolute inset-0 opacity-30">
          <div className="absolute left-[10%] top-[20%] w-28 rotate-[-12deg] opacity-80"><Cover title="LibLoop" author="Circulation" color="#0F3D2E" /></div>
          <div className="absolute right-[12%] top-[30%] w-32 rotate-[8deg] opacity-80"><Cover title="Identity" author="Every copy" color="#2A4A3E" /></div>
        </div>
        <div className="relative mx-auto max-w-3xl px-4 text-center">
          <motion.div initial={reduce ? false : { opacity: 0, scale: 0.98 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
            <div className="font-display text-5xl md:text-6xl">Scan. Borrow. Return. Repeat.</div>
            <p className="mx-auto mt-5 max-w-lg text-ivory/70">Give every book a durable identity — and every loan a clear, verifiable story.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/login"><Button size="lg" variant="secondary">Sign in</Button></Link>
              <Link to="/register"><Button size="lg" variant="outline" className="border-white/30 text-ivory hover:bg-white/10">Register as student</Button></Link>
            </div>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-[var(--border)] py-10 text-sm text-muted">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 md:flex-row md:items-center md:justify-between">
          <div className="font-display text-xl text-forest dark:text-ivory">LibLoop</div>
          <p>Smart QR-Based Library Circulation · PVPSIT Central Library (demo)</p>
          <p>© {new Date().getFullYear()}</p>
        </div>
      </footer>
    </div>
  )
}
