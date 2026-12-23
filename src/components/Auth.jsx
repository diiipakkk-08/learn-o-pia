import React, { useState, useEffect } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { useGoogleLogin } from '@react-oauth/google';
import { Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft, X, Sun, Moon, BookOpen, FolderOpen, Calendar } from 'lucide-react';
import TermsModal from './TermsModal';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

const formatAuthError = (err) => {
  if (!err) return 'An unexpected authentication error occurred.';
  if (typeof err === 'string') {
    const lower = err.toLowerCase();
    if (lower.includes('suspended')) {
      return 'Your account is suspended. Please contact the administrator.';
    }
    if (lower.includes('not registered') || lower.includes('user not found') || lower.includes('no user matching') || lower.includes('email not registered')) {
      return 'This email is not registered. Please create an account first.';
    }
    if (lower.includes('already exists') || lower.includes('already registered') || lower.includes('user already exists')) {
      return 'This email address already exists. Please sign in instead.';
    }
    if (lower.includes('incorrect password') || lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
      return 'Incorrect password. Please verify your password or use forgot password.';
    }
    return err;
  }
  const msg = (err.message || err.error_description || err.msg || err.details || '').trim();
  const lower = msg.toLowerCase();

  if (lower.includes('suspended')) {
    return 'Your account is suspended. Please contact the administrator.';
  }
  if (lower.includes('not registered') || lower.includes('user not found') || lower.includes('no user matching') || lower.includes('email not registered')) {
    return 'This email is not registered. Please create an account first.';
  }
  if (lower.includes('already exists') || lower.includes('already registered') || lower.includes('user already exists')) {
    return 'This email address already exists. Please sign in instead.';
  }
  if (lower.includes('incorrect password') || lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
    return 'Incorrect password. Please verify your password or use forgot password.';
  }
  if (msg && msg !== '{}') return msg;
  return 'Authentication failed. Please check your credentials or network connection.';
};

export default function Auth({ setCurrentView, cinemaMode = false, initialMode = 'login', onToggleTheme }) {
  const { users, login, loginAsGuest, loginWithGoogle, registerUser, setPasswordForUser, isSupabaseLive } = useDatabase();

  const [isLogin, setIsLogin] = useState(initialMode !== 'signup');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Guest / Recruiter Mode State
  const [showGuestModal, setShowGuestModal] = useState(false);

  // Secure Password Reset Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [matchedUser, setMatchedUser] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [resetStep, setResetStep] = useState(1);

  // Terms & Conditions State (must be actively accepted by user)
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const isDark = cinemaMode || (typeof document !== 'undefined' && (
    document.documentElement.getAttribute('data-theme') === 'dark' ||
    document.documentElement.getAttribute('data-theme') === 'cinema' ||
    document.body.classList.contains('cinema-mode') ||
    document.documentElement.classList.contains('dark')
  ));

  // Listen for external auth notices (e.g. account suspension on redirect) & read sessionStorage
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('learnopia_auth_notice');
      if (stored) {
        sessionStorage.removeItem('learnopia_auth_notice');
        const parsed = JSON.parse(stored);
        if (parsed?.message) {
          setError(parsed.message);
        }
      }
    } catch {}

    const handleAuthNotice = (e) => {
      if (e.detail?.message) {
        if (e.detail.type === 'success') {
          setSuccess(e.detail.message);
        } else {
          setError(e.detail.message);
        }
      }
    };
    window.addEventListener('learnopia_auth_notice', handleAuthNotice);
    return () => window.removeEventListener('learnopia_auth_notice', handleAuthNotice);
  }, []);

  // Auto-dismiss floating notifications after 5 seconds
  useEffect(() => {
    if (!error && !success) return;
    const timer = setTimeout(() => {
      setError(null);
      setSuccess(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [error, success]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!email || !password || (!isLogin && !name)) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!isLogin && !agreeTerms) {
      setError('You must accept the Terms of Service to register.');
      return;
    }
    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
        if (setCurrentView) setCurrentView('my-learning');
      } else {
        const result = await registerUser(email, name, password);
        if (result && result.requiresConfirmation) {
          setSuccess('Account registered successfully! A confirmation link has been sent to your email.');
          setIsLogin(true);
          setEmail('');
          setPassword('');
        } else {
          if (setCurrentView) setCurrentView('my-learning');
        }
      }
    } catch (err) {
      console.error('[Learnopia Auth Error]', err);
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (tokenResponse) => {
    setGoogleLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
      });
      const profile = await res.json();
      await loginWithGoogle({
        name: profile.name,
        email: profile.email,
        picture: profile.picture
      });
      if (setCurrentView) setCurrentView('my-learning');
    } catch (err) {
      console.error('[Google OAuth Error]', err);
      setError(formatAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: () => setError('Google Sign-In was cancelled or failed.')
  });

  const handleRequestCode = (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');
    if (!forgotInput.trim()) {
      setForgotError('Please enter your account email address.');
      return;
    }
    const q = forgotInput.trim().toLowerCase();
    const target = (users || []).find((u) => u.email.toLowerCase() === q);
    if (!target) {
      setForgotError('No user account matches that email address.');
      return;
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setMatchedUser(target);
    setGeneratedCode(code);
    setResetStep(2);
  };

  const handleVerifyCode = (e) => {
    e.preventDefault();
    setForgotError('');
    if (verificationCode.trim() !== generatedCode) {
      setForgotError('Invalid 6-digit verification code.');
      return;
    }
    setResetStep(3);
  };

  const handlePerformReset = (e) => {
    e.preventDefault();
    setForgotError('');
    if (!newResetPassword || newResetPassword.length < 6) {
      setForgotError('Password must be at least 6 characters.');
      return;
    }
    if (newResetPassword !== confirmResetPassword) {
      setForgotError('Passwords do not match.');
      return;
    }
    if (setPasswordForUser && matchedUser) {
      setPasswordForUser(matchedUser.id, newResetPassword);
    }
    setForgotSuccess('Password updated successfully. You can now sign in.');
    setTimeout(() => {
      setShowForgotModal(false);
      setResetStep(1);
      setForgotInput('');
    }, 1800);
  };

  return (
    <div className="auth-page min-h-screen w-full bg-canvas text-text-primary flex flex-col justify-between p-4 sm:p-8 relative">
      {/* Floating Top Notification */}
      {(error || success) && (
        <div
          role="alert"
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[100] max-w-lg w-[92%] sm:w-auto px-4 py-3 rounded-xl border flex items-center gap-3 ${
            error ? 'border-ink bg-caution text-ink' : 'border-border-strong bg-surface text-accent-forest'
          }`}
        >
          {error ? (
            <AlertCircle size={18} className="shrink-0" />
          ) : (
            <CheckCircle size={18} className="shrink-0" />
          )}
          <span className="text-sm font-medium leading-snug flex-1">
            {error || success}
          </span>
          <button
            type="button"
            onClick={() => { setError(null); setSuccess(null); }}
            className="p-1 rounded-lg hover:bg-surface-hover text-text-muted hover:text-text-primary transition-colors cursor-pointer"
            aria-label="Close notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Top Header: Logo & Return Action */}
      <div className="w-full max-w-4xl mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCurrentView && setCurrentView('landing')}
          className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity"
        >
          <img
            src={isDark ? '/learnopia-logo-dark-off.svg' : '/learnopia-logo-dark-on.svg'}
            alt="Learnopia"
            className="w-7 h-7 object-contain shrink-0"
          />
          <span className="text-xl font-semibold tracking-[-0.02em] text-text-primary">
            Learnopia
          </span>
        </button>

        <div className="flex items-center gap-3">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-10 h-10 rounded-full hover:bg-surface-hover text-text-primary transition-colors cursor-pointer flex items-center justify-center"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme mode"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCurrentView && setCurrentView('landing')}
            className="text-sm font-medium text-text-secondary hover:text-text-primary flex items-center gap-1.5 transition-colors cursor-pointer min-h-[40px]"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
        </div>
      </div>

      <div className="auth-layout">
        <aside className="auth-study-panel">
          <p className="auth-study-panel__label">Learnopia workspace</p>
          <h2>Your semester, in one place.</h2>
          <p>Pick up your lectures, organize study files, and keep track of attendance.</p>
          <div className="auth-study-panel__items">
            {[
              { icon: BookOpen, label: 'Course playlists' },
              { icon: FolderOpen, label: 'Study folders' },
              { icon: Calendar, label: 'Attendance tracker' }
            ].map(({ icon: Icon, label }) => (
              <div key={label}><Icon size={18} /> <span>{label}</span></div>
            ))}
          </div>
        </aside>
      <div className="w-full max-w-sm mx-auto py-8 space-y-6">
        <div className="space-y-1.5 text-center">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary">
            {isLogin ? 'Sign in to Learnopia' : 'Create your account'}
          </h1>
          <p className="text-sm text-text-secondary">
            {isLogin
              ? 'Access your courses, attendance tracker, and notes.'
              : 'Organize your university lectures and attendance in one place.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex rounded-lg bg-sidebar p-1">
          <button
            type="button"
            onClick={() => {
              setIsLogin(true);
              setError(null);
              setSuccess(null);
            }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              isLogin
                ? 'bg-surface text-text-primary font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLogin(false);
              setError(null);
              setSuccess(null);
            }}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              !isLogin
                ? 'bg-surface text-text-primary font-semibold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Primary OAuth */}
        <button
          type="button"
          onClick={async () => {
            setError(null);
            setSuccess(null);
            setGoogleLoading(true);
            try {
              if (isSupabaseLive) {
                await loginWithGoogle();
              } else {
                googleLogin();
              }
            } catch (err) {
              console.error('[Google Login Error]', err);
              setError(err?.message || 'Google Sign-In is unavailable. Please use email/password.');
            } finally {
              setGoogleLoading(false);
            }
          }}
          disabled={googleLoading}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-lg border border-border-strong bg-surface hover:bg-surface-hover text-sm font-semibold text-text-primary flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <GoogleIcon />
          <span>{googleLoading ? 'Connecting...' : isLogin ? 'Continue with Google' : 'Sign up with Google'}</span>
        </button>

        {/* Divider */}
        <div className="auth-divider">
          <span className="text-xs text-text-muted">
            or use email
          </span>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label htmlFor="auth-full-name" className="block text-sm font-medium text-text-primary mb-1.5">
                Full name
              </label>
              <input
                id="auth-full-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="form-input"
                required
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-text-primary mb-1.5">
              Email address
            </label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="auth-password" className="block text-sm font-medium text-text-primary">
                Password
              </label>
              {isLogin && (
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(true);
                    setResetStep(1);
                  }}
                  className="text-xs text-text-secondary hover:text-text-primary font-medium transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-text-muted hover:text-text-primary cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <label htmlFor="remember-device" className="flex items-center gap-2 cursor-pointer text-text-secondary select-none text-sm">
              <input
                id="remember-device"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-border-strong accent-accent-ink cursor-pointer w-4 h-4"
              />
              <span>Remember device</span>
            </label>

            {!isLogin && (
              <div className="flex items-center gap-2 text-text-secondary text-sm">
                <input
                  type="checkbox"
                  id="agreeTerms"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded border-border-strong accent-accent-ink cursor-pointer w-4 h-4"
                />
                <label htmlFor="agreeTerms" className="cursor-pointer">
                  Agree to{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="font-semibold underline text-text-primary cursor-pointer"
                  >
                    Terms
                  </button>
                </label>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] py-2.5 rounded-lg text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
          >
            {loading ? 'Authenticating...' : isLogin ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Quiet Secondary Guest Preview */}
        <div className="pt-2 text-center border-t border-border-subtle space-y-2">
          <button
            type="button"
            onClick={() => {
              if (loginAsGuest) loginAsGuest();
              if (setCurrentView) setCurrentView('my-learning');
            }}
            className="w-full min-h-[44px] py-2 px-3 rounded-lg hover:bg-surface-hover text-sm font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            Continue as Guest (local preview only)
          </button>
        </div>
      </div>
      </div>

      {/* Minimal Footer */}
      <div className="w-full max-w-4xl mx-auto pt-4 text-xs text-text-muted flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-border-subtle">
        <span>© 2026 Learnopia</span>
        <button
          type="button"
          onClick={() => setShowTermsModal(true)}
          className="hover:text-text-primary underline cursor-pointer"
        >
          Terms of Service
        </button>
      </div>

      {/* =========================================================================
          PASSWORD RECOVERY MODAL
      ========================================================================= */}
      {showForgotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowForgotModal(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowForgotModal(false);
          }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-8 sm:pt-12 p-4 overflow-y-auto bg-ink/55 animate-fade-in"
        >
          <div className="w-full max-w-md mb-8 rounded-xl border border-border-subtle bg-surface p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <div>
                <span id="forgot-password-title" className="text-xl font-semibold tracking-tight block text-text-primary">
                  Reset password
                </span>
                <span className="text-xs text-text-secondary font-mono-tabular">Step {resetStep} of 3</span>
              </div>
              <button
                type="button"
                aria-label="Close reset password dialog"
                onClick={() => setShowForgotModal(false)}
                className="w-11 h-11 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {forgotError && (
              <div role="alert" className="p-3 rounded-lg border border-ink bg-caution text-ink text-xs font-semibold">
                {forgotError}
              </div>
            )}
            {forgotSuccess && (
              <div role="status" className="p-3 rounded-lg border border-border-strong bg-canvas text-accent-forest text-xs font-medium">
                {forgotSuccess}
              </div>
            )}

            {resetStep === 1 && (
              <form onSubmit={handleRequestCode} className="space-y-3">
                <p className="text-xs text-text-secondary leading-relaxed">
                  Enter your registered student email address. A 6-digit recovery code will be generated for your account.
                </p>
                <input
                  type="email"
                  placeholder="student@university.edu"
                  value={forgotInput}
                  onChange={(e) => setForgotInput(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-border-strong text-sm bg-canvas focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
                >
                  Generate recovery code
                </button>
              </form>
            )}

            {resetStep === 2 && (
              <form onSubmit={handleVerifyCode} className="space-y-3">
                <p className="text-xs text-text-secondary leading-relaxed">
                  Your verification code is: <strong className="font-mono-tabular text-sm text-text-primary">{generatedCode}</strong>
                </p>
                <input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-border-strong text-sm bg-canvas focus:outline-none font-mono-tabular"
                  required
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
                >
                  Verify code
                </button>
              </form>
            )}

            {resetStep === 3 && (
              <form onSubmit={handlePerformReset} className="space-y-3">
                <p className="text-xs text-text-secondary leading-relaxed">
                  Create a new password for your account (minimum 6 characters).
                </p>
                <input
                  type="password"
                  placeholder="New password (min 6 chars)"
                  value={newResetPassword}
                  onChange={(e) => setNewResetPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-border-strong text-sm bg-canvas focus:outline-none font-mono-tabular"
                  required
                />
                <input
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmResetPassword}
                  onChange={(e) => setConfirmResetPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-border-strong text-sm bg-canvas focus:outline-none font-mono-tabular"
                  required
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-full text-sm font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
                >
                  Set new password
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Guest Explorer Modal */}
      {showGuestModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuestModal(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowGuestModal(false);
          }}
          className="fixed inset-0 z-50 bg-ink/55 flex items-start justify-center pt-8 sm:pt-14 p-4 animate-fade-in"
        >
          <div className="w-full max-w-md rounded-xl border border-border-strong bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <div>
                <h3 id="guest-modal-title" className="text-lg font-semibold text-text-primary">
                  Guest preview
                </h3>
                <p className="text-xs text-text-secondary">
                  Local browser session only
                </p>
              </div>
              <button
                type="button"
                aria-label="Close guest dialog"
                onClick={() => setShowGuestModal(false)}
                className="w-11 h-11 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover flex items-center justify-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2 text-xs text-text-secondary leading-relaxed bg-canvas p-4 rounded-lg border border-border-subtle">
              <p className="font-medium text-text-primary">
                Explore public courses and local workspace features without registering:
              </p>
              <ul className="space-y-1.5 list-disc list-inside text-text-secondary">
                <li><strong className="text-text-primary">Course catalog &amp; viewer:</strong> open public courses and materials directly.</li>
                <li><strong className="text-text-primary">Local storage only:</strong> folder edits and attendance logs in Guest mode stay in this browser and do not sync to the account database.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setShowGuestModal(false)}
                className="min-h-[44px] px-4 rounded-lg text-xs font-semibold border border-border-subtle hover:bg-surface-hover text-text-secondary cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowGuestModal(false);
                  if (loginAsGuest) loginAsGuest();
                  if (setCurrentView) setCurrentView('my-learning');
                }}
                className="min-h-[44px] px-5 rounded-full text-xs font-semibold bg-accent-ink text-text-on-dark hover:opacity-90 cursor-pointer"
              >
                Continue as guest
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Terms Modal */}
      {showTermsModal && (
        <TermsModal isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />
      )}
    </div>
  );
}
