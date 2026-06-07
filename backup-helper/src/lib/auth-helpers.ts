'use client';

import { useEffect, useState, useCallback } from 'react';
import { createBrowserClient } from '@supabase/ssr';
import type { Session } from '@supabase/supabase-js';

let supabaseInstance: ReturnType<typeof createBrowserClient> | null = null;
let configLoaded = false;

async function loadConfig() {
  if (configLoaded) return;
  try {
    const res = await fetch('/api/supabase-config');
    if (res.ok) {
      const data = await res.json();
      if (data.url && data.anonKey) {
        supabaseInstance = createBrowserClient(data.url, data.anonKey);
      }
    }
  } catch {}
  configLoaded = true;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [configLoading, setConfigLoading] = useState(true);

  useEffect(() => {
    loadConfig().then(() => setConfigLoading(false));
  }, []);

  useEffect(() => {
    if (!supabaseInstance || configLoading) return;
    supabaseInstance.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setLoading(false);
    });
    const { data: { subscription } } = supabaseInstance.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, [configLoading]);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabaseInstance) throw new Error('Not initialized');
    const { error } = await supabaseInstance.auth.signUp({ email, password });
    if (error) throw error;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabaseInstance) throw new Error('Not initialized');
    const { error } = await supabaseInstance.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabaseInstance) return;
    await supabaseInstance.auth.signOut();
    setSession(null);
  }, []);

  return { session, loading, configLoading, signUp, signIn, signOut };
}

export function getSupabaseBrowser() {
  return supabaseInstance;
}

export function supabaseConfigReady(): boolean {
  return configLoaded;
}

export async function isUserLoggedIn(): Promise<boolean> {
  if (!supabaseInstance) return false;
  const { data: { session } } = await supabaseInstance.auth.getSession();
  return !!session;
}

export function getAuthMode(): 'checking' | 'online' | 'offline' {
  if (!configLoaded) return 'checking';
  if (supabaseInstance) return 'online';
  return 'offline';
}

export async function authFetch(url: string, options: RequestInit = {}) {
  if (supabaseInstance) {
    const { data: { session } } = await supabaseInstance.auth.getSession();
    if (session?.access_token) {
      const headers = new Headers(options.headers);
      headers.set('x-session', session.access_token);
      options.headers = headers;
    }
  }
  return fetch(url, options);
}
