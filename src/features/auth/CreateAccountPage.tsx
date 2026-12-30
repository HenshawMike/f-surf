import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../../components/ui/BrandMark';
import { createAccountSchema, type CreateAccountInput } from '../../lib/schemas';
import { createAccountWithEmail, getAuthErrorMessage } from '../../services/auth.service';

export function CreateAccountPage() {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateAccountInput>({
    resolver: zodResolver(createAccountSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: CreateAccountInput) => {
    setServerError(null);
    try {
      await createAccountWithEmail(values.email, values.password);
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

          <section className="brutal-card auth-card" aria-labelledby="signup-heading">
            <div>
              <h1 id="signup-heading" style={{ fontSize: '1.85rem' }}>
                Create your account
              </h1>
              <p className="muted" style={{ marginTop: 8 }}>
                Next, you&apos;ll complete a short campus profile and jump straight into the food feed.
              </p>
            </div>

            {serverError ? (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <form className="form-stack" onSubmit={handleSubmit(onSubmit)} noValidate>
              <div className="field">
                <label className="field-label" htmlFor="signup-email">
                  Email address
                </label>
                <input
                  id="signup-email"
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
                <label className="field-label" htmlFor="signup-password">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  placeholder="At least 8 characters"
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

              <div className="field">
                <label className="field-label" htmlFor="signup-confirm">
                  Confirm password
                </label>
                <input
                  id="signup-confirm"
                  type="password"
                  autoComplete="new-password"
                  className="input"
                  placeholder="Re-enter your password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  {...register('confirmPassword')}
                />
                {errors.confirmPassword ? (
                  <span className="field-error" role="alert">
                    <AlertCircle size={14} strokeWidth={2.5} aria-hidden="true" />
                    {errors.confirmPassword.message}
                  </span>
                ) : null}
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
                <UserPlus size={18} strokeWidth={2.5} aria-hidden="true" />
                {isSubmitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <div className="divider-text">Already have an account?</div>

            <Link to="/sign-in" className="btn btn-secondary btn-full">
              Sign in instead
            </Link>
          </section>
        </div>
      </main>
    </div>
  );
}
