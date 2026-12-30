import { ShieldAlert, LogOut } from 'lucide-react';
import { BrandMark } from '../../components/ui/BrandMark';
import { signOutCurrentUser } from '../../services/auth.service';

export function AccountDisabledPage() {
  return (
    <div className="page-shell">
      <main className="auth-main">
        <div className="auth-container">
          <BrandMark to="/blocked" />
          <section className="brutal-card auth-card" role="alert">
            <div className="alert alert-error">
              <ShieldAlert size={20} strokeWidth={2.5} aria-hidden="true" />
              <span>Your account is currently disabled or suspended.</span>
            </div>
            <p className="muted">
              If you believe this is a mistake, contact f-surf campus support to review your account status.
            </p>
            <button type="button" className="btn btn-secondary btn-full" onClick={() => void signOutCurrentUser()}>
              <LogOut size={18} strokeWidth={2.5} aria-hidden="true" />
              Sign out
            </button>
          </section>
        </div>
      </main>
    </div>
  );
}
