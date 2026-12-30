import { Navigate, Outlet } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { LoadingScreen } from '../components/ui/LoadingScreen';
import { signOutCurrentUser } from '../services/auth.service';
import type { AccountType } from '../types/domain';
import { useAuth } from './AuthContext';

function AuthErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="auth-main">
      <div className="brutal-card auth-card" style={{ maxWidth: 420 }}>
        <div className="alert alert-error" role="alert">
          <AlertCircle size={20} strokeWidth={2.5} aria-hidden="true" />
          <span>{message}</span>
        </div>
        <div className="row-between">
          <button type="button" className="btn btn-primary" onClick={onRetry}>
            <RefreshCw size={16} strokeWidth={2.5} aria-hidden="true" />
            Try again
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => void signOutCurrentUser()}>
            Sign out
          </button>
        </div>
      </div>
    </main>
  );
}

export function RootRedirect() {
  const { status, errorMessage, refreshUserState } = useAuth();

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'error') {
    return <AuthErrorScreen message={errorMessage ?? 'Could not load account.'} onRetry={() => void refreshUserState()} />;
  }
  if (status === 'signed_out') return <Navigate to="/sign-in" replace />;
  if (status === 'disabled') return <Navigate to="/blocked" replace />;
  if (status === 'needs_profile') return <Navigate to="/setup-profile" replace />;
  return <Navigate to="/feed" replace />;
}

export function PublicOnlyRoute() {
  const { status, errorMessage, refreshUserState } = useAuth();

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'error') {
    return <AuthErrorScreen message={errorMessage ?? 'Could not load account.'} onRetry={() => void refreshUserState()} />;
  }
  if (status === 'disabled') return <Navigate to="/blocked" replace />;
  if (status === 'needs_profile') return <Navigate to="/setup-profile" replace />;
  if (status === 'ready') return <Navigate to="/feed" replace />;
  return <Outlet />;
}

export function ProfileSetupRoute() {
  const { status, errorMessage, refreshUserState } = useAuth();

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'error') {
    return <AuthErrorScreen message={errorMessage ?? 'Could not load account.'} onRetry={() => void refreshUserState()} />;
  }
  if (status === 'signed_out') return <Navigate to="/sign-in" replace />;
  if (status === 'disabled') return <Navigate to="/blocked" replace />;
  if (status === 'ready') return <Navigate to="/feed" replace />;
  return <Outlet />;
}

export function ProtectedRoute() {
  const { status, errorMessage, refreshUserState } = useAuth();

  if (status === 'loading') return <LoadingScreen />;
  if (status === 'error') {
    return <AuthErrorScreen message={errorMessage ?? 'Could not load account.'} onRetry={() => void refreshUserState()} />;
  }
  if (status === 'signed_out') return <Navigate to="/sign-in" replace />;
  if (status === 'disabled') return <Navigate to="/blocked" replace />;
  if (status === 'needs_profile') return <Navigate to="/setup-profile" replace />;
  return <Outlet />;
}

export function RoleRoute({ allowedRoles }: { allowedRoles: AccountType[] }) {
  const { role } = useAuth();
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/feed" replace />;
  }
  return <Outlet />;
}
