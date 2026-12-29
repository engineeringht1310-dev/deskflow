
import { useState, type FormEvent } from 'react'
import { supabase } from './supabase'
import './Auth.css'

type Mode = 'login' | 'signup' | 'reset'

export default function Auth() {
  const [mode, setMode] = useState<Mode>('login')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)

    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
            },
          },
        })

        if (error) throw error

        if (data.session) {
          setMessage('Account created successfully!')
        } else {
          setMessage('Account created! Check your email for a confirmation link before logging in.')
        }
      }

      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error
      }

      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: window.location.origin,
          }
        )

        if (error) throw error

        setMessage('Password reset instructions have been sent if that email is registered.')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const heading =
    mode === 'signup'
      ? 'Create your account'
      : mode === 'reset'
        ? 'Reset your password'
        : 'Welcome back'

  const subtitle =
    mode === 'signup'
      ? 'Create an account to start organizing your work.'
      : mode === 'reset'
        ? 'Enter your email and we will send you reset instructions.'
        : 'Sign in to continue to your Deskflow workspace.'

  return (
    <main className="auth-page">
      <div className="auth-container">

        <div className="auth-brand">
          <div className="auth-brand-icon">D</div>
          <span>DeskFlow</span>
        </div>

        <section className="auth-card">
          <h1>{heading}</h1>
          <p className="auth-subtitle">{subtitle}</p>

          {error && (
            <div className="auth-message auth-error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="auth-message auth-success" role="status">
              {message}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>

            {mode === 'signup' && (
              <>
                <label htmlFor="auth-first-name">First name</label>
                <input
                  id="auth-first-name"
                  type="text"
                  placeholder="John"
                  value={firstName}
                  onChange={event => setFirstName(event.target.value)}
                  autoComplete="given-name"
                  required
                />

                <label htmlFor="auth-last-name">Last name</label>
                <input
                  id="auth-last-name"
                  type="text"
                  placeholder="Doe"
                  value={lastName}
                  onChange={event => setLastName(event.target.value)}
                  autoComplete="family-name"
                  required
                />
              </>
            )}

            <label htmlFor="auth-email">Email address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={event => setEmail(event.target.value)}
              autoComplete="email"
              required
            />

            {mode !== 'reset' && (
              <>
                <label htmlFor="auth-password">Password</label>

                <div className="auth-password">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    autoComplete={
                      mode === 'signup'
                        ? 'new-password'
                        : 'current-password'
                    }
                    minLength={6}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : mode === 'signup'
                  ? 'Create account'
                  : mode === 'reset'
                    ? 'Send reset link'
                    : 'Sign in'}
            </button>
          </form>

          <div className="auth-links">
            {mode === 'login' && (
              <>
                <button type="button" onClick={() => {
                  setMode('reset')
                  setError('')
                  setMessage('')
                }}>
                  Forgot your password?
                </button>

                <span>
                  New to Deskflow?{' '}
                  <button type="button" onClick={() => {
                    setMode('signup')
                    setError('')
                    setMessage('')
                  }}>
                    Create an account
                  </button>
                </span>
              </>
            )}

            {mode === 'signup' && (
              <span>
                Already have an account?{' '}
                <button type="button" onClick={() => {
                  setMode('login')
                  setError('')
                  setMessage('')
                }}>
                  Sign in
                </button>
              </span>
            )}

            {mode === 'reset' && (
              <button type="button" onClick={() => {
                setMode('login')
                setError('')
                setMessage('')
              }}>
                Back to sign in
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
