'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSupabase } from '@/lib/supabase/client';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [configError, setConfigError] = useState('');

  const loadProfile = useCallback(async (uid) => {
    const sb = getSupabase();
    const { data } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle();
    if (data?.status === 'suspended') {
      await sb.auth.signOut();
      setProfile(null);
      return null;
    }
    setProfile(data || null);
    return data;
  }, []);

  useEffect(() => {
    let alive = true;
    let sb;
    try {
      sb = getSupabase();
    } catch (e) {
      setConfigError(e.message);
      setLoading(false);
      return undefined;
    }

    sb.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session) await loadProfile(data.session.user.id);
      if (alive) setLoading(false);
    });

    const { data: sub } = sb.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) setTimeout(() => loadProfile(s.user.id), 0); // hindari deadlock di dalam callback
      else setProfile(null);
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    try {
      const sb = getSupabase();
      await sb.auth.signOut();
    } finally {
      setProfile(null);
      setSession(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session?.user) return loadProfile(session.user.id);
    return null;
  }, [session, loadProfile]);

  const value = useMemo(
    () => ({ session, user: session?.user || null, profile, loading, configError, signOut, refreshProfile }),
    [session, profile, loading, configError, signOut, refreshProfile]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth harus di dalam AuthProvider');
  return ctx;
}
