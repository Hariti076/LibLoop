import { useEffect, useState, type FormEvent } from 'react'
import api, { type Book, type BookCopy, errMsg } from '@/lib/api'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Select, StatusBadge, Textarea, toast } from '@/components/ui'
import { BookCover } from '@/components/ui'

export default function Inventory() {
  const [books, setBooks] = useState<Book[]>([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState<Book | null>(null)
  const [detail, setDetail] = useState<(Book & { copies: BookCopy[] }) | null>(null)
  const [form, setForm] = useState({ title: '', author: '', isbn: '', category: 'Computer Science', department: 'CSE', publisher: '', description: '' })
  const [copyForm, setCopyForm] = useState({ accession_number: '', floor: '1', rack: 'A', shelf: '1', condition: 'Good' })

  async function load() {
    const { data } = await api.get<Book[]>('/books', { params: { q: q || undefined } })
    setBooks(data)
  }

  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [])

  async function createBook(e: FormEvent) {
    e.preventDefault()
    try {
      await api.post('/books', form)
      toast('Book title registered', 'success')
      setOpen(false)
      load()
    } catch (err) { toast(errMsg(err), 'error') }
  }

  async function addCopy(e: FormEvent) {
    e.preventDefault()
    if (!copyOpen) return
    try {
      const { data } = await api.post<BookCopy>('/copies', { ...copyForm, book_id: copyOpen.id })
      toast(`Copy created · QR ${data.copy_uid}`, 'success')
      setCopyOpen(null)
      load()
      if (detail?.id === copyOpen.id) openDetail(copyOpen.id)
    } catch (err) { toast(errMsg(err), 'error') }
  }

  async function openDetail(id: number) {
    const { data } = await api.get(`/books/${id}`)
    setDetail(data)
  }

  return (
    <div>
      <PageHeader
        title="Book Inventory"
        subtitle="Titles and physical copies — register books that never had QR codes"
        actions={
          <div className="flex gap-2">
            <Input placeholder="Search title, author, ISBN" value={q} onChange={(e) => setQ(e.target.value)} className="w-56" />
            <Button variant="outline" onClick={() => load()}>Search</Button>
            <Button onClick={() => setOpen(true)}>Add title</Button>
          </div>
        }
      />
      {!books.length ? <EmptyState title="No books found" /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {books.map((b) => (
            <Card key={b.id} className="flex gap-4">
              <BookCover title={b.title} author={b.author} color={b.cover_color} className="w-20 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="font-display text-lg leading-tight">{b.title}</div>
                <div className="text-sm text-muted">{b.author}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge>{b.department}</Badge>
                  <Badge tone="success">{b.available_copies}/{b.total_copies} available</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => openDetail(b.id)}>Details</Button>
                  <Button size="sm" onClick={() => { setCopyOpen(b); setCopyForm({ ...copyForm, accession_number: `ACC-${Date.now().toString().slice(-6)}` }) }}>Add copy + QR</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Register book title">
        <form className="space-y-3" onSubmit={createBook}>
          {(['title', 'author', 'isbn', 'category', 'department', 'publisher'] as const).map((k) => (
            <Input key={k} placeholder={k} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} required={k === 'title' || k === 'author' || k === 'category' || k === 'department'} />
          ))}
          <Textarea placeholder="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button type="submit" className="w-full">Save title</Button>
        </form>
      </Modal>

      <Modal open={!!copyOpen} onClose={() => setCopyOpen(null)} title={`Register physical copy${copyOpen ? ` — ${copyOpen.title}` : ''}`}>
        <form className="space-y-3" onSubmit={addCopy}>
          <Input placeholder="Accession number" value={copyForm.accession_number} onChange={(e) => setCopyForm({ ...copyForm, accession_number: e.target.value })} required />
          <div className="grid grid-cols-3 gap-2">
            <Input placeholder="Floor" value={copyForm.floor} onChange={(e) => setCopyForm({ ...copyForm, floor: e.target.value })} />
            <Input placeholder="Rack" value={copyForm.rack} onChange={(e) => setCopyForm({ ...copyForm, rack: e.target.value })} />
            <Input placeholder="Shelf" value={copyForm.shelf} onChange={(e) => setCopyForm({ ...copyForm, shelf: e.target.value })} />
          </div>
          <Select value={copyForm.condition} onChange={(e) => setCopyForm({ ...copyForm, condition: e.target.value })}>
            <option>Good</option><option>Fair</option><option>Damaged</option>
          </Select>
          <Button type="submit" className="w-full">Generate unique QR identity</Button>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.title || 'Book'}>
        {detail && (
          <div className="space-y-3">
            <p className="text-sm text-muted">{detail.author} · {detail.isbn || 'No ISBN'}</p>
            <p className="text-sm">{detail.description}</p>
            {(detail.copies || []).map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-sm">
                <div>
                  <div className="font-medium">{c.accession_number}</div>
                  <div className="text-xs text-muted">{c.copy_uid} · Floor {c.floor} / Rack {c.rack} / Shelf {c.shelf}</div>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}
