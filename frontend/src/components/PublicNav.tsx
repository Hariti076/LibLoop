import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

const links = [
  { href: '/', label: 'Home', end: true },
  { href: '/#explore', label: 'Explore Books' },
  { href: '/#categories', label: 'Categories' },
  { href: '/#how', label: 'How It Works' },
  { href: '/#maintenance', label: 'Maintenance' },
  { href: '/#about', label: 'About' },
]

export function PublicNav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={cn(
      'fixed inset-x-0 top-0 z-50 transition duration-300',
      scrolled ? 'bg-forest/95 shadow-lg shadow-forest/20 backdrop-blur' : 'bg-forest',
    )}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <Link to="/" className="font-display text-xl font-800 tracking-tight text-white md:text-2xl" style={{ fontWeight: 800 }}>
          Smart Library
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="group relative rounded-full px-3 py-2 text-sm font-medium text-white/85 transition hover:text-white"
            >
              {l.label}
              <span className="absolute inset-x-3 -bottom-0.5 h-0.5 origin-left scale-x-0 rounded-full bg-pink transition group-hover:scale-x-100" />
            </a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <Link to="/login"><Button size="sm" variant="outline" className="border-white/30 bg-transparent text-white hover:border-pink hover:bg-pink hover:text-white">Login</Button></Link>
          <Link to="/register"><Button size="sm">Sign Up</Button></Link>
        </div>
        <button className="rounded-lg p-2 text-white lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="border-t border-white/10 bg-forest px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <a key={l.label} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-white/90 hover:bg-white/10">{l.label}</a>
            ))}
            <div className="mt-3 flex gap-2">
              <Link to="/login" className="flex-1" onClick={() => setOpen(false)}><Button className="w-full" variant="outline">Login</Button></Link>
              <Link to="/register" className="flex-1" onClick={() => setOpen(false)}><Button className="w-full">Sign Up</Button></Link>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
