'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, SupabaseClient, User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

type AuthContextValue = {
  supabase: SupabaseClient | null;
  session: Session | null;
  user: User | null;
  loading: boolean;
  error: string | null;
  retryBootstrap: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const MISSING_ENV_ERROR =
  'Supabase env vars are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.';

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => getSupabaseBrowserClient(), []);

  const bootstrapSession = useCallback(async () => {
    if (!supabase) {
      setError(MISSING_ENV_ERROR);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const { data: currentSessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      setError(sessionError.message);
      setLoading(false);
      return;
    }

    let nextSession = currentSessionData.session;
    if (!nextSession) {
      const { data: signInData, error: signInError } = await supabase.auth.signInAnonymously();
      if (signInError) {
        setError(signInError.message);
        setLoading(false);
        return;
      }

      nextSession = signInData.session;
    }

    setSession(nextSession ?? null);
    setUser(nextSession?.user ?? null);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let isMounted = true;

    const runBootstrap = async () => {
      await bootstrapSession();
    };

    runBootstrap().catch((err: unknown) => {
      if (!isMounted) {
        return;
      }

      const message = err instanceof Error ? err.message : 'Failed to initialize auth session.';
      setError(message);
      setLoading(false);
    });

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) {
        return;
      }

      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [bootstrapSession, supabase]);

  const value = useMemo<AuthContextValue>(
    () => ({
      supabase,
      session,
      user,
      loading,
      error,
      retryBootstrap: bootstrapSession,
    }),
    [supabase, session, user, loading, error, bootstrapSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
