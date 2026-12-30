import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { isProfileComplete } from '../lib/schemas';
import { getUserAccess, getUserProfile } from '../services/profile.service';
import type { AccountType, UserAccess, UserProfile } from '../types/domain';

export type AuthGateStatus =
  | 'loading'
  | 'signed_out'
  | 'disabled'
  | 'error'
  | 'needs_profile'
  | 'ready';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  access: UserAccess | null;
  role: AccountType;
  canteenIds: string[];
  status: AuthGateStatus;
  errorMessage: string | null;
  refreshUserState: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [access, setAccess] = useState<UserAccess | null>(null);
  const [role, setRole] = useState<AccountType>('student');
  const [canteenIds, setCanteenIds] = useState<string[]>([]);
  const [status, setStatus] = useState<AuthGateStatus>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAccountState = useCallback(async (firebaseUser: User) => {
    setErrorMessage(null);
    try {
      const tokenResult = await firebaseUser.getIdTokenResult();
      const claims = tokenResult.claims;

      if (claims.disabled === true) {
        setProfile(null);
        setAccess(null);
        setStatus('disabled');
        return;
      }

      const [loadedProfile, loadedAccess] = await Promise.all([
        getUserProfile(firebaseUser.uid),
        getUserAccess(firebaseUser.uid).catch(() => null),
      ]);

      if (loadedProfile?.accountStatus === 'disabled' || loadedProfile?.accountStatus === 'suspended' || loadedAccess?.disabled) {
        setProfile(loadedProfile);
        setAccess(loadedAccess);
        setStatus('disabled');
        return;
      }

      const claimedRole = claims.role;
      const resolvedRole: AccountType =
        claimedRole === 'admin' || claimedRole === 'canteen_staff' || claimedRole === 'lecturer' || claimedRole === 'student'
          ? claimedRole
          : loadedAccess?.role ?? loadedProfile?.accountType ?? 'student';

      const resolvedCanteenIds = Array.isArray(claims.canteenIds)
        ? claims.canteenIds.filter((id): id is string => typeof id === 'string')
        : loadedAccess?.canteenIds ?? [];

      setProfile(loadedProfile);
      setAccess(loadedAccess);
      setRole(resolvedRole);
      setCanteenIds(resolvedCanteenIds);
      setStatus(isProfileComplete(loadedProfile) ? 'ready' : 'needs_profile');
    } catch {
      setErrorMessage('Could not load your account details. Check your connection and try again.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setAccess(null);
        setRole('student');
        setCanteenIds([]);
        setErrorMessage(null);
        setStatus('signed_out');
        return;
      }

      setStatus('loading');
      void loadAccountState(firebaseUser);
    });

    return unsubscribe;
  }, [loadAccountState]);

  const refreshUserState = useCallback(async () => {
    if (!auth.currentUser) return;
    setStatus('loading');
    await loadAccountState(auth.currentUser);
  }, [loadAccountState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      access,
      role,
      canteenIds,
      status,
      errorMessage,
      refreshUserState,
    }),
    [user, profile, access, role, canteenIds, status, errorMessage, refreshUserState],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
