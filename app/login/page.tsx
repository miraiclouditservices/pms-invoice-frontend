'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/apiClient';

type AuthMode = 'signup' | 'signin';

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedMode = params.get('mode');
      if (requestedMode === 'signin' || requestedMode === 'login') {
        setMode('signin');
      } else if (requestedMode === 'signup' || requestedMode === 'register') {
        setMode('signup');
      }

      const savedEmail = localStorage.getItem('pms_remembered_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
    } catch {
      // Ignore storage or URL parsing errors
    }
  }, []);

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isNameValid = name.trim().length >= 2;

  const switchMode = (nextMode: AuthMode) => {
    if (loading || mode === nextMode) return;
    setMode(nextMode);
    setShowPassword(false);
  };

  const handleSignIn = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      toast.error('Please enter your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const success = await login(cleanEmail, password);
      if (success) {
        toast.success('Login successful!');

        const savedUserStr = localStorage.getItem('pms_user');
        const savedUser = savedUserStr ? JSON.parse(savedUserStr) : null;
        if (savedUser?.primaryRole?.toUpperCase() === 'TAX_INVOICE_USER') {
          router.push('/invoices/dashboard');
        } else {
          router.push('/dashboard');
        }
      } else {
        toast.error('Login failed. Please check your credentials.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      toast.error('Please enter your name.');
      return;
    }
    if (!isEmailValid) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (!agreeTerms) {
      toast.error('Please agree to the Terms & Conditions.');
      return;
    }

    const nameParts = cleanName.split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || firstName;

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/register', {
        firstName,
        lastName,
        email: cleanEmail,
        password,
      });

      if (res.data?.success) {
        toast.success('Account created successfully! Please sign in.');
        setPassword('');
        setMode('signin');
      } else {
        toast.error(res.data?.message || 'Registration failed. Please try again.');
      }
    } catch (err: any) {
      if (err.response?.status === 503) {
        toast.error('Backend service is temporarily unavailable (HTTP 503).');
      } else if (err.code === 'ERR_NETWORK') {
        toast.error('Network error: Unable to connect to the backend server.');
      } else {
        toast.error(err.response?.data?.message || err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signup') {
      await handleSignUp();
    } else {
      await handleSignIn();
    }
  };

  const handleSecondaryClick = () => {
    switchMode(mode === 'signup' ? 'signin' : 'signup');
  };

  return (
    <div className="auth-page-shell">
      <main className="auth-card" aria-label="Authentication">
        {/* LEFT / TOP: Welcome Panel */}
        <section className="auth-welcome-panel">
          <div className="auth-welcome-bg-shape auth-welcome-bg-shape--one" aria-hidden="true" />
          <div className="auth-welcome-bg-shape auth-welcome-bg-shape--two" aria-hidden="true" />

          <div className="auth-welcome-content">
            <p className="auth-welcome-kicker">Welcome to</p>

            <Link href="/" className="auth-logo-wrap text-decoration-none" aria-label="Go to home page">
              <span className="auth-logo-circle">
                <Image
                  src="/landing/mirai_logo.png"
                  alt="Mirai PMS logo"
                  width={68}
                  height={68}
                  className="auth-logo-img"
                  priority
                />
              </span>
              <span className="auth-brand-name">Mirai PMS</span>
            </Link>

            <p className="auth-welcome-desc">
              Streamline property operations, billing, and daily management from one modern workspace.
            </p>
          </div>

          <nav className="auth-welcome-links" aria-label="Account navigation">
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`auth-nav-link ${mode === 'signup' ? 'is-active' : ''}`}
            >
              Create Account
            </button>
            <span className="auth-nav-divider" aria-hidden="true" />
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`auth-nav-link ${mode === 'signin' ? 'is-active' : ''}`}
            >
              Already Registered
            </button>
          </nav>

          {/* Desktop / Tablet Vertical Layered Wave Divider */}
          <svg
            className="auth-wave auth-wave--vertical"
            viewBox="0 0 140 620"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="auth-wave-layer-1"
              d="M78,0 C48,48 92,98 62,148 C34,196 86,252 54,306 C24,358 78,412 46,466 C20,510 66,568 38,620 L140,620 L140,0 Z"
            />
            <path
              className="auth-wave-layer-2"
              d="M92,0 C62,46 106,96 76,152 C48,204 98,256 68,312 C38,366 94,418 62,474 C36,520 82,570 54,620 L140,620 L140,0 Z"
            />
            <path
              className="auth-wave-layer-3"
              d="M108,0 C82,42 120,92 92,148 C66,200 112,252 84,308 C56,362 110,414 80,470 C54,518 98,572 72,620 L140,620 L140,0 Z"
            />
          </svg>

          {/* Mobile Horizontal Layered Wave Divider */}
          <svg
            className="auth-wave auth-wave--horizontal"
            viewBox="0 0 600 96"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="auth-wave-layer-1"
              d="M0,44 C56,10 112,68 178,34 C238,4 294,64 358,32 C422,0 478,62 544,28 C570,15 588,22 600,30 L600,96 L0,96 Z"
            />
            <path
              className="auth-wave-layer-2"
              d="M0,56 C58,24 116,78 182,46 C244,16 302,74 366,44 C430,14 486,74 550,42 C574,30 588,36 600,44 L600,96 L0,96 Z"
            />
            <path
              className="auth-wave-layer-3"
              d="M0,68 C62,38 122,86 188,58 C250,32 308,84 374,56 C438,28 494,86 558,56 C578,46 590,50 600,58 L600,96 L0,96 Z"
            />
          </svg>
        </section>

        {/* RIGHT / BOTTOM: Authentication Form Panel */}
        <section className="auth-form-panel">
          <div className="auth-form-inner">
            <h1 className="auth-form-heading">
              {mode === 'signup' ? 'Create your account' : 'Sign in to your account'}
            </h1>

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              {mode === 'signup' && (
                <div className="auth-field">
                  <label htmlFor="auth-name" className="auth-label">
                    Name
                  </label>
                  <div className="auth-input-wrap">
                    <input
                      id="auth-name"
                      type="text"
                      required
                      autoComplete="name"
                      placeholder="Enter your name"
                      className="auth-input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <span
                      className={`auth-input-icon ${isNameValid ? 'is-valid' : ''}`}
                      aria-hidden="true"
                    >
                      <i className="bi bi-check-lg" />
                    </span>
                  </div>
                </div>
              )}

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="auth-email" className="auth-label">
                    Email Address
                  </label>
                </div>
                <div className="auth-input-wrap">
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email"
                    className="auth-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <span
                    className={`auth-input-icon ${isEmailValid ? 'is-valid' : ''}`}
                    aria-hidden="true"
                  >
                    <i className="bi bi-check-lg" />
                  </span>
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="auth-password" className="auth-label">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      className="auth-inline-link"
                      onClick={() =>
                        toast('To reset your password, please contact your organization administrator.', {
                          icon: 'ℹ️',
                        })
                      }
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="auth-input-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    placeholder="Enter your password"
                    className="auth-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="auth-input-icon auth-input-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <label htmlFor="auth-terms" className="auth-checkbox-row">
                  <input
                    id="auth-terms"
                    type="checkbox"
                    className="auth-checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                  />
                  <span className="auth-checkbox-text">
                    By signing up, I agree with{' '}
                    <Link href="/privacy-policy" className="auth-terms-link">
                      Terms &amp; Conditions
                    </Link>
                  </span>
                </label>
              )}

              <div className="auth-actions">
                <button
                  type="submit"
                  disabled={loading}
                  className="auth-btn auth-btn--primary"
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                      <span>{mode === 'signup' ? 'Creating...' : 'Signing in...'}</span>
                    </>
                  ) : (
                    <span>{mode === 'signup' ? 'Sign Up' : 'Sign In'}</span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSecondaryClick}
                  className="auth-btn auth-btn--secondary"
                >
                  {mode === 'signup' ? 'Sign In' : 'Sign Up'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <style jsx>{`
        .auth-page-shell {
          height: 100vh;
          height: 100dvh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(0.75rem, 2.5vh, 2rem) clamp(1rem, 3vw, 2.5rem);
          background-color: var(--pms-bg);
          overflow: hidden;
          box-sizing: border-box;
        }

        .auth-card {
          width: 100%;
          max-width: 1020px;
          height: min(590px, calc(100dvh - 3rem));
          max-height: 100%;
          display: flex;
          flex-direction: row;
          background-color: var(--pms-card-bg);
          border-radius: 20px;
          overflow: hidden;
          border: 1px solid var(--pms-border);
          box-shadow: 0 24px 55px -16px color-mix(in srgb, var(--pms-text-main) 18%, transparent);
        }

        /* Left Welcome Panel (~45%) */
        .auth-welcome-panel {
          position: relative;
          flex: 0 0 45%;
          width: 45%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: clamp(1.5rem, 4vh, 2.75rem) clamp(1.5rem, 3vw, 2.5rem) clamp(1.25rem, 3vh, 1.75rem);
          padding-right: clamp(4rem, 6vw, 5.5rem);
          background: linear-gradient(
            155deg,
            var(--pms-sidebar-bg) 0%,
            color-mix(in srgb, var(--pms-sidebar-bg) 82%, var(--pms-secondary)) 62%,
            color-mix(in srgb, var(--pms-sidebar-bg) 68%, var(--pms-secondary)) 100%
          );
          color: var(--pms-card-bg);
          text-align: center;
          overflow: hidden;
        }

        .auth-welcome-bg-shape {
          position: absolute;
          border-radius: 50%;
          pointer-events: none;
          background-color: var(--pms-card-bg);
          opacity: 0.04;
        }

        .auth-welcome-bg-shape--one {
          width: 240px;
          height: 240px;
          top: -70px;
          left: -70px;
        }

        .auth-welcome-bg-shape--two {
          width: 280px;
          height: 280px;
          bottom: -110px;
          left: 10%;
        }

        .auth-welcome-content {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
          margin: auto 0;
        }

        .auth-welcome-kicker {
          margin: 0 0 clamp(1.25rem, 3vh, 1.85rem);
          font-size: clamp(1.05rem, 1.5vw, 1.3rem);
          font-weight: 400;
          letter-spacing: 0.02em;
          color: var(--pms-card-bg);
          opacity: 0.9;
        }

        :global(.auth-logo-wrap),
        :global(.auth-logo-wrap:hover),
        :global(.auth-logo-wrap:focus) {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-decoration: none !important;
          color: var(--pms-card-bg) !important;
          gap: 0.95rem;
          margin: 0 auto clamp(1.35rem, 3.2vh, 2rem);
        }

        .auth-logo-circle {
          width: clamp(80px, 12vh, 96px);
          height: clamp(80px, 12vh, 96px);
          border-radius: 50%;
          background-color: var(--pms-card-bg);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 15px;
          box-shadow: 0 12px 28px -8px color-mix(in srgb, var(--pms-sidebar-bg) 45%, transparent);
        }

        :global(.auth-logo-img) {
          width: 100%;
          height: 100%;
          object-fit: contain;
        }

        .auth-brand-name {
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.35rem, 1.8vw, 1.65rem);
          font-weight: 600;
          letter-spacing: -0.01em;
          line-height: 1.2;
          color: var(--pms-card-bg);
          text-decoration: none;
        }

        .auth-welcome-desc {
          margin: 0 auto;
          max-width: 268px;
          font-size: 0.86rem;
          font-weight: 400;
          line-height: 1.7;
          letter-spacing: 0.005em;
          color: var(--pms-card-bg);
          opacity: 0.78;
          text-wrap: balance;
        }

        .auth-welcome-links {
          position: relative;
          z-index: 2;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.85rem;
          flex-wrap: wrap;
          margin-top: 0;
          padding-top: 1rem;
        }

        .auth-nav-link {
          background: transparent;
          border: none;
          padding: 0.25rem 0;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--pms-card-bg);
          opacity: 0.62;
          cursor: pointer;
          transition: opacity 0.2s ease;
        }

        .auth-nav-link:hover,
        .auth-nav-link.is-active {
          opacity: 1;
        }

        .auth-nav-divider {
          width: 1px;
          height: 12px;
          background-color: var(--pms-card-bg);
          opacity: 0.35;
        }

        /* Layered Decorative Waves */
        .auth-wave {
          position: absolute;
          pointer-events: none;
          z-index: 1;
          display: block;
        }

        .auth-wave--vertical {
          top: -1px;
          right: -1px;
          width: 88px;
          height: calc(100% + 2px);
        }

        .auth-wave--horizontal {
          display: none;
          left: -1px;
          bottom: -1px;
          width: calc(100% + 2px);
          height: 62px;
        }

        .auth-wave-layer-1 {
          fill: var(--pms-card-bg);
          fill-opacity: 0.22;
        }

        .auth-wave-layer-2 {
          fill: var(--pms-card-bg);
          fill-opacity: 0.45;
        }

        .auth-wave-layer-3 {
          fill: var(--pms-card-bg);
        }

        /* Right Form Panel (~55%) */
        .auth-form-panel {
          flex: 1 1 55%;
          width: 55%;
          height: 100%;
          background-color: var(--pms-card-bg);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(1.25rem, 3.5vh, 2.75rem) clamp(1.75rem, 4.5vw, 3.75rem);
          overflow: hidden;
        }

        .auth-form-inner {
          width: 100%;
          max-width: 380px;
        }

        .auth-form-heading {
          margin: 0 0 clamp(1.25rem, 3.5vh, 2.25rem);
          text-align: center;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.3rem, 1.9vw, 1.6rem);
          font-weight: 600;
          letter-spacing: -0.02em;
          color: var(--pms-text-main);
        }

        .auth-form {
          display: flex;
          flex-direction: column;
          gap: clamp(0.9rem, 2.2vh, 1.35rem);
        }

        .auth-field {
          display: flex;
          flex-direction: column;
          gap: 0.35rem;
        }

        .auth-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
        }

        .auth-label {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--pms-text-main);
          margin: 0;
        }

        .auth-inline-link {
          background: transparent;
          border: none;
          padding: 0;
          font-size: 0.76rem;
          font-weight: 500;
          color: var(--pms-secondary);
          cursor: pointer;
          text-decoration: none;
          transition: color 0.15s ease;
        }

        .auth-inline-link:hover {
          color: var(--pms-text-main);
          text-decoration: underline;
        }

        .auth-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .auth-input {
          width: 100%;
          height: 40px;
          padding: 0.45rem 2rem 0.5rem 0;
          background: transparent;
          border: none;
          border-bottom: 1.5px solid var(--pms-border);
          border-radius: 0;
          font-size: 0.88rem;
          color: var(--pms-text-main);
          outline: none;
          transition: border-color 0.2s ease;
        }

        .auth-input::placeholder {
          color: var(--pms-text-muted);
          opacity: 0.65;
        }

        .auth-input:focus {
          border-bottom-color: var(--pms-text-main);
        }

        .auth-input-icon {
          position: absolute;
          right: 0;
          top: 50%;
          transform: translateY(-50%);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          font-size: 0.95rem;
          color: var(--pms-border);
          transition: color 0.2s ease;
          pointer-events: none;
        }

        .auth-input-icon.is-valid {
          color: var(--pms-success);
        }

        .auth-input-btn {
          pointer-events: auto;
          background: transparent;
          border: none;
          padding: 0;
          color: var(--pms-secondary);
          cursor: pointer;
        }

        .auth-input-btn:hover {
          color: var(--pms-text-main);
        }

        .auth-checkbox-row {
          display: flex;
          align-items: center;
          gap: 0.6rem;
          margin: 0.25rem 0 0;
          cursor: pointer;
          user-select: none;
        }

        .auth-checkbox {
          width: 15px;
          height: 15px;
          accent-color: var(--pms-sidebar-bg);
          cursor: pointer;
          flex-shrink: 0;
        }

        .auth-checkbox-text {
          font-size: 0.76rem;
          color: var(--pms-text-muted);
          line-height: 1.4;
        }

        :global(.auth-terms-link) {
          color: var(--pms-text-main);
          font-weight: 600;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        :global(.auth-terms-link:hover) {
          color: var(--pms-secondary);
        }

        .auth-actions {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-top: 0.65rem;
        }

        .auth-btn {
          flex: 1 1 0;
          height: 44px;
          padding: 0 1.25rem;
          border-radius: 999px;
          font-size: 0.88rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          cursor: pointer;
          transition: transform 0.15s ease, opacity 0.2s ease, background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
        }

        .auth-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }

        .auth-btn--primary {
          background-color: var(--pms-sidebar-bg);
          color: var(--pms-card-bg);
          border: 1px solid var(--pms-sidebar-bg);
          box-shadow: 0 10px 20px -8px color-mix(in srgb, var(--pms-sidebar-bg) 55%, transparent);
        }

        .auth-btn--primary:hover:not(:disabled) {
          opacity: 0.92;
          transform: translateY(-1px);
        }

        .auth-btn--secondary {
          background-color: transparent;
          color: var(--pms-secondary);
          border: 1px solid var(--pms-border);
        }

        .auth-btn--secondary:hover:not(:disabled) {
          border-color: var(--pms-text-main);
          color: var(--pms-text-main);
          background-color: var(--pms-bg);
        }

        /* Tablet (768px - 1023px) */
        @media (max-width: 1023px) and (min-width: 768px) {
          .auth-card {
            height: min(540px, calc(100dvh - 2.5rem));
          }

          .auth-welcome-panel {
            flex: 0 0 42%;
            width: 42%;
            padding-right: 4rem;
          }

          .auth-wave--vertical {
            width: 68px;
          }

          .auth-form-panel {
            flex: 1 1 58%;
            width: 58%;
            padding: 1.75rem 2rem;
          }
        }

        /* Mobile (< 768px): Stacked layout with horizontal wave */
        @media (max-width: 767px) {
          .auth-page-shell {
            height: auto;
            min-height: 100dvh;
            padding: 0;
            align-items: stretch;
            background-color: var(--pms-card-bg);
            overflow-x: hidden;
            overflow-y: auto;
          }

          .auth-card {
            flex-direction: column;
            height: auto;
            min-height: 100dvh;
            max-height: none;
            max-width: 100%;
            border: none;
            border-radius: 0;
            box-shadow: none;
            overflow: hidden;
          }

          .auth-welcome-panel {
            flex: 0 0 auto;
            width: 100%;
            height: auto;
            padding: 1.5rem 1.25rem 3.5rem;
          }

          .auth-welcome-content {
            margin-top: 0;
          }

          .auth-welcome-kicker {
            margin-bottom: 1.1rem;
            font-size: 1rem;
          }

          .auth-logo-wrap {
            margin-bottom: 0.9rem;
            gap: 0.65rem;
          }

          .auth-logo-circle {
            width: 74px;
            height: 74px;
            padding: 11px;
          }

          .auth-brand-name {
            font-size: 1.3rem;
          }

          .auth-welcome-desc {
            font-size: 0.8rem;
            max-width: 300px;
          }

          .auth-welcome-links {
            margin-top: 1.25rem;
          }

          .auth-wave--vertical {
            display: none;
          }

          .auth-wave--horizontal {
            display: block;
          }

          .auth-form-panel {
            flex: 1 1 auto;
            width: 100%;
            height: auto;
            align-items: flex-start;
            padding: 1rem 1.25rem 1.75rem;
            overflow: hidden;
          }

          .auth-form-inner {
            max-width: 100%;
          }

          .auth-form-heading {
            margin-bottom: 1.75rem;
            font-size: 1.3rem;
          }

          .auth-form {
            gap: 1.25rem;
          }

          .auth-actions {
            gap: 0.75rem;
          }

          .auth-btn {
            height: 42px;
            font-size: 0.85rem;
          }
        }

        /* Large / TV Screens (>= 1920px) */
        @media (min-width: 1920px) {
          .auth-card {
            max-width: 1200px;
            height: min(680px, calc(100dvh - 4rem));
            border-radius: 26px;
          }

          .auth-welcome-panel {
            padding-right: 6.5rem;
          }

          .auth-wave--vertical {
            width: 104px;
          }

          .auth-logo-circle {
            width: 108px;
            height: 108px;
          }

          .auth-form-inner {
            max-width: 440px;
          }

          .auth-btn {
            height: 50px;
            font-size: 0.95rem;
          }
        }
      `}</style>
    </div>
  );
}
