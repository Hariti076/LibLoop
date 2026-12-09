import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api, { downloadAuthenticated, errMsg } from '@/lib/api'
import { Button, Card, EmptyState, Input, PageHeader, StatusBadge, toast } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'

const COLORS = ['#123D32', '#10B981', '#D4A853', '#18212B', '#0F766E', '#4A3728']

export function ReservationsAdmin() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { api.get('/reservations').then((r) => setRows(r.data)).catch((e) => toast(errMsg(e), 'error')) }, [])
  return (
    <div>
      <PageHeader title="Reservations" subtitle="FIFO queue across unavailable titles" />
      <Card className="overflow-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-black/[0.02]">
            <tr><th className="p-3">Book</th><th className="p-3">Student</th><th className="p-3">Queue</th><th className="p-3">Status</th><th className="p-3">Created</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-[var(--border)]">
                <td className="p-3">{r.book_title}</td>
                <td className="p-3">{r.student_name}</td>
                <td className="p-3">{r.queue_position}</td>
                <td className="p-3"><StatusBadge status={r.status} /></td>
                <td className="p-3">{formatDate(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <div className="p-8"><EmptyState title="No reservations" /></div>}
      </Card>
    </div>
  )
}

export function FinesAdmin() {
  const [rows, setRows] = useState<any[]>([])
  async function load() { setRows((await api.get('/fines')).data) }
  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [])
  async function update(id: number, status: string) {
    try { await api.patch(`/fines/${id}`, { status }); toast(`Fine ${status}`, 'success'); load() } catch (e) { toast(errMsg(e), 'error') }
  }
  return (
    <div>
      <PageHeader title="Fines" />
      <Card className="overflow-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-black/[0.02]">
            <tr><th className="p-3">Student</th><th className="p-3">Book</th><th className="p-3">Amount</th><th className="p-3">Days</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody>
            {rows.map((f) => (
              <tr key={f.id} className="border-b border-[var(--border)]">
                <td className="p-3">{f.student_name}</td>
                <td className="p-3">{f.book_title}</td>
                <td className="p-3">{formatCurrency(f.amount)}</td>
                <td className="p-3">{f.days_overdue}</td>
                <td className="p-3"><StatusBadge status={f.status} /></td>
                <td className="p-3">
                  {f.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => update(f.id, 'paid')}>Mark paid</Button>
                      <Button size="sm" variant="outline" onClick={() => update(f.id, 'waived')}>Waive</Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export function AnalyticsPage() {
  const [data, setData] = useState<any>(null)
  useEffect(() => { api.get('/analytics').then((r) => setData(r.data)).catch((e) => toast(errMsg(e), 'error')) }, [])
  if (!data) return null
  return (
    <div>
      <PageHeader title="Analytics" subtitle="Derived from live SQLite records" actions={<Button variant="outline" onClick={() => downloadAuthenticated('/copies/export/inventory.csv', 'inventory.csv').catch((e) => toast(errMsg(e), 'error'))}>Export inventory</Button>} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Daily circulation (14d)</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily_circulation}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(v: string) => v.slice(5)} fontSize={11} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="issues" fill="#123D32" />
                <Bar dataKey="returns" fill="#D4A853" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Category popularity</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.category_popularity} dataKey="count" nameKey="category" outerRadius={90} label>
                  {data.category_popularity.map((_: unknown, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Most borrowed</h2>
          <div className="mt-3 space-y-2">
            {data.most_borrowed.map((b: any) => (
              <div key={b.title} className="flex justify-between text-sm"><span>{b.title}</span><span className="font-semibold">{b.count}</span></div>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Utilization & fines</h2>
          <div className="mt-3 space-y-2 text-sm">
            <div>Utilization: <strong>{data.inventory_utilization.utilization_pct}%</strong></div>
            <div>Issues vs returns: {data.issue_vs_return.issues} / {data.issue_vs_return.returns}</div>
            <div>Pending fines: {formatCurrency(data.fine_summary.pending_amount)}</div>
            <div>Paid fines: {formatCurrency(data.fine_summary.paid_amount)}</div>
            <div className="pt-2 font-medium">Department borrowing</div>
            {data.department_borrowing.map((d: any) => (
              <div key={d.department} className="flex justify-between"><span>{d.department}</span><span>{d.count}</span></div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

export function AuditPage() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { api.get('/audit-logs').then((r) => setRows(r.data)).catch((e) => toast(errMsg(e), 'error')) }, [])
  return (
    <div>
      <PageHeader title="Audit Logs" />
      <Card className="overflow-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-black/[0.02]">
            <tr><th className="p-3">When</th><th className="p-3">Actor</th><th className="p-3">Action</th><th className="p-3">Entity</th><th className="p-3">Details</th></tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-b border-[var(--border)]">
                <td className="p-3 whitespace-nowrap">{formatDate(l.created_at)}</td>
                <td className="p-3">{l.actor_name || '—'}</td>
                <td className="p-3">{l.action}</td>
                <td className="p-3">{l.entity_type} {l.entity_id || ''}</td>
                <td className="p-3 text-muted">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export function SettingsPage() {
  const [form, setForm] = useState<any>(null)
  useEffect(() => { api.get('/settings').then((r) => setForm(r.data)).catch((e) => toast(errMsg(e), 'error')) }, [])
  if (!form) return null
  return (
    <div>
      <PageHeader title="Settings" subtitle="Circulation rules for this library instance" />
      <Card className="max-w-xl space-y-3">
        {([
          ['library_name', 'Library name'],
          ['max_active_loans', 'Max active loans'],
          ['borrowing_days', 'Borrowing days'],
          ['fine_per_day', 'Fine per day (₹)'],
          ['reservation_window_hours', 'Reservation window (hours)'],
          ['max_renewals', 'Max renewals'],
        ] as const).map(([k, label]) => (
          <div key={k}>
            <label className="mb-1 block text-sm">{label}</label>
            <Input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          </div>
        ))}
        <Button onClick={async () => {
          try {
            await api.patch('/settings', {
              ...form,
              max_active_loans: Number(form.max_active_loans),
              borrowing_days: Number(form.borrowing_days),
              fine_per_day: Number(form.fine_per_day),
              reservation_window_hours: Number(form.reservation_window_hours),
              max_renewals: Number(form.max_renewals),
            })
            toast('Settings saved', 'success')
          } catch (e) { toast(errMsg(e), 'error') }
        }}>Save settings</Button>
      </Card>
    </div>
  )
}
