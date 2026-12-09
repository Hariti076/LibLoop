import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, BookMarked, QrCode, ShieldCheck, ScanLine } from 'lucide-react'
import { Button } from '@/components/ui'

export default function Landing() {
  return (
    <div className="min-h-screen bg-ivory text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <div className="font-display text-3xl text-forest">LibLoop</div>
        <nav className="flex items-center gap-3 text-sm">
          <a href="#how" className="hidden sm:inline hover:text-forest">How it works</a>
          <a href="#features" className="hidden sm:inline hover:text-forest">Features</a>
          <Link to="/login"><Button size="sm">Sign in</Button></Link>
        </nav>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 shelf-texture" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(212,168,83,0.18),transparent_45%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.12),transparent_40%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pb-20 pt-10 md:grid-cols-[1.1fr_.9fr] md:items-center md:pt-16">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.22em] text-forest/70">PVPSIT Central Library · Demo</p>
            <h1 className="font-display text-5xl leading-[1.05] text-forest md:text-6xl">LibLoop</h1>
            <p className="mt-4 max-w-xl text-lg text-ink/75">Scan. Borrow. Return. Repeat.</p>
            <p className="mt-4 max-w-xl text-ink/70">
              A premium QR circulation system that gives every physical book copy a unique identity — including titles that never had a QR code before.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login?role=student"><Button size="lg">Student Portal <ArrowRight size={18} /></Button></Link>
              <Link to="/login?role=librarian"><Button size="lg" variant="secondary">Librarian Portal</Button></Link>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative h-[380px] overflow-hidden rounded-3xl bg-forest text-ivory shadow-2xl"
          >
            <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #10B981 0, transparent 35%), radial-gradient(circle at 80% 70%, #D4A853 0, transparent 30%)' }} />
            <div className="relative flex h-full flex-col justify-between p-8">
              <div className="flex items-center gap-3">
                <QrCode size={28} />
                <span className="text-sm uppercase tracking-[0.2em]">Circulation Desk</span>
              </div>
              <div>
                <div className="font-display text-4xl leading-tight">Every copy.<br />One scannable identity.</div>
                <p className="mt-3 max-w-sm text-ivory/75">Generate printable QR labels, approve issue/return requests, and keep inventory honest in real time.</p>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div className="rounded-xl bg-white/10 p-3"><div className="font-display text-2xl">QR</div>Labels</div>
                <div className="rounded-xl bg-white/10 p-3"><div className="font-display text-2xl">14d</div>Loan window</div>
                <div className="rounded-xl bg-white/10 p-3"><div className="font-display text-2xl">₹2</div>/day fine</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="how" className="border-y border-[#E5E1D8] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl text-forest">How QR circulation works</h2>
          <p className="mt-2 max-w-2xl text-ink/70">Students never auto-return books by scanning. Librarians verify every physical handoff.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              { icon: BookMarked, t: 'Register', d: 'Add existing books and physical copies with accession numbers.' },
              { icon: QrCode, t: 'Label', d: 'Generate unique QR identities and printable A4 sticker sheets.' },
              { icon: ScanLine, t: 'Request', d: 'Students scan and submit borrow/return requests from their phone.' },
              { icon: ShieldCheck, t: 'Approve', d: 'Librarians verify the copy, then inventory and loans update atomically.' },
            ].map((s, i) => (
              <motion.div key={s.t} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }} className="rounded-2xl border border-[#E5E1D8] p-5">
                <s.icon className="text-forest" />
                <div className="mt-4 font-display text-xl">{s.t}</div>
                <p className="mt-2 text-sm text-ink/70">{s.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl text-forest">Built for real desks, not demos only</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              ['QR Studio', 'Bulk import, PNG download, reprint without changing copy identity.'],
              ['Secure circulation', 'Borrowing limits, overdue fines, duplicate issue prevention.'],
              ['Student app', 'Digital library ID, shelf locator, reservations, due countdowns.'],
              ['Analytics', 'Live charts from SQLite — no fake metrics.'],
              ['Audit trail', 'Every critical action is logged for accountability.'],
              ['Installable PWA', 'Works on campus devices with offline shell awareness.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-forest/5 p-5">
                <div className="font-display text-xl text-forest">{t}</div>
                <p className="mt-2 text-sm text-ink/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-forest py-14 text-ivory">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-3xl">Ready to circulate?</h2>
            <p className="mt-2 text-ivory/75">Use the demo accounts or register as a student to explore the full loop.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/register"><Button variant="secondary">Register student</Button></Link>
            <Link to="/login"><Button variant="outline" className="border-white/30 text-ivory hover:bg-white/10">Sign in</Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E5E1D8] py-8 text-sm text-ink/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 md:flex-row md:items-center md:justify-between">
          <div className="font-display text-lg text-forest">LibLoop</div>
          <p>Smart QR-Based Library Circulation · Demonstration for PVPSIT Central Library</p>
          <p>© {new Date().getFullYear()} LibLoop</p>
        </div>
      </footer>
    </div>
  )
}
