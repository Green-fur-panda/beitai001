'use client';

import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';

/**
 * Authenticated fetch helper - adds x-session header automatically
 */
export async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const supabase = await getSupabaseBrowserClientWithRetry();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    window.location.href = '/login';
    throw new Error('未登录');
  }

  return fetch(path, {
    ...options,
    headers: {
      ...(options.headers || {}),
      'x-session': session.access_token,
    },
  });
}

/**
 * Get current session or redirect to login
 */
export async function requireAuth(): Promise<{ userId: string; email: string } | null> {
  try {
    const supabase = await getSupabaseBrowserClientWithRetry();
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      return { userId: session.user.id, email: session.user.email || '' };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Logout and redirect to login page
 */
export async function logout(router: { push: (url: string) => void }): Promise<void> {
  try {
    const supabase = await getSupabaseBrowserClientWithRetry();
    await supabase.auth.signOut();
  } catch {
    // Ignore errors
  }
  router.push('/login');
}
