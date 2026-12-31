
import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, LockKeyhole } from 'lucide-react'

import { useAuth } from '../auth/useAuth'
import './Login.css'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await login({ email, password })
      navigate('/dashboard')
    } catch (err) {
      const detail = err.response?.data?.detail

      setError(
        typeof detail === 'string'
          ? detail
          : 'Login failed. Please check your email and password.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-topbar">
        <Link to="/" className="login-back">
          <ArrowLeft size={16} />
          Back to Home
        </Link>

        <div className="login-brand">
          <span className="login-brand-mark">FM</span>
          <span>
            <strong>F.M FINANCIAL</strong>
            <small>BUILT ON TRUST</small>
          </span>
        </div>
      </div>

      <section className="login-container">
        <div className="login-decoration">
          <span className="login-eyebrow">F.M FINANCIAL</span>

          <h1>
            Banking with
            <br />
            <em>confidence.</em>
          </h1>

          <p>
            A more considered banking experience.
            Built on trust and engineered for precision.
          </p>

          <div className="login-security-note">
            <LockKeyhole size={18} />
            <span>Secure customer access</span>
          </div>
        </div>

        <div className="login-form-panel">
          <span className="section-kicker">CUSTOMER PORTAL</span>

          <h2>Welcome back.</h2>

          <p className="login-subtitle">
            Sign in to access your banking dashboard.
          </p>

          <form onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email">Email Address</label>

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="login-field">
              <label htmlFor="password">Password</label>

              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              className="login-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="login-footer-note">
            Protected customer access
          </p>
        </div>
      </section>

      <footer className="login-page-footer">
        © {new Date().getFullYear()} F.M Financial.
        Built on Trust. Engineered for Precision.
      </footer>
    </main>
  )
}

export default Login
