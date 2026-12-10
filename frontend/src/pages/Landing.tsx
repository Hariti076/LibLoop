import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowLeft, ArrowRight, BookOpen, QrCode, ScanLine, Search, ShieldCheck, Wrench, X } from 'lucide-react'
import api, { type Book } from '@/lib/api'
import { PublicNav } from '@/components/PublicNav'
import { Badge, BookCover, Button, Card, Modal, StatusBadge } from '@/components/ui'

const CATEGORY_META = [
  { name: 'Computer Science', img: '/images/books-shelf.jpg' },
  { name: 'AI', img: '/images/books-shelf.jpg' },
  { name: 'Programming', img: '/images/library-hero.jpg' },
  { name: 'Database', img: '/images/library-auth.jpg' },
  { name: 'Mathematics', img: '/images/books-shelf.jpg' },
  { name: 'Electronics', img: '/images/library-auth.jpg' },
  { name: 'Networking', img: '/images/library-hero.jpg' },
  { name: 'Management', img: '/images/books-shelf.jpg' },
]

export default function Landing() {
  const reduce = useReducedMotion()
  const heroRef = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 80])
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<Array<{ category: string; count: number }>>([])
  const [stats, setStats] = useState({ titles: 0, copies: 0, available: 0 })
  const [selected, setSelected] = useState<Book | null>(null)
  const [detail, setDetail] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      api.get<Book[]>('/public/books', { params: { limit: 20 } }),
      api.get('/public/categories'),
      api.get('/public/stats'),
    ]).then(([b, c, s]) => {
      setBooks(b.data)
      setCategories(c.data)
      setStats(s.data)
    }).catch(() => undefined)
  }, [])

  async function openBook(book: Book) {
    setSelected(book)
    try {
      // public list has enough; authenticated detail needs login — show list data + shelf from public copies via books when possible
      setDetail(book)
    } catch {
      setDetail(book)
    }
  }

  function scrollCarousel(dir: number) {
    trackRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' })
  }

  return (
    <div className="bg-warm text-charcoal">
      <PublicNav />

      {/* HERO */}
      <section ref={heroRef} className="relative min-h-[92vh] overflow-hidden pt-16">
        <motion.div style={{ y }} className="absolute inset-0">
          <img
            src="/images/library-hero.jpg"
            alt="University library interior"
            className={`h-full w-full object-cover ${reduce ? '' : 'hero-zoom'}`}
          />
          <div className="hero-scrim absolute inset-0" />
        </motion.div>
        <div className="relative mx-auto flex min-h-[calc(92vh-4rem)] max-w-7xl flex-col justify-center px-4 py-20 md:px-6">
          <motion.div
            initial={reduce ? false : { y: 24 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.6 }}
            className="on-dark max-w-2xl"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-forest/40 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> PVPSIT Central Library · LibLoop
            </div>
            <h1 className="text-5xl font-extrabold leading-[1.05] text-[#F8F6EF] md:text-7xl">
              {(['Discover.', 'Explore.'] as const).map((word, i) => (
                <motion.span
                  key={word}
                  className="inline-block text-[#F8F6EF]"
                  initial={reduce ? false : { y: 18 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.5, delay: i * 0.08 }}
                  style={{ color: '#F8F6EF', opacity: 1 }}
                >
                  {word}{'\u00A0'}
                </motion.span>
              ))}
              <br />
              <motion.span
                className="inline-block text-[#F8F6EF]"
                initial={reduce ? false : { y: 18 }}
                animate={{ y: 0 }}
                transition={{ duration: 0.5, delay: 0.16 }}
                style={{ color: '#F8F6EF', opacity: 1 }}
              >
                Retrieve.
              </motion.span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-[#E8E4D8]">
              Your smarter way to discover books, explore knowledge and experience seamless library access.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#explore"><Button size="lg">Explore Books <ArrowRight size={18} /></Button></a>
              <Link to="/login?role=student">
                <Button size="lg" variant="outline" className="border-ivory/50 bg-forest/30 text-ivory hover:border-gold hover:bg-gold hover:text-forest">
                  Scan QR Code <QrCode size={18} />
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-sm text-[#E8E4D8]">
              <div><span className="block text-2xl font-bold text-ivory">{stats.titles || '—'}</span>Titles</div>
              <div><span className="block text-2xl font-bold text-ivory">{stats.copies || '—'}</span>Physical copies</div>
              <div><span className="block text-2xl font-bold text-ivory">{stats.available || '—'}</span>Available now</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* EXPLORE */}
      <section id="explore" className="bg-sage py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-deep">Catalog</p>
            <h2 className="mt-2 text-4xl font-extrabold text-forest md:text-5xl">Explore Your Next Read</h2>
            <p className="mt-3 max-w-xl text-muted">Discover a world of knowledge, one book at a time. Live catalog from LibLoop inventory.</p>
          </motion.div>
          <div className="mt-6 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => scrollCarousel(-1)} aria-label="Previous"><ArrowLeft size={16} /></Button>
            <Button variant="outline" size="sm" onClick={() => scrollCarousel(1)} aria-label="Next"><ArrowRight size={16} /></Button>
          </div>
          <div
            ref={trackRef}
            className="mt-4 flex gap-4 overflow-x-auto pb-4 hide-scrollbar"
            style={{ scrollSnapType: 'x mandatory' }}
          >
            {books.map((b, i) => (
              <motion.div
                key={b.id}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: Math.min(i * 0.04, 0.3) }}
                className="w-[220px] shrink-0 snap-start md:w-[240px]"
              >
                <Card className="group h-full overflow-hidden border-transparent p-3 transition hover:-translate-y-1 hover:shadow-xl">
                  <div className="overflow-hidden rounded-xl">
                    <BookCover title={b.title} author={b.author} color={b.cover_color} className="w-full transition duration-300 group-hover:scale-[1.04]" />
                  </div>
                  <div className="mt-3 line-clamp-2 text-sm font-bold text-forest">{b.title}</div>
                  <div className="mt-1 text-xs text-muted">{b.author}</div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Badge>{b.category}</Badge>
                    <Badge tone={b.available_copies > 0 ? 'success' : 'warn'}>{b.available_copies > 0 ? 'Available' : 'Unavailable'}</Badge>
                  </div>
                  <Button size="sm" className="mt-3 w-full" variant="outline" onClick={() => openBook(b)}>View Details</Button>
                </Card>
              </motion.div>
            ))}
            {!books.length && (
              <Card className="w-full p-8 text-center text-muted">Connect the API to load live catalog titles.</Card>
            )}
          </div>
          <div className="mt-6">
            <Link to="/login?role=student"><Button variant="secondary">Open full discovery in student portal</Button></Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="bg-warm py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <h2 className="text-4xl font-extrabold text-forest">How It Works</h2>
          <p className="mt-2 text-muted">Three clear steps from discovery to retrieval — librarian verification keeps circulation honest.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { n: '01', t: 'Discover', d: 'Browse books and find the title you need.', icon: Search },
              { n: '02', t: 'Scan', d: 'Scan the unique QR code associated with the physical copy.', icon: ScanLine },
              { n: '03', t: 'Retrieve', d: 'Confirm location, request borrow, and complete librarian-approved retrieval.', icon: BookOpen },
            ].map((s, i) => (
              <motion.div
                key={s.n}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                <Card className="h-full bg-sage/50 p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-extrabold text-gold">{s.n}</span>
                    <s.icon className="text-forest" />
                  </div>
                  <h3 className="mt-4 text-2xl font-bold text-forest">{s.t}</h3>
                  <p className="mt-2 text-sm text-muted">{s.d}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="categories" className="bg-sage py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <h2 className="text-4xl font-extrabold text-forest">Book Categories</h2>
          <p className="mt-2 text-muted">Category counts reflect the live LibLoop database.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(categories.length ? categories : CATEGORY_META.map((c) => ({ category: c.name, count: 0 }))).slice(0, 8).map((c, i) => {
              const meta = CATEGORY_META[i % CATEGORY_META.length]
              return (
                <motion.div key={c.category} initial={reduce ? false : { opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                  <Card className="overflow-hidden p-0 transition hover:-translate-y-1">
                    <div className="relative h-32 overflow-hidden">
                      <img src={meta.img} alt="" className="h-full w-full object-cover" loading="lazy" />
                      <div className="absolute inset-0 bg-forest/45" />
                      <div className="absolute bottom-3 left-3 text-lg font-bold text-ivory">{c.category}</div>
                    </div>
                    <div className="flex items-center justify-between p-4">
                      <span className="text-sm text-muted">{c.count} titles</span>
                      <Link to={`/login?role=student`}><Button size="sm">Explore</Button></Link>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* QR RETRIEVAL CTA */}
      <section className="on-dark bg-forest py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 md:grid-cols-2 md:px-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold">QR retrieval</p>
            <h2 className="mt-2 text-4xl font-extrabold text-ivory">Scan. Locate. Retrieve.</h2>
            <p className="mt-3 text-[#E8E4D8]">
              Camera, image upload, or manual accession entry — every retrieval request is validated by the backend and approved by a librarian.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/login?role=student"><Button size="lg">Open Scanner</Button></Link>
              <Link to="/login?role=librarian">
                <Button size="lg" variant="outline" className="border-ivory/40 bg-transparent text-ivory hover:border-gold hover:bg-gold hover:text-forest">
                  Librarian Desk
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-deep p-6">
            <div className="text-sm font-medium text-gold">Scanner preview</div>
            <div className="relative mx-auto mt-4 aspect-square max-w-xs overflow-hidden rounded-2xl border border-sage/30 bg-forest">
              <div className="absolute inset-8 rounded-xl border-2 border-sage/70" />
              <div className="absolute inset-x-10 top-0 h-0.5 scan-beam" />
              <div className="absolute bottom-4 left-4 right-4 rounded-xl bg-white p-3 text-charcoal">
                <div className="text-xs text-muted">Ready to scan</div>
                <div className="font-bold">Point at a LibLoop QR label</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAINTENANCE */}
      <section id="maintenance" className="bg-warm py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="grid items-center gap-8 md:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-deep">Maintenance</p>
              <h2 className="mt-2 text-4xl font-extrabold text-forest">Keep the collection accountable</h2>
              <p className="mt-3 text-muted">
                Report damaged copies, shelf issues, and QR problems. Librarians manage inventory condition, reprints, and circulation integrity from the admin desk.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/login?role=student"><Button>Report an issue</Button></Link>
                <Link to="/login?role=librarian"><Button variant="secondary">Open Maintenance Desk</Button></Link>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { t: 'Damaged Books', c: 'gold' },
                { t: 'Missing Books', c: 'sage' },
                { t: 'Shelf Issues', c: 'sage' },
                { t: 'QR Code Problems', c: 'gold' },
              ].map((item) => (
                <Card key={item.t} className="bg-sage/40 p-5">
                  <Wrench className="text-gold" size={18} />
                  <div className="mt-3 font-bold text-forest">{item.t}</div>
                  <div className="mt-1 text-xs text-muted">Tracked through librarian inventory & audit tools</div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT / PORTALS */}
      <section id="about" className="bg-sage py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <h2 className="text-4xl font-extrabold text-forest">Built for students and librarians</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Card className="p-7">
              <ShieldCheck className="text-gold" />
              <h3 className="mt-3 text-2xl font-bold text-forest">Student Dashboard</h3>
              <p className="mt-2 text-sm text-muted">Digital ID, discovery, QR scan, loans, due dates, reservations, and fines — all connected to live data.</p>
              <Link to="/login?role=student" className="mt-5 inline-flex"><Button>Enter student portal</Button></Link>
            </Card>
            <Card className="p-7">
              <BookOpen className="text-gold" />
              <h3 className="mt-3 text-2xl font-bold text-forest">Admin Dashboard</h3>
              <p className="mt-2 text-sm text-muted">Inventory, QR Studio, circulation approvals, returns, analytics, and audit history for everyday operations.</p>
              <Link to="/login?role=librarian" className="mt-5 inline-flex"><Button variant="secondary">Enter librarian portal</Button></Link>
            </Card>
          </div>
        </div>
      </section>

      <footer className="on-dark bg-forest py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 md:grid-cols-4 md:px-6">
          <div className="md:col-span-2">
            <div className="text-2xl font-extrabold text-ivory">LibLoop</div>
            <p className="mt-3 max-w-md text-sm text-[#E8E4D8]">
              QR-based circulation for PVPSIT Central Library (demonstration). Scan. Borrow. Return. Repeat.
            </p>
          </div>
          <div>
            <div className="font-semibold text-gold">Explore</div>
            <div className="mt-3 space-y-2 text-sm text-[#E8E4D8]">
              <a href="#explore" className="block hover:text-gold">Explore Books</a>
              <a href="#how" className="block hover:text-gold">How It Works</a>
              <Link to="/login?role=student" className="block hover:text-gold">QR Retrieval</Link>
            </div>
          </div>
          <div>
            <div className="font-semibold text-gold">Support</div>
            <div className="mt-3 space-y-2 text-sm text-[#E8E4D8]">
              <a href="#maintenance" className="block hover:text-gold">Maintenance</a>
              <Link to="/login" className="block hover:text-gold">Login</Link>
              <Link to="/register" className="block hover:text-gold">Sign Up</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-7xl border-t border-white/10 px-4 pt-6 text-xs text-[#C9C4B6] md:px-6">
          © {new Date().getFullYear()} LibLoop · Smart Library demonstration platform
        </div>
      </footer>

      <Modal open={!!selected} onClose={() => { setSelected(null); setDetail(null) }} title={selected?.title || 'Book'}>
        {selected && (
          <div className="space-y-4">
            <div className="flex gap-4">
              <BookCover title={selected.title} author={selected.author} color={selected.cover_color} className="w-28" />
              <div>
                <div className="text-sm text-muted">{selected.author}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge>{selected.category}</Badge>
                  <Badge tone={selected.available_copies > 0 ? 'success' : 'warn'}>
                    {selected.available_copies}/{selected.total_copies} available
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-muted">{selected.description || 'No description on file.'}</p>
                <div className="mt-2 text-xs text-muted">ISBN {selected.isbn || '—'} · {selected.publisher || 'Publisher n/a'} · {selected.department}</div>
              </div>
            </div>
            <div className="rounded-xl bg-sage/50 p-3 text-sm">
              Sign in as a student to scan the copy QR, view exact shelf location, and submit a retrieval request for librarian approval.
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/login?role=student"><Button>Retrieve Book</Button></Link>
              <Link to="/login?role=student"><Button variant="outline">QR Code / Scanner</Button></Link>
              <Button variant="ghost" onClick={() => setSelected(null)}><X size={16} /> Close</Button>
            </div>
            {detail && <StatusBadge status={selected.available_copies > 0 ? 'available' : 'issued'} />}
          </div>
        )}
      </Modal>
    </div>
  )
}
