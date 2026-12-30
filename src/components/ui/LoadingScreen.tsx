import { Loader2 } from 'lucide-react';

interface LoadingScreenProps {
  label?: string;
}

export function LoadingScreen({ label = 'Loading f-surf...' }: LoadingScreenProps) {
  return (
    <main className="auth-main" aria-live="polite" aria-busy="true">
      <div className="brutal-card auth-card" style={{ alignItems: 'center', textAlign: 'center', minWidth: 260 }}>
        <Loader2 size={28} strokeWidth={2.5} className="spin" aria-hidden="true" />
        <p style={{ fontFamily: 'var(--font-heading)', fontWeight: 700 }}>{label}</p>
      </div>
    </main>
  );
}
