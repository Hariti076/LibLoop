import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import api, { errMsg } from '@/lib/api'
import { Card, PageHeader, Skeleton, StatusBadge, toast } from '@/components/ui'
import { formatCurrency, formatDate } from '@/lib/utils'

type Overview = {
  total_copies: number
  available_copies: number
  issued_copies: number
  overdue_books: number
  pending_requests: number
  active_students: number
  outstanding_fines: number
  total_books: number
  recent_transactions: Array<{
    id: number
    book_title?: string
    student_name?: string
    status: string
    issued_at: string
    receipt_code: string
  }>
  weekly_circulation: Array<{ date: string; issues: number; returns: number }>
}

export default function Overview() {
  const [data, setData] = useState<Overview | null>(null)

  useEffect(() => {
    api.get<Overview>('/overview').then((r) => setData(r.data)).catch((e) => toast(errMsg(e), 'error'))
  }, [])

  if (!data) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <Card key={i}><Skeleton className="h-3 w-20" /><Skeleton className="mt-4 h-8 w-16" /></Card>)}
      </div>
    )
  }

  const stats = [
    ['Physical copies', data.total_copies],
    ['Available', data.available_copies],
    ['Issued', data.issued_copies],
    ['Overdue', data.overdue_books],
    ['Pending requests', data.pending_requests],
    ['Active students', data.active_students],
    ['Titles', data.total_books],
    ['Outstanding fines', formatCurrency(data.outstanding_fines)],
  ]

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Live statistics from LibLoop · PVPSIT Central Library (demo)" actions={<Link to="/librarian/requests" className="text-sm font-semibold text-deep hover:text-forest">Review retrievals</Link>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value], i) => (
          <motion.div key={String(label)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Card className="transition hover:-translate-y-0.5 hover:border-forest/20">
              <div className="text-xs uppercase tracking-[0.14em] text-muted">{label}</div>
              <div className="mt-2 text-3xl font-extrabold text-forest dark:text-warm">{value}</div>
            </Card>
          </motion.div>
        ))}
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <h2 className="font-display text-xl">Weekly circulation</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekly_circulation}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E1D8" />
                <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} fontSize={12} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar dataKey="issues" fill="#123D32" radius={[4, 4, 0, 0]} />
                <Bar dataKey="returns" fill="#D4A853" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="font-display text-xl">Recent transactions</h2>
          <div className="mt-4 space-y-3">
            {data.recent_transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3 last:border-0">
                <div>
                  <div className="font-medium">{t.book_title}</div>
                  <div className="text-xs text-muted">{t.student_name} · {formatDate(t.issued_at)} · {t.receipt_code}</div>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
