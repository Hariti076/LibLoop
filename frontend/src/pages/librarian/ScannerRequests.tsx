import { useCallback, useEffect, useState } from 'react'
import api, { type BookCopy, downloadAuthenticated, errMsg } from '@/lib/api'
import { QrScanner } from '@/components/QrScanner'
import { Button, Card, EmptyState, Input, PageHeader, Select, StatusBadge, toast } from '@/components/ui'
import { formatDate } from '@/lib/utils'

export function SmartScanner() {
  const [copy, setCopy] = useState<BookCopy | null>(null)
  const [students, setStudents] = useState<Array<{ id: number; full_name: string; roll_number?: string }>>([])
  const [studentId, setStudentId] = useState('')
  const [action, setAction] = useState<'issue' | 'return'>('issue')

  useEffect(() => {
    api.get('/students').then((r) => setStudents(r.data)).catch(() => undefined)
  }, [])

  const lookup = useCallback(async (value: string) => {
    try {
      const isAcc = value.toUpperCase().startsWith('ACC-') || (!value.includes('LL-') && !value.includes('/scan/'))
      const { data } = await api.get<BookCopy>('/copies/lookup', {
        params: isAcc && !value.includes('LL-') && !value.includes('/scan/')
          ? { accession_number: value }
          : { copy_uid: value },
      })
      setCopy(data)
      toast('Copy found', 'success')
    } catch (e) {
      setCopy(null)
      toast(errMsg(e, 'Copy not found'), 'error')
    }
  }, [])

  async function circulate() {
    if (!copy || !studentId) return toast('Select student and scan a copy', 'error')
    if (!navigator.onLine) return toast('Backend connection required for circulation', 'error')
    try {
      await api.post('/circulation/direct', {
        student_id: Number(studentId),
        copy_uid: copy.copy_uid,
        action,
      })
      toast(`Direct ${action} completed`, 'success')
      lookup(copy.copy_uid)
    } catch (e) { toast(errMsg(e), 'error') }
  }

  return (
    <div>
      <PageHeader title="Smart Scanner" subtitle="Librarian-assisted direct circulation with QR / accession fallback" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <QrScanner onScan={lookup} onManual={lookup} />
        </Card>
        <Card className="space-y-3">
          {copy ? (
            <>
              <div className="font-display text-2xl">{copy.book_title}</div>
              <div className="text-sm text-muted">{copy.book_author}</div>
              <div className="text-sm">Accession {copy.accession_number} · {copy.copy_uid}</div>
              <div className="text-sm">Shelf: Floor {copy.floor} / Rack {copy.rack} / Shelf {copy.shelf}</div>
              <StatusBadge status={copy.status} />
              <Select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                <option value="">Select student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.roll_number})</option>)}
              </Select>
              <Select value={action} onChange={(e) => setAction(e.target.value as 'issue' | 'return')}>
                <option value="issue">Issue</option>
                <option value="return">Return</option>
              </Select>
              <Button className="w-full" onClick={circulate}>Complete circulation</Button>
            </>
          ) : <EmptyState title="Scan a book QR" description="Or enter accession number manually" />}
        </Card>
      </div>
    </div>
  )
}

type RequestRow = {
  id: number
  student_name?: string
  student_roll?: string
  book_title?: string
  accession_number?: string
  request_type: string
  status: string
  created_at: string
}

export function RequestsPage() {
  const [rows, setRows] = useState<RequestRow[]>([])
  async function load() {
    const { data } = await api.get<RequestRow[]>('/circulation/requests', { params: { status: 'pending' } })
    setRows(data)
  }
  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [])

  async function review(id: number, approve: boolean) {
    try {
      await api.post(`/circulation/requests/${id}/review`, { approve })
      toast(approve ? 'Approved' : 'Rejected', 'success')
      load()
    } catch (e) { toast(errMsg(e), 'error') }
  }

  return (
    <div>
      <PageHeader title="Circulation Requests" subtitle="Approve only after physical verification" />
      <Card className="overflow-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-black/[0.02]">
            <tr>
              <th className="p-3">Student</th><th className="p-3">Book</th><th className="p-3">Type</th><th className="p-3">When</th><th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-[var(--border)]">
                <td className="p-3">{r.student_name}<div className="text-xs text-muted">{r.student_roll}</div></td>
                <td className="p-3">{r.book_title}<div className="text-xs text-muted">{r.accession_number}</div></td>
                <td className="p-3"><StatusBadge status={r.request_type} /></td>
                <td className="p-3">{formatDate(r.created_at)}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => review(r.id, true)}>Approve</Button>
                    <Button size="sm" variant="danger" onClick={() => review(r.id, false)}>Reject</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div className="p-8"><EmptyState title="No pending requests" /></div>}
      </Card>
    </div>
  )
}

export function TransactionsPage() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => {
    api.get('/circulation/loans').then((r) => setRows(r.data)).catch((e) => toast(errMsg(e), 'error'))
  }, [])
  return (
    <div>
      <PageHeader title="Transactions" actions={<Button variant="outline" onClick={() => downloadAuthenticated('/export/transactions.csv', 'transactions.csv').catch((e) => toast(errMsg(e), 'error'))}>Export CSV</Button>} />
      <Card className="overflow-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-black/[0.02]">
            <tr><th className="p-3">Receipt</th><th className="p-3">Student</th><th className="p-3">Book</th><th className="p-3">Due</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-[var(--border)]">
                <td className="p-3 font-mono text-xs">{l.receipt_code}</td>
                <td className="p-3">{l.student_name}</td>
                <td className="p-3">{l.book_title}<div className="text-xs text-muted">{l.accession_number}</div></td>
                <td className="p-3">{formatDate(l.due_at)}</td>
                <td className="p-3"><StatusBadge status={l.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export function StudentsPage() {
  const [rows, setRows] = useState<any[]>([])
  const [form, setForm] = useState({ full_name: '', email: '', password: 'Student@123', roll_number: '', department: 'CSE' })
  async function load() { setRows((await api.get('/students')).data) }
  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [])
  return (
    <div>
      <PageHeader title="Students" />
      <Card className="mb-4 grid gap-2 md:grid-cols-5">
        {(['full_name', 'email', 'roll_number', 'department', 'password'] as const).map((k) => (
          <Input key={k} placeholder={k} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
        ))}
        <Button onClick={async () => { try { await api.post('/students', form); toast('Student created', 'success'); load() } catch (e) { toast(errMsg(e), 'error') } }}>Add student</Button>
      </Card>
      <Card className="overflow-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-black/[0.02]">
            <tr><th className="p-3">Name</th><th className="p-3">Roll</th><th className="p-3">Email</th><th className="p-3">Dept</th><th className="p-3">Library ID</th></tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id} className="border-b border-[var(--border)]">
                <td className="p-3">{s.full_name}</td><td className="p-3">{s.roll_number}</td><td className="p-3">{s.email}</td><td className="p-3">{s.department}</td><td className="p-3 font-mono text-xs">{s.library_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
