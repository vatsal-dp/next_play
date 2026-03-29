'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/providers/auth-provider';

type SessionGuardProps = {
  children: ReactNode;
};

export function SessionGuard({ children }: SessionGuardProps) {
  const { loading, error, retryBootstrap } = useAuth();

  if (loading) {
    return (
      <section className="state-card" role="status" aria-live="polite">
        <h2>Starting guest workspace...</h2>
        <p>We are creating your anonymous Supabase session so your board data stays private.</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="state-card error" role="alert">
        <h2>Guest session failed</h2>
        <p>{error}</p>
        <button type="button" className="btn primary" onClick={() => void retryBootstrap()}>
          Retry
        </button>
      </section>
    );
  }

  return <>{children}</>;
}
