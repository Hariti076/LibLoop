import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth, errMsg } from '@/context/AuthContext'
import { Button, Input, toast } from '@/components/ui'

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
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to LibLoop. Demo credentials are prefilled for development only."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-deep">Email</label>
          <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-deep">Password</label>
          <Input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </div>
        <Button className="w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        New student? <Link className="font-semibold text-deep hover:text-forest" to="/register">Create account</Link>
      </p>
      <div className="mt-4 rounded-2xl bg-sage/70 p-3 text-xs text-muted">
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
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.password !== confirm) {
      toast('Passwords do not match', 'error')
      return
    }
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
    <AuthShell title="Create student account" subtitle="Librarian accounts cannot self-register.">
      <form onSubmit={onSubmit} className="space-y-3">
        {([
          ['full_name', 'Full name'],
          ['roll_number', 'Student / Roll ID'],
          ['email', 'Email'],
          ['department', 'Department'],
          ['password', 'Password'],
        ] as const).map(([k, label]) => (
          <div key={k}>
            <label className="mb-1 block text-sm font-medium text-deep">{label}</label>
            <Input
              type={k === 'password' ? 'password' : k === 'email' ? 'email' : 'text'}
              value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })}
              required
            />
          </div>
        ))}
        <div>
          <label className="mb-1 block text-sm font-medium text-deep">Confirm password</label>
          <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        <Button className="w-full" disabled={loading}>{loading ? 'Creating…' : 'Create account'}</Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Already registered? <Link className="font-semibold text-deep hover:text-forest" to="/login">Sign in</Link>
      </p>
    </AuthShell>
  )
}

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="/images/library-auth.jpg" alt="Library interior" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/50 to-forest/20" />
        <div className="absolute bottom-10 left-10 right-10 text-ivory">
          <div className="text-3xl font-extrabold text-ivory">LibLoop</div>
          <p className="mt-2 max-w-md text-[#E8E4D8]">Discover. Explore. Retrieve. — QR circulation with human verification.</p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-warm p-6">
        <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-[0_20px_60px_rgba(18,48,42,0.08)]">
          <Link to="/" className="text-xl font-extrabold text-forest">LibLoop</Link>
          <h1 className="mt-5 text-3xl font-extrabold text-forest">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}
