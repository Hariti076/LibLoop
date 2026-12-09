import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth, errMsg } from '@/context/AuthContext'
import { Button, Card, Input, toast } from '@/components/ui'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('role') === 'librarian' ? 'admin@libloop.demo' : 'student@libloop.demo')
  const [password, setPassword] = useState(params.get('role') === 'librarian' ? 'LibLoop@123' : 'Student@123')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast('Signed in successfully', 'success')
      navigate(user.role === 'librarian' ? '/librarian' : '/student')
    } catch (err) {
      toast(errMsg(err, 'Login failed'), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Sign in to LibLoop" subtitle="Development demo credentials are prefilled. Do not use in production.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm">Email</label>
          <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </div>
        <div>
          <label className="mb-1 block text-sm">Password</label>
          <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </div>
        <Button className="w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        New student? <Link className="text-forest underline" to="/register">Register</Link>
      </p>
      <div className="mt-4 rounded-lg bg-forest/5 p-3 text-xs text-muted">
        Librarian: admin@libloop.demo / LibLoop@123<br />
        Student: student@libloop.demo / Student@123
      </div>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    roll_number: '',
    department: 'CSE',
  })
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      toast('Registration successful — please sign in', 'success')
      navigate('/login?role=student')
    } catch (err) {
      toast(errMsg(err, 'Registration failed'), 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Student registration" subtitle="Librarian accounts cannot self-register.">
      <form onSubmit={onSubmit} className="space-y-3">
        {([
          ['full_name', 'Full name'],
          ['email', 'Email'],
          ['roll_number', 'Roll number'],
          ['department', 'Department'],
          ['password', 'Password'],
        ] as const).map(([k, label]) => (
          <div key={k}>
            <label className="mb-1 block text-sm">{label}</label>
            <Input
              type={k === 'password' ? 'password' : k === 'email' ? 'email' : 'text'}
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              required
            />
          </div>
        ))}
        <Button className="w-full" disabled={loading}>{loading ? 'Creating…' : 'Create account'}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Already registered? <Link className="text-forest underline" to="/login">Sign in</Link>
      </p>
    </AuthShell>
  )
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center paper-grain p-4">
      <Card className="w-full max-w-md border-forest/10 p-7">
        <Link to="/" className="font-display text-2xl text-forest">LibLoop</Link>
        <h1 className="mt-5 font-display text-3xl tracking-tight text-forest">{title}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </Card>
    </div>
  )
}
