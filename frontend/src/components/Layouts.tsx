import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, ScanLine, BookOpen, QrCode, Users, Inbox, Receipt,
  CalendarClock, IndianRupee, BarChart3, ScrollText, Settings, LogOut, Menu, Moon, Sun, WifiOff, ChevronsLeft, ChevronsRight,
  Home, Compass, Scan, BookMarked, MoreHorizontal, Wrench,
} from 'lucide-react'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const librarianNav = [
  { to: '/librarian', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/librarian/inventory', label: 'Book Inventory', icon: BookOpen },
  { to: '/librarian/qr-studio', label: 'QR Management', icon: QrCode },
  { to: '/librarian/students', label: 'Manage Students', icon: Users },
  { to: '/librarian/requests', label: 'Retrieval Records', icon: Inbox },
  { to: '/librarian/transactions', label: 'Return Management', icon: Receipt },
  { to: '/librarian/scanner', label: 'Smart Scanner', icon: ScanLine },
  { to: '/librarian/reservations', label: 'Reservations', icon: CalendarClock },
  { to: '/librarian/fines', label: 'Fines', icon: IndianRupee },
  { to: '/librarian/analytics', label: 'Reports', icon: BarChart3 },
  { to: '/librarian/audit', label: 'Maintenance Log', icon: Wrench },
  { to: '/librarian/settings', label: 'Settings', icon: Settings },
]

const studentNav = [
  { to: '/student', label: 'Home', end: true, icon: Home },
  { to: '/student/discover', label: 'Explore', icon: Compass },
  { to: '/student/scan', label: 'Scan QR', icon: Scan },
  { to: '/student/loans', label: 'My Books', icon: BookMarked },
  { to: '/student/more', label: 'More', icon: MoreHorizontal },
]

function ThemeToggle({ light }: { light?: boolean }) {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  return (
    <button
      className={cn('rounded-lg p-2 transition', light ? 'hover:bg-black/5' : 'hover:bg-white/10')}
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
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className={cn('min-h-screen bg-sage lg:grid', collapsed ? 'lg:grid-cols-[84px_1fr]' : 'lg:grid-cols-[270px_1fr]')}>
      <aside className={cn(
        'fixed inset-y-0 left-0 z-40 bg-forest text-white transition-all duration-300 lg:static',
        collapsed ? 'w-[84px]' : 'w-[270px]',
        open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className={cn('font-extrabold tracking-tight', collapsed ? 'text-sm' : 'text-lg')}>{collapsed ? 'SL' : 'Smart Library'}</div>
          <button className="hidden rounded-lg p-1.5 hover:bg-white/10 lg:inline-flex" onClick={() => setCollapsed((c) => !c)} aria-label="Collapse sidebar">
            {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
          </button>
        </div>
        <nav className="space-y-1 overflow-y-auto p-2" style={{ maxHeight: 'calc(100vh - 4rem)' }}>
          {librarianNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition',
                  isActive ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/8 hover:text-white',
                  collapsed && 'justify-center px-2',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="lib-nav-indicator" className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r bg-pink" />}
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] bg-warm/90 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <button className="rounded-lg p-2 hover:bg-black/5 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div>
              <div className="text-sm font-bold text-forest">{user?.full_name}</div>
              <div className="text-xs text-muted">Administrator · Smart Library</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!online && <span className="flex items-center gap-1 text-xs text-red-600"><WifiOff size={14} /> Offline</span>}
            <ThemeToggle light />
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
    <div className="mx-auto min-h-screen max-w-5xl bg-sage/40 pb-24 md:pb-6">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-warm/95 px-4 backdrop-blur">
        <Link to="/student" className="text-lg font-extrabold text-forest">Smart Library</Link>
        <div className="flex items-center gap-2">
          {!online && <span className="flex items-center gap-1 text-xs text-red-600"><WifiOff size={14} /> Offline</span>}
          <ThemeToggle light />
          <span className="hidden text-sm text-muted sm:inline">{user?.full_name}</span>
          <Button variant="ghost" size="sm" onClick={() => { logout(); navigate('/') }} aria-label="Logout"><LogOut size={16} /></Button>
        </div>
      </header>
      <nav className="hidden gap-1 border-b border-[var(--border)] bg-warm px-3 py-2 md:flex">
        {studentNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => cn('relative rounded-full px-3 py-2 text-sm font-medium transition', isActive ? 'text-forest' : 'text-muted hover:text-forest')}
          >
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="stu-nav" className="absolute inset-0 rounded-full bg-white shadow-sm" />}
                {isActive && <motion.span layoutId="stu-nav-dot" className="absolute inset-x-4 -bottom-0.5 h-0.5 rounded-full bg-pink" />}
                <span className="relative z-10 flex items-center gap-2"><item.icon size={15} />{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <main className="p-4 md:p-6"><Outlet /></main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-white/95 backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {studentNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn('flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium', isActive ? 'text-pink' : 'text-muted')}
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
