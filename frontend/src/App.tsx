import { Navigate, Route, Routes, useParams, useNavigate } from 'react-router-dom'
import { lazy, Suspense, useEffect } from 'react'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ToastHost } from '@/components/ui'
import { LibrarianLayout, StudentLayout } from '@/components/Layouts'

const Landing = lazy(() => import('@/pages/Landing'))
import { LoginPage, RegisterPage } from '@/pages/Auth'
import Overview from '@/pages/librarian/Overview'
import Inventory from '@/pages/librarian/Inventory'
import QrStudio from '@/pages/librarian/QrStudio'
import { SmartScanner, RequestsPage, TransactionsPage, StudentsPage } from '@/pages/librarian/ScannerRequests'
import { ReservationsAdmin, FinesAdmin, AnalyticsPage, AuditPage, SettingsPage } from '@/pages/librarian/MorePages'
import {
  StudentHome, DiscoverPage, BookDetailPage, StudentScanPage, StudentLoansPage, StudentMorePage,
} from '@/pages/student/StudentPages'

function Protected({ role, children }: { role: 'librarian' | 'student'; children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="grid min-h-screen place-items-center text-muted">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={user.role === 'librarian' ? '/librarian' : '/student'} replace />
  return <>{children}</>
}

function ScanDeepLink() {
  const { copyUid } = useParams()
  const navigate = useNavigate()
  const { user, loading } = useAuth()
  useEffect(() => {
    if (loading) return
    if (!user) {
      navigate(`/login?next=/scan/${copyUid}`)
      return
    }
    navigate(user.role === 'student' ? '/student/scan' : '/librarian/scanner', { state: { copyUid } })
  }, [user, loading, copyUid, navigate])
  return <div className="grid min-h-screen place-items-center">Opening scanner…</div>
}

export default function App() {
  useEffect(() => {
    const theme = localStorage.getItem('libloop_theme')
    if (theme === 'dark') document.documentElement.classList.add('dark')
  }, [])

  return (
    <AuthProvider>
      <ToastHost />
      <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#0C0907] font-display text-2xl text-[#C4A36A]">LibLoop</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/scan/:copyUid" element={<ScanDeepLink />} />

          <Route path="/librarian" element={<Protected role="librarian"><LibrarianLayout /></Protected>}>
            <Route index element={<Overview />} />
            <Route path="scanner" element={<SmartScanner />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="qr-studio" element={<QrStudio />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="reservations" element={<ReservationsAdmin />} />
            <Route path="fines" element={<FinesAdmin />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="/student" element={<Protected role="student"><StudentLayout /></Protected>}>
            <Route index element={<StudentHome />} />
            <Route path="discover" element={<DiscoverPage />} />
            <Route path="books/:id" element={<BookDetailPage />} />
            <Route path="scan" element={<StudentScanPage />} />
            <Route path="loans" element={<StudentLoansPage />} />
            <Route path="more" element={<StudentMorePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  )
}
