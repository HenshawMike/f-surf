import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, LogIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { signInSchema, type SignInInput } from '../../lib/schemas';
import {
  getAuthErrorMessage,
  requestPasswordReset,
  signInWithEmail,
} from '../../services/auth.service';

export function SignInPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: SignInInput) => {
    setServerError(null);
    setResetSent(false);
    try {
      await signInWithEmail(values.email, values.password);
    } catch (error) {
      setServerError(getAuthErrorMessage(error));
    }
  };

  const handlePasswordReset = async () => {
    setServerError(null);
    setResetSent(false);
    const email = getValues('email').trim();
    if (!email) {
      setServerError('Enter your email address above first to reset your password.');
      return;
    }
    try {
      await requestPasswordReset(email);
      setResetSent(true);
    } catch (error) {
      setServerError(getAuthErrorMessage(error));
    }
  };

  return (
    <div className="page-shell">
      <main className="auth-main">
        <div className="auth-container">
          <div className="row-between">
            <BrandMark to="/sign-in" />
            <span className="chip chip-dark">AJU Campus</span>
          </div>

          <section className="brutal-card auth-card" aria-labelledby="signin-heading">
            <div>
              <h1 id="signin-heading" style={{ fontSize: '1.9rem' }}>
                Find what&apos;s cooking on campus.
              </h1>
              <p className="muted" style={{ marginTop: 8 }}>
                Sign in to browse published menus, prices, and availability from participating canteens.
              </p>
            </div>

            {serverError ? (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            ) : null}

            {resetSent ? (
              <div className="alert alert-success" role="status">
                <CheckCircle2 size={18} strokeWidth={2.5} aria-hidden="true" />
                <span>Password reset link sent. Check your inbox.</span>
              </div>
            ) : null}

            <form className="form-stack" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="field">
                <label className="field-label" htmlFor="signin-email">
                  Email address
                </label>
                <input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  className="input"
                  placeholder="you@example.com"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
                {errors.email ? (
                  <span className="field-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                    {errors.email.message}
                  </span>
                ) : null}
              </div>

              <div className="field">
                <div className="row-between">
                  <label className="field-label" htmlFor="signin-password">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => void handlePasswordReset()}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      font: 'inherit',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: 'var(--color-midnight-oil)',
                      textDecoration: 'underline',
                      cursor: 'pointer',
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  className="input"
                  placeholder="Your password"
                  aria-invalid={Boolean(errors.password)}
                  {...register('password')}
                />
                {errors.password ? (
                  <span className="field-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                    {errors.password.message}
                  </span>
                ) : null}
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
                <LogIn size={18} strokeWidth={2.5} aria-hidden="true" />
                {isSubmitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <div className="divider-text">New to f-surf?</div>

            <Link to="/create-account" className="btn btn-secondary btn-full">
              Create account
            </Link>
          </section>

          <p className="muted" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
            For the Arthur Jarvis University community. Canteen staff access is assigned by invitation only.
          </p>
        </div>
      </main>
    </div>
  );
}
