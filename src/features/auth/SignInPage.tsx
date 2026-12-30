import { useState } from 'react';
import { AlertCircle, LogIn } from 'lucide-react';
import { BrandMark } from '../../components/ui/BrandMark';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { getAuthErrorMessage, signInWithGoogle } from '../../services/auth.service';

export function SignInPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setServerError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      setServerError(getAuthErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <main className="auth-main">
        <div className="auth-container">
          <div className="row-between">
            <BrandMark to="/sign-in" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="chip chip-dark">AJU Campus</span>
              <ThemeToggle />
            </div>
          </div>

          <section className="brutal-card auth-card" aria-labelledby="signin-heading">
            <div>
              <h1 id="signin-heading" style={{ fontSize: '1.9rem' }}>
                Find what&apos;s cooking on campus.
              </h1>
              <p className="muted" style={{ marginTop: 8 }}>
                Sign in with your Google account to browse published menus, prices, and availability from participating
                canteens. New users will complete a quick campus profile after sign-in.
              </p>
            </div>

            {serverError ? (
              <div className="alert alert-error" role="alert">
                <AlertCircle size={18} strokeWidth={2.5} aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={isSubmitting}
              onClick={() => void handleGoogleSignIn()}
            >
              <LogIn size={18} strokeWidth={2.5} aria-hidden="true" />
              {isSubmitting ? 'Opening Google...' : 'Continue with Google'}
            </button>
          </section>

          <p className="muted" style={{ textAlign: 'center', fontSize: '0.82rem' }}>
            For the Arthur Jarvis University community. Canteen staff access is assigned by invitation only.
          </p>
        </div>
      </main>
    </div>
  );
}
