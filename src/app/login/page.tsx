'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useSupabaseConfig } from '@/lib/supabase-config-inject';
import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const APP_ICON_URL = 'https://coze-coding-project.tos.coze.site/gen_project_icon/2026-06-07/7648550275489595432_1780818943.png?sign=4902885839-09c305341d-0-ff5c0994184c58034790d3221b5f850ce8dc6e4a466abae933a5f7b779791fb7';
const APP_NAME = '舔狗辅助器';

export default function LoginPage() {
  const router = useRouter();
  const { isLoading: configLoading } = useSupabaseConfig();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const checkSession = async () => {
      try {
        const supabase = await getSupabaseBrowserClientWithRetry();
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          router.replace('/');
        }
      } catch {
        // Config not ready yet
      }
    };
    if (!configLoading) {
      checkSession();
    }
  }, [configLoading, router]);

  const handleLogin = async () => {
    setError('');
    if (!email || !password) {
      setError('请输入邮箱和密码');
      return;
    }
    setLoading(true);
    try {
      const supabase = await getSupabaseBrowserClientWithRetry();
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) {
        if (authError.message.includes('Invalid login credentials')) {
          setError('邮箱或密码错误');
        } else {
          setError(authError.message);
        }
        return;
      }
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError('');
    if (!email || !password) {
      setError('请输入邮箱和密码');
      return;
    }
    if (password.length < 6) {
      setError('密码至少6位');
      return;
    }
    if (password !== confirmPassword) {
      setError('两次密码不一致');
      return;
    }
    setLoading(true);
    try {
      const supabase = await getSupabaseBrowserClientWithRetry();
      const { error: authError } = await supabase.auth.signUp({ email, password });
      if (authError) {
        if (authError.message.includes('already registered')) {
          setError('该邮箱已注册');
        } else {
          setError(authError.message);
        }
        return;
      }
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      mode === 'login' ? handleLogin() : handleRegister();
    }
  };

  if (configLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0f11]">
        <div className="text-[#8a8690]">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f0f11] px-4">
      <div className="w-full max-w-sm">
        {/* App Icon & Name */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 rounded-2xl overflow-hidden mb-4 ring-2 ring-[#2a2a30]">
            <Image
              src={APP_ICON_URL}
              alt={APP_NAME}
              width={80}
              height={80}
              className="object-cover"
              priority
            />
          </div>
          <h1 className="text-2xl font-semibold text-[#e8e6e3]">{APP_NAME}</h1>
          <p className="text-sm text-[#8a8690] mt-1">约会聊天进度追踪器</p>
        </div>

        {/* Login/Register Card */}
        <div className="bg-[#1a1a1f] rounded-xl border border-[#2a2a30] p-6">
          {/* Tab Switch */}
          <div className="flex mb-6 bg-[#0f0f11] rounded-lg p-1">
            <button
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2 text-sm rounded-md transition-all ${
                mode === 'login'
                  ? 'bg-[#2a2a30] text-[#f5a623] font-medium'
                  : 'text-[#8a8690] hover:text-[#e8e6e3]'
              }`}
            >
              登录
            </button>
            <button
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 py-2 text-sm rounded-md transition-all ${
                mode === 'register'
                  ? 'bg-[#2a2a30] text-[#f5a623] font-medium'
                  : 'text-[#8a8690] hover:text-[#e8e6e3]'
              }`}
            >
              注册
            </button>
          </div>

          {/* Form */}
          <div className="space-y-4">
            <div>
              <Label className="text-[#8a8690] text-xs">邮箱</Label>
              <Input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={handleKeyDown}
                className="mt-1 bg-[#0f0f11] border-[#2a2a30] text-[#e8e6e3] placeholder:text-[#555] focus:border-[#f5a623] focus:ring-[#f5a623]/20"
              />
            </div>

            <div>
              <Label className="text-[#8a8690] text-xs">密码</Label>
              <div className="relative mt-1">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="至少6位密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="bg-[#0f0f11] border-[#2a2a30] text-[#e8e6e3] placeholder:text-[#555] focus:border-[#f5a623] focus:ring-[#f5a623]/20 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a8690] hover:text-[#e8e6e3] transition-colors"
                >
                  {showPassword ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  )}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <Label className="text-[#8a8690] text-xs">确认密码</Label>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="再次输入密码"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="mt-1 bg-[#0f0f11] border-[#2a2a30] text-[#e8e6e3] placeholder:text-[#555] focus:border-[#f5a623] focus:ring-[#f5a623]/20"
                />
              </div>
            )}

            {error && (
              <div className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <Button
              onClick={mode === 'login' ? handleLogin : handleRegister}
              disabled={loading}
              className="w-full bg-[#f5a623] hover:bg-[#e09520] text-[#0f0f11] font-medium"
            >
              {loading ? '请稍候...' : mode === 'login' ? '登录' : '注册'}
            </Button>
          </div>

          {/* Switch Link */}
          <div className="mt-4 text-center text-sm">
            {mode === 'login' ? (
              <span className="text-[#8a8690]">
                还没有账号？
                <button onClick={() => { setMode('register'); setError(''); }} className="text-[#f5a623] hover:underline ml-1">
                  去注册
                </button>
              </span>
            ) : (
              <span className="text-[#8a8690]">
                已有账号？
                <button onClick={() => { setMode('login'); setError(''); }} className="text-[#f5a623] hover:underline ml-1">
                  去登录
                </button>
              </span>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-[#555] mt-6">
          注册即表示你同意我们的服务条款和隐私政策
        </p>
      </div>
    </div>
  );
}
