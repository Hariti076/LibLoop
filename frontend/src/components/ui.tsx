import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
  size?: 'sm' | 'md' | 'lg'
}) {
  const variants = {
    primary: 'bg-gold text-forest hover:bg-[#b89455] active:scale-[0.98] shadow-sm shadow-forest/10',
    secondary: 'bg-forest text-ivory hover:bg-deep active:scale-[0.98]',
    ghost: 'bg-transparent text-forest hover:bg-forest/5 dark:text-ivory dark:hover:bg-white/10',
    danger: 'bg-red-700 text-white hover:bg-red-800',
    outline: 'border border-forest/25 bg-white text-forest hover:border-gold hover:text-deep dark:bg-transparent dark:text-ivory dark:border-white/25 dark:hover:border-gold',
  }
  const sizes = { sm: 'h-9 px-3.5 text-sm', md: 'h-11 px-5', lg: 'h-12 px-7 text-base' }
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-charcoal outline-none focus:ring-2 focus:ring-gold/50 dark:text-ivory',
        className,
      )}
      {...props}
    />
  )
})

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2 text-sm text-charcoal outline-none focus:ring-2 focus:ring-gold/50 dark:text-ivory',
        className,
      )}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-sm text-charcoal outline-none focus:ring-2 focus:ring-gold/50 dark:text-ivory',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-2xl border border-[var(--border)] bg-white p-4 shadow-[0_10px_40px_rgba(18,48,42,0.06)] dark:bg-[var(--card)]', className)}>{children}</div>
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-sage/70 dark:bg-white/10', className)} />
}

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'success' | 'warn' | 'danger' | 'info' }) {
  const tones = {
    default: 'bg-black/5 text-ink dark:bg-white/10 dark:text-ivory',
    success: 'bg-emerald/15 text-forest dark:bg-gold/20 dark:text-ivory',
    warn: 'bg-gold/25 text-[#5C4824] dark:bg-gold/25 dark:text-ivory',
    danger: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
    info: 'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100',
  }
  return <span className={cn('inline-flex rounded-md px-2 py-0.5 text-xs font-semibold', tones[tone])}>{children}</span>
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-heading text-3xl tracking-tight text-forest dark:text-ivory">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  )
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--border)] p-10 text-center">
      <p className="font-display text-xl text-forest dark:text-ivory">{title}</p>
      {description && <p className="mt-2 text-sm text-muted">{description}</p>}
    </div>
  )
}

export function Spinner({ className }: { className?: string }) {
  return <div className={cn('h-5 w-5 animate-spin rounded-full border-2 border-forest border-t-transparent', className)} />
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/40" onClick={onClose} />
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-xl"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="font-display text-xl text-forest dark:text-ivory">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1 hover:bg-black/5" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

type Toast = { id: number; message: string; type: 'success' | 'error' | 'info' }
let pushToast: ((t: Omit<Toast, 'id'>) => void) | null = null

export function toast(message: string, type: Toast['type'] = 'info') {
  pushToast?.({ message, type })
}

export function ToastHost() {
  const [items, setItems] = useState<Toast[]>([])
  useEffect(() => {
    pushToast = (t) => {
      const id = Date.now() + Math.random()
      setItems((prev) => [...prev, { ...t, id }])
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== id)), 3500)
    }
    return () => {
      pushToast = null
    }
  }, [])
  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex w-80 flex-col gap-2">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            className={cn(
              'pointer-events-auto rounded-lg border px-4 py-3 text-sm shadow-lg',
              t.type === 'success' && 'border-gold/40 bg-forest text-ivory',
              t.type === 'error' && 'border-red-300 bg-red-700 text-white',
              t.type === 'info' && 'border-[var(--border)] bg-[var(--card)] text-charcoal dark:text-ivory',
            )}
          >
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

export function BookCover({ title, author, color, className }: { title: string; author: string; color: string; className?: string }) {
  return (
    <div
      className={cn('book-spine flex aspect-[2/3] flex-col justify-between rounded-md p-3 text-white shadow-md', className)}
      style={{ ['--cover' as string]: color }}
    >
      <div className="text-[10px] uppercase tracking-[0.2em] opacity-80">LibLoop</div>
      <div>
        <div className="font-display text-sm leading-tight line-clamp-3">{title}</div>
        <div className="mt-2 text-[11px] opacity-80 line-clamp-1">{author}</div>
      </div>
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, 'success' | 'warn' | 'danger' | 'info' | 'default'> = {
    available: 'success',
    issued: 'info',
    reserved: 'warn',
    archived: 'default',
    pending: 'warn',
    approved: 'success',
    rejected: 'danger',
    active: 'info',
    overdue: 'danger',
    returned: 'success',
    waiting: 'warn',
    ready: 'success',
    paid: 'success',
    waived: 'default',
  }
  return <Badge tone={map[status] || 'default'}>{status}</Badge>
}
