import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import api, { type Book, type BookCopy, errMsg } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { QrScanner } from '@/components/QrScanner'
import { Badge, BookCover, Button, Card, EmptyState, Input, PageHeader, StatusBadge, toast } from '@/components/ui'
import { AuthImage } from '@/components/AuthImage'
import { formatCurrency, formatDate } from '@/lib/utils'

export function StudentHome() {
  const { user } = useAuth()
  const [loans, setLoans] = useState<any[]>([])
  const [notes, setNotes] = useState<any[]>([])
  const [recs, setRecs] = useState<any[]>([])
  useEffect(() => {
    Promise.all([
      api.get('/circulation/loans', { params: { mine: true, active_only: true } }),
      api.get('/notifications'),
      api.get('/recommendations'),
    ]).then(([l, n, r]) => {
      setLoans(l.data)
      setNotes(n.data.slice(0, 5))
      setRecs(r.data)
    }).catch((e) => toast(errMsg(e), 'error'))
  }, [])

  return (
    <div>
      <PageHeader title={`Hello, ${user?.full_name?.split(' ')[0]}`} subtitle="Scan. Borrow. Return. Repeat." />
      <div className="grid gap-4 md:grid-cols-[1.2fr_.8fr]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden bg-forest p-0 text-ivory">
            <div className="bg-[radial-gradient(ellipse_at_top_right,rgba(196,163,106,.28),transparent_50%)] p-5">
              <div className="text-xs font-bold uppercase tracking-[0.24em] text-gold">Digital Library ID</div>
              <div className="mt-2 text-3xl font-extrabold text-ivory">{user?.full_name}</div>
              <div className="mt-1 text-sm text-[#E8E4D8]">{user?.roll_number} · {user?.department}</div>
              <AuthImage src="/api/me/library-id-qr.png" alt="Library ID QR" className="mt-5 h-36 w-36 rounded-xl bg-white p-2 shadow-lg" />
              <div className="mt-3 font-mono text-xs tracking-wide">{user?.library_id}</div>
            </div>
          </Card>
        </motion.div>
        <Card>
          <h2 className="font-display text-xl">Active loans</h2>
          <div className="mt-3 space-y-3">
            {loans.map((l) => {
              const total = 14
              const left = typeof l.days_remaining === 'number' ? l.days_remaining : 0
              const pct = Math.max(0, Math.min(100, ((total - Math.min(total, Math.max(0, total - left))) / total) * 100))
              const progress = l.is_overdue ? 100 : Math.max(8, 100 - (left / total) * 100)
              return (
                <div key={l.id} className="rounded-xl border border-[var(--border)] p-3">
                  <div className="font-medium">{l.book_title}</div>
                  <div className="text-xs text-muted">Due {formatDate(l.due_at)} · {l.days_remaining}d left</div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sage/80 dark:bg-white/10">
                    <div className={`h-full rounded-full ${l.is_overdue ? 'bg-red-600' : 'bg-forest'}`} style={{ width: `${progress}%` }} />
                  </div>
                  <div className="mt-2"><StatusBadge status={l.is_overdue ? 'overdue' : l.status} /></div>
                  <span className="sr-only">{pct}</span>
                </div>
              )
            })}
            {!loans.length && <EmptyState title="No active loans" />}
          </div>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Notifications</h2>
          <div className="mt-3 space-y-2">
            {notes.map((n) => (
              <div key={n.id} className="rounded-lg bg-black/[0.03] p-3 text-sm dark:bg-white/5">
                <div className="font-medium">{n.title}</div>
                <div className="text-muted">{n.message}</div>
              </div>
            ))}
            {!notes.length && <p className="text-sm text-muted">No notifications</p>}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Recommended for you</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {recs.map((b) => (
              <Link key={b.id} to={`/student/books/${b.id}`} className="block">
                <BookCover title={b.title} author={b.author} color={b.cover_color} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function DiscoverPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [q, setQ] = useState('')
  async function load() {
    const { data } = await api.get<Book[]>('/books', { params: { q: q || undefined } })
    setBooks(data)
  }
  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [])
  return (
    <div>
      <PageHeader title="Discover" subtitle="Search availability and shelf location" />
      <div className="mb-4 flex gap-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search books" />
        <Button onClick={() => load()}>Search</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {books.map((b, i) => (
          <motion.div key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}>
            <Link to={`/student/books/${b.id}`}>
              <Card className="flex gap-3 transition hover:-translate-y-0.5 hover:border-forest/30">
                <BookCover title={b.title} author={b.author} color={b.cover_color} className="w-16 transition group-hover:scale-[1.02]" />
                <div>
                  <div className="font-display text-lg">{b.title}</div>
                  <div className="text-sm text-muted">{b.author}</div>
                  <div className="mt-2 flex gap-2">
                    <Badge tone={b.available_copies ? 'success' : 'warn'}>{b.available_copies ? 'Available' : 'Unavailable'}</Badge>
                    <Badge>{b.category}</Badge>
                  </div>
                </div>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

export function BookDetailPage() {
  const { id } = useParams()
  const [book, setBook] = useState<any>(null)
  useEffect(() => {
    api.get(`/books/${id}`).then((r) => setBook(r.data)).catch((e) => toast(errMsg(e), 'error'))
  }, [id])
  if (!book) return null
  return (
    <div>
      <PageHeader title={book.title} subtitle={book.author} />
      <Card className="flex flex-col gap-4 sm:flex-row">
        <BookCover title={book.title} author={book.author} color={book.cover_color} className="w-32" />
        <div className="space-y-2">
          <p className="text-sm text-muted">{book.description}</p>
          <div className="flex flex-wrap gap-2">
            <Badge>{book.department}</Badge>
            <Badge tone="success">{book.available_copies} available</Badge>
          </div>
          {!book.available_copies && (
            <Button onClick={async () => {
              try { await api.post('/reservations', { book_id: book.id }); toast('Reservation placed', 'success') }
              catch (e) { toast(errMsg(e), 'error') }
            }}>Reserve title</Button>
          )}
          <div className="pt-2">
            <h3 className="font-medium">Copies & shelf locator</h3>
            {(book.copies || []).map((c: BookCopy) => (
              <div key={c.id} className="mt-2 flex items-center justify-between rounded-lg border border-[var(--border)] p-2 text-sm">
                <div>{c.accession_number} · Floor {c.floor} / Rack {c.rack} / Shelf {c.shelf}</div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}

export function StudentScanPage() {
  const [copy, setCopy] = useState<BookCopy | null>(null)
  const { online } = useAuth()
  const location = useLocation()
  const lookup = useCallback(async (value: string) => {
    try {
      const params = value.toUpperCase().startsWith('ACC-') || (!value.includes('LL-') && !value.includes('/scan/'))
        ? { accession_number: value.replace(/^.*ACC-/, 'ACC-').includes('ACC-') ? (value.match(/ACC-[\w-]+/i)?.[0] || value) : value }
        : { copy_uid: value }
      // smarter parse for URL payloads
      let finalParams: Record<string, string> = params as any
      if (value.includes('/scan/')) finalParams = { copy_uid: value.split('/scan/').pop() || value }
      else if (value.startsWith('LL-')) finalParams = { copy_uid: value }
      else if (/ACC-/i.test(value)) finalParams = { accession_number: value.match(/ACC-[\w-]+/i)![0] }
      const { data } = await api.get<BookCopy>('/copies/lookup', { params: finalParams })
      setCopy(data)
    } catch (e) { toast(errMsg(e), 'error'); setCopy(null) }
  }, [])

  useEffect(() => {
    const uid = (location.state as { copyUid?: string } | null)?.copyUid
    if (uid) lookup(uid)
  }, [location.state, lookup])

  async function request(type: 'issue' | 'return' | 'renewal') {
    if (!online) return toast('Cannot borrow/return offline — backend required', 'error')
    if (!copy) return
    try {
      await api.post('/circulation/requests', { copy_uid: copy.copy_uid, request_type: type })
      toast(`${type} request submitted — awaiting librarian approval`, 'success')
    } catch (e) { toast(errMsg(e), 'error') }
  }

  return (
    <div>
      <PageHeader title="Scan book" subtitle="Scanning never auto-returns a book" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card><QrScanner onScan={lookup} onManual={lookup} /></Card>
        <Card>
          {copy ? (
            <div className="space-y-3">
              <div className="font-display text-2xl">{copy.book_title}</div>
              <div className="text-sm text-muted">{copy.book_author}</div>
              <div className="text-sm">Accession {copy.accession_number}</div>
              <div className="text-sm">Shelf: Floor {copy.floor} / Rack {copy.rack} / Shelf {copy.shelf}</div>
              <StatusBadge status={copy.status} />
              <div className="flex flex-col gap-2 pt-2">
                <Button onClick={() => request('issue')} disabled={copy.status !== 'available'}>Request borrow</Button>
                <Button variant="secondary" onClick={() => request('return')}>Request return</Button>
                <Button variant="outline" onClick={() => request('renewal')}>Request renewal</Button>
              </div>
            </div>
          ) : <EmptyState title="Scan a LibLoop QR" description="Camera, image upload, or accession entry" />}
        </Card>
      </div>
    </div>
  )
}

export function StudentLoansPage() {
  const [loans, setLoans] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  useEffect(() => {
    Promise.all([
      api.get('/circulation/loans', { params: { mine: true } }),
      api.get('/circulation/requests', { params: { mine: true } }),
    ]).then(([l, r]) => { setLoans(l.data); setRequests(r.data) })
  }, [])
  return (
    <div>
      <PageHeader title="My loans & requests" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Borrowing history</h2>
          <div className="mt-3 space-y-2">
            {loans.map((l) => (
              <div key={l.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
                <div className="font-medium">{l.book_title}</div>
                <div className="text-muted">Due {formatDate(l.due_at)} · Receipt {l.receipt_code}</div>
                <StatusBadge status={l.status} />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Request status</h2>
          <div className="mt-3 space-y-2">
            {requests.map((r) => (
              <div key={r.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
                <div className="font-medium">{r.book_title}</div>
                <div className="text-muted">{r.request_type} · {formatDate(r.created_at)}</div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function StudentMorePage() {
  const [reservations, setReservations] = useState<any[]>([])
  const [fines, setFines] = useState<any[]>([])
  useEffect(() => {
    Promise.all([api.get('/reservations'), api.get('/fines')]).then(([r, f]) => {
      setReservations(r.data); setFines(f.data)
    })
  }, [])
  return (
    <div>
      <PageHeader title="More" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Reservations</h2>
          <div className="mt-3 space-y-2">
            {reservations.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-sm">
                <div>
                  <div className="font-medium">{r.book_title}</div>
                  <div className="text-muted">Queue #{r.queue_position}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={r.status} />
                  {(r.status === 'waiting' || r.status === 'ready') && (
                    <Button size="sm" variant="outline" onClick={async () => {
                      await api.post(`/reservations/${r.id}/cancel`)
                      setReservations((prev) => prev.map((x) => x.id === r.id ? { ...x, status: 'cancelled' } : x))
                    }}>Cancel</Button>
                  )}
                </div>
              </div>
            ))}
            {!reservations.length && <EmptyState title="No reservations" />}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Fines</h2>
          <div className="mt-3 space-y-2">
            {fines.map((f) => (
              <div key={f.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
                <div className="font-medium">{f.book_title}</div>
                <div>{formatCurrency(f.amount)} · {f.days_overdue} days</div>
                <StatusBadge status={f.status} />
              </div>
            ))}
            {!fines.length && <EmptyState title="No fines" />}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function ScanRoutePage() {
  const { copyUid } = useParams()
  useEffect(() => {
    if (copyUid) {
      // redirect flow handled by StudentScanPage when navigated with state; keep simple lookup page
    }
  }, [copyUid])
  return (
    <div className="p-6">
      <p className="text-sm text-muted">Opening copy {copyUid}…</p>
      <Link to="/student/scan" className="text-forest underline">Go to scanner</Link>
    </div>
  )
}
