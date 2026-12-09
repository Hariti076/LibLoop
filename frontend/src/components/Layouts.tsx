import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ScanLine, BookOpen, QrCode, Users, Inbox, Receipt,
  CalendarClock, IndianRupee, BarChart3, ScrollText, Settings, LogOut, Menu, Moon, Sun, WifiOff
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const librarianNav = [
  { to: '/librarian', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/librarian/scanner', label: 'Smart Scanner', icon: ScanLine },
  { to: '/librarian/inventory', label: 'Book Inventory', icon: BookOpen },
  { to: '/librarian/qr-studio', label: 'QR Studio', icon: QrCode },
  { to: '/librarian/students', label: 'Students', icon: Users },
  { to: '/librarian/requests', label: 'Circulation Requests', icon: Inbox },
  { to: '/librarian/transactions', label: 'Transactions', icon: Receipt },
  { to: '/librarian/reservations', label: 'Reservations', icon: CalendarClock },
  { to: '/librarian/fines', label: 'Fines', icon: IndianRupee },
  { to: '/librarian/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/librarian/audit', label: 'Audit Logs', icon: ScrollText },
  { to: '/librarian/settings', label: 'Settings', icon: Settings },
]

const studentNav = [
  { to: '/student', label: 'Home', end: true },
  { to: '/student/discover', label: 'Discover' },
  { to: '/student/scan', label: 'Scan' },
  { to: '/student/loans', label: 'Loans' },
  { to: '/student/more', label: 'More' },
]

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  return (
    <button
      className="rounded-lg p-2 hover:bg-white/10"
      onClick={() => {
        document.documentElement.classList.toggle('dark')
        setDark((d) => !d)
        localStorage.setItem('libloop_theme', dark ? 'light' : 'dark')
      }}
      aria-label="Toggle theme"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

export function LibrarianLayout() {
  const { user, logout, online } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className={cn('fixed inset-y-0 left-0 z-40 w-64 bg-[var(--sidebar)] text-ivory transition lg:static', open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <div className="font-display text-2xl">LibLoop</div>
        </div>
        <nav className="space-y-1 p-3">
          {librarianNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition', isActive ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white')
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/90 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <button className="rounded-lg p-2 hover:bg-black/5 lg:hidden" onClick={() => setOpen(true)}><Menu size={20} /></button>
            <div>
              <div className="text-sm font-semibold">{user?.full_name}</div>
              <div className="text-xs text-muted">Librarian · PVPSIT Central Library</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!online && <span className="flex items-center gap-1 text-xs text-red-600"><WifiOff size={14} /> Offline</span>}
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={() => { logout(); navigate('/') }}><LogOut size={16} /> Logout</Button>
          </div>
        </header>
        <main className="p-4 md:p-6"><Outlet /></main>
      </div>
    </div>
  )
}

export function StudentLayout() {
  const { user, logout, online } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="mx-auto min-h-screen max-w-5xl pb-20 md:pb-6">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/90 px-4 backdrop-blur">
        <Link to="/student" className="font-display text-xl text-forest dark:text-emerald">LibLoop</Link>
        <div className="flex items-center gap-2">
          {!online && <span className="flex items-center gap-1 text-xs text-red-600"><WifiOff size={14} /> Offline</span>}
          <ThemeToggle />
          <span className="hidden text-sm text-muted sm:inline">{user?.full_name}</span>
          <Button variant="ghost" size="sm" onClick={() => { logout(); navigate('/') }}><LogOut size={16} /></Button>
        </div>
      </header>
      <nav className="hidden gap-2 border-b border-[var(--border)] px-4 py-2 md:flex">
        {studentNav.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn('rounded-lg px-3 py-2 text-sm', isActive ? 'bg-forest text-ivory' : 'hover:bg-black/5')}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="p-4 md:p-6"><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--card)] md:hidden">
        <div className="grid grid-cols-5">
          {studentNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn('flex flex-col items-center gap-1 py-2 text-[11px]', isActive ? 'text-forest dark:text-emerald' : 'text-muted')}
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
