'use client';

import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';
import { migrateLocalDataToServer, hasLocalData } from '@/lib/local-store';

const USAGE_START_KEY = 'tg_usage_start';
const LOGIN_PROMPT_SHOWN_KEY = 'tg_login_prompt_shown';
const AUTH_MODE_KEY = 'tg_auth_mode';

/**
 * Authenticated fetch helper - adds x-session header automatically
 */
export async function authFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const supabase = await getSupabaseBrowserClientWithRetry();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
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
 * Get current session (for checking if user is logged in)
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
 * Logout - clear session and local data flags
 */
export async function logout(router: { push: (url: string) => void }): Promise<void> {
  try {
    const supabase = await getSupabaseBrowserClientWithRetry();
    await supabase.auth.signOut();
  } catch {
    // Ignore errors
  }
  localStorage.removeItem(AUTH_MODE_KEY);
  localStorage.removeItem(USAGE_START_KEY);
  localStorage.removeItem(LOGIN_PROMPT_SHOWN_KEY);
  router.push('/');
}

/**
 * Login/register and migrate local data
 */
export async function loginAndMigrate(email: string, password: string, isSignUp: boolean): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await getSupabaseBrowserClientWithRetry();
    const result = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (result.error) {
      return { success: false, error: result.error.message };
    }

    if (result.data.user) {
      localStorage.setItem(AUTH_MODE_KEY, 'authenticated');

      // Migrate local data to server if any exists
      if (hasLocalData()) {
        await migrateLocalDataToServer();
      }

      return { success: true };
    }

    return { success: false, error: '登录失败' };
  } catch (err) {
    return { success: false, error: '网络错误，请重试' };
  }
}

/**
 * Track usage start time for 5-minute prompt
 */
export function getUsageStartTime(): number {
  if (typeof window === 'undefined') return Date.now();
  const stored = localStorage.getItem(USAGE_START_KEY);
  if (stored) return parseInt(stored, 10);
  const now = Date.now();
  localStorage.setItem(USAGE_START_KEY, now.toString());
  return now;
}

/**
 * Check if login prompt has been shown
 */
export function wasLoginPromptShown(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(LOGIN_PROMPT_SHOWN_KEY) === 'true';
}

/**
 * Mark login prompt as shown
 */
export function markLoginPromptShown(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LOGIN_PROMPT_SHOWN_KEY, 'true');
}

/**
 * Set auth mode
 */
export function setAuthMode(mode: 'anonymous' | 'authenticated'): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_MODE_KEY, mode);
}

/**
 * Get stored auth mode
 */
export function getAuthMode(): 'anonymous' | 'authenticated' | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_MODE_KEY) as 'anonymous' | 'authenticated' | null;
}
