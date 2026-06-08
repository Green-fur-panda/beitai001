'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BASIC_INFO_FIELDS, COMMON_TOPICS } from '@/lib/constants';
import { authFetch, requireAuth, logout, getUsageStartTime, wasLoginPromptShown, markLoginPromptShown } from '@/lib/auth-helpers';
import * as localStore from '@/lib/local-store';
import { useSupabaseConfig } from '@/lib/supabase-config-inject';

interface Character {
  id: number;
  nickname: string;
  basic_info: Record<string, string>;
  topics: Record<string, string>;
  score: number;
  created_at: string;
  updated_at: string;
}

const QUOTES = [
  { text: '爱情不是死磕的游戏，找对人比努力更重要。', author: '' },
  { text: '与其在错的人身上耗尽耐心，不如多给自己一个遇见对的机会。', author: '' },
  { text: '勇敢走出去，每多认识一个人，就多一分遇见对的人的运气。', author: '' },
  { text: '别把所有的鸡蛋放在一个篮子里——在感情里，这也算一种智慧。', author: '' },
  { text: '最好的爱情不是追来的，是在认识足够多的人之后，水到渠成的。', author: '' },
  { text: '认识更多的人，不是为了玩弄感情，而是为了不再错过对的人。', author: '' },
];

function getRandomQuote() {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}

function calculateProgress(basicInfo: Record<string, string>, topics: Record<string, string>) {
  const basicFilled = BASIC_INFO_FIELDS.filter(f => basicInfo?.[f.key]?.trim()).length;
  const topicFilled = COMMON_TOPICS.filter(f => topics?.[f.key]?.trim()).length;
  const total = BASIC_INFO_FIELDS.length + COMMON_TOPICS.length;
  return Math.round(((basicFilled + topicFilled) / total) * 100);
}

function getNicknameInitial(nickname: string): string {
  return nickname.charAt(0).toUpperCase();
}

const NICKNAME_COLORS = [
  'from-primary/30 to-primary/10',
  'from-rose-copper/30 to-rose-copper/10',
  'from-success/30 to-success/10',
  'from-chart-4/30 to-chart-4/10',
];

function getNicknameColor(index: number): string {
  return NICKNAME_COLORS[index % NICKNAME_COLORS.length];
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-rose-copper';
  if (score >= 60) return 'text-success';
  if (score >= 40) return 'text-primary';
  if (score >= 20) return 'text-amber-400';
  return 'text-muted-foreground';
}

function getScoreLabel(score: number): string {
  if (score >= 80) return '增进暧昧';
  if (score >= 60) return '可以邀约';
  if (score >= 40) return '建立联系';
  if (score >= 20) return '加深印象';
  return '初步了解';
}

function getScoreLabelStyle(score: number): string {
  if (score >= 80) return 'bg-rose-copper/10 text-rose-copper border-rose-copper/20';
  if (score >= 60) return 'bg-success/10 text-success border-success/20';
  if (score >= 40) return 'bg-primary/10 text-primary border-primary/20';
  if (score >= 20) return 'bg-amber-500/10 text-amber-400 border-amber-400/20';
  return 'bg-secondary text-muted-foreground border-border';
}

export default function HomePage() {
  const router = useRouter();
  const { isLoading: configLoading } = useSupabaseConfig();
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newNickname, setNewNickname] = useState('');
  const [quote] = useState(() => getRandomQuote());
  const [userEmail, setUserEmail] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Auth mode: 'checking' | 'anonymous' | 'authenticated'
  const [authMode, setAuthMode] = useState<'checking' | 'anonymous' | 'authenticated'>('checking');
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Check auth on mount
  useEffect(() => {
    if (configLoading) return;
    const check = async () => {
      const user = await requireAuth();
      if (user) {
        setAuthMode('authenticated');
        setUserEmail(user.email);
      } else {
        setAuthMode('anonymous');
      }
    };
    check();
  }, [configLoading]);

  // Analytics: page view tracking (deduplicated per session)
  const analyticsSentRef = useRef(false);
  useEffect(() => {
    if (authMode === 'checking') return;
    if (analyticsSentRef.current) return;
    analyticsSentRef.current = true;

    try {
      let vid = localStorage.getItem('tg_vid');
      if (!vid) {
        vid = 'v_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem('tg_vid', vid);
      }
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitor_id: vid,
          page: 'home',
          referrer: document.referrer || undefined,
          is_logged_in: authMode === 'authenticated',
        }),
      }).catch(() => {});
    } catch {}
  }, [authMode]);

  // 5-minute login prompt timer for anonymous users
  useEffect(() => {
    if (authMode !== 'anonymous') return;
    if (wasLoginPromptShown()) return;

    const startTime = getUsageStartTime();
    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, 5 * 60 * 1000 - elapsed);

    timerRef.current = setTimeout(() => {
      setShowLoginPrompt(true);
      markLoginPromptShown();
    }, remaining);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [authMode]);

  // Fetch data based on auth mode
  const fetchCharacters = useCallback(async () => {
    if (authMode === 'checking') return;

    try {
      if (authMode === 'authenticated') {
        const res = await authFetch('/api/characters');
        if (res.status === 401) {
          setAuthMode('anonymous');
          // Fallback to local data
          const localChars = localStore.getLocalCharacters();
          setCharacters(localChars);
          return;
        }
        const json = await res.json();
        if (json.data) setCharacters(json.data);
      } else {
        // Anonymous mode - use localStorage
        const localChars = localStore.getLocalCharacters();
        setCharacters(localChars);
      }
    } catch (err) {
      console.error('Failed to fetch characters:', err);
    } finally {
      setLoading(false);
    }
  }, [authMode]);

  useEffect(() => {
    fetchCharacters();
  }, [fetchCharacters]);

  const handleCreate = async () => {
    if (!newNickname.trim()) return;
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch('/api/characters', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nickname: newNickname.trim() }),
        });
        const json = await res.json();
        if (json.data) {
          setCharacters(prev => [json.data, ...prev]);
        } else if (json.error) {
          alert(json.error);
        }
      } else {
        const newChar = localStore.createLocalCharacter(newNickname.trim());
        setCharacters(prev => [{ ...newChar, score: 0 }, ...prev]);
      }
      setNewNickname('');
      setDialogOpen(false);
    } catch (err) {
      console.error('Failed to create character:', err);
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('确定要删除这个目标吗？所有相关数据将被清除。')) return;

    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          setCharacters(prev => prev.filter(c => c.id !== id));
        }
      } else {
        localStore.deleteLocalCharacter(id);
        setCharacters(prev => prev.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete character:', err);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    setShowLogoutConfirm(false);
    await logout(router);
  };

  // Handle successful login from prompt
  const handleLoginSuccess = () => {
    setShowLoginPrompt(false);
    setAuthMode('authenticated');
    // Re-fetch from server (now includes migrated data)
    setLoading(true);
    // Small delay to let migration complete
    setTimeout(() => {
      requireAuth().then(user => {
        if (user) setUserEmail(user.email);
      });
      fetchCharacters();
    }, 500);
  };

  if (configLoading || authMode === 'checking') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    );
  }

  const hasData = characters.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/30">
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none">
          <Image
            src="/cupid-1.png"
            alt=""
            width={400}
            height={400}
            className="absolute -right-20 -top-10 rotate-12 scale-150"
            priority
          />
          <Image
            src="/cupid-2.png"
            alt=""
            width={300}
            height={300}
            className="absolute -left-16 bottom-0 -rotate-6 scale-125"
            priority
          />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/20">
              <Image
                src="/cupid-2.png"
                alt="舔狗辅助器"
                width={32}
                height={32}
                className="opacity-80"
                priority
              />
            </div>
            <h1 className="mb-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              舔狗辅助器
            </h1>
            <p className="mb-4 text-sm text-muted-foreground sm:text-base">
              社交情报管理台 — 聊到就记，别让信息溜走
            </p>
            <div className="relative mx-auto max-w-lg">
              <div className="absolute -left-4 -top-1 text-2xl text-primary/30">&ldquo;</div>
              <p className="px-4 text-sm leading-relaxed text-muted-foreground/80 italic">
                {quote.text}
              </p>
              <div className="absolute -bottom-3 -right-2 text-2xl text-primary/30">&rdquo;</div>
            </div>

            {/* Hero CTA - prominent for new visitors */}
            {!hasData && !loading && (
              <Button
                onClick={() => setDialogOpen(true)}
                className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-5 text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                立即创建第一个目标
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="sticky top-0 z-10 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-foreground">我的目标</h2>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {characters.length}/50
            </span>
          </div>
          <div className="flex items-center gap-3">
            {authMode === 'authenticated' && (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-xs text-muted-foreground">{userEmail}</span>
                <button
                  onClick={handleLogout}
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  title="退出登录"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                </button>
              </div>
            )}
            {authMode === 'anonymous' && (
              <button
                onClick={() => setShowLoginPrompt(true)}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 border border-primary/20"
              >
                登录同步
              </button>
            )}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  + 新增目标
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle>新增目标</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="nickname">昵称 / 代号</Label>
                    <Input
                      id="nickname"
                      value={newNickname}
                      onChange={(e) => setNewNickname(e.target.value)}
                      placeholder="给对方起个代号..."
                      className="bg-secondary border-border"
                      onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                      autoFocus
                    />
                  </div>
                  <Button onClick={handleCreate} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                    创建
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-muted-foreground">加载中...</div>
          </div>
        ) : characters.length === 0 ? (
          /* Onboarding guide for new users */
          <div className="flex flex-col items-center py-8">
            {/* Step-by-step feature intro */}
            <div className="w-full max-w-2xl space-y-4">
              <h2 className="text-center text-lg font-semibold text-foreground mb-6">
                三步开始你的情报管理
              </h2>

              {/* Step 1 */}
              <div className="flex gap-4 rounded-xl border border-border/60 bg-card/80 p-5 transition-all hover:border-primary/30">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-lg">
                  1
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-foreground mb-1">创建目标，起个代号</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    给你正在接触的那个人起一个代号，比如「小美」「咖啡师」「周六那谁」。最多同时追踪 50 个目标。
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4 rounded-xl border border-border/60 bg-card/80 p-5 transition-all hover:border-primary/30">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-lg">
                  2
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-foreground mb-1">收集情报，记录细节</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    15 项基础信息、20 个常用话题、趣事记录——聊到什么就记什么，下次聊天不再词穷。
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4 rounded-xl border border-border/60 bg-card/80 p-5 transition-all hover:border-primary/30">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-lg">
                  3
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-foreground mb-1">每日追踪，分析进度</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    每天记录聊天进度和互动信号（反问、找话题、表情包、分享照片、语音），系统自动评分，告诉你该不该继续。
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                </div>
              </div>

              {/* CTA at bottom of onboarding */}
              <div className="pt-4 text-center">
                <Button
                  onClick={() => setDialogOpen(true)}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 px-10 py-5 text-base font-semibold shadow-lg shadow-primary/20"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                  开始使用，完全免费
                </Button>
                <p className="mt-3 text-xs text-muted-foreground">
                  无需注册即可使用 · 注册后数据云端同步
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((char, index) => {
              const progress = calculateProgress(char.basic_info || {}, char.topics || {});
              const basicFilled = BASIC_INFO_FIELDS.filter(f => char.basic_info?.[f.key]?.trim()).length;
              const topicFilled = COMMON_TOPICS.filter(f => char.topics?.[f.key]?.trim()).length;
              const score = char.score || 0;

              return (
                <Link key={char.id} href={`/characters/${char.id}`}>
                  <Card className="group cursor-pointer border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
                    <CardContent className="p-4">
                      <div className="mb-3 flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${getNicknameColor(index)} text-base font-semibold text-foreground`}>
                            {getNicknameInitial(char.nickname)}
                          </div>
                          <div>
                            <h3 className="font-semibold text-foreground">{char.nickname}</h3>
                            <p className="text-xs text-muted-foreground">
                              {char.updated_at
                                ? `更新于 ${new Date(char.updated_at).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}`
                                : '刚刚创建'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={(e) => handleDelete(char.id, e)}
                          className="rounded-md p-1 text-muted-foreground opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                        </button>
                      </div>

                      {/* Score display */}
                      <div className="mb-3 flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2">
                        <div>
                          <p className="text-[10px] text-muted-foreground">进度评分</p>
                          <p className={`text-lg font-bold ${getScoreColor(score)}`}>
                            {score}
                            <span className="ml-0.5 text-xs font-normal text-muted-foreground">分</span>
                          </p>
                        </div>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${getScoreLabelStyle(score)}`}>
                          {getScoreLabel(score)}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">情报完成度</span>
                          <span className={`font-medium ${progress > 60 ? 'text-success' : progress > 30 ? 'text-primary' : 'text-muted-foreground'}`}>
                            {progress}%
                          </span>
                        </div>
                        <Progress value={progress} className="h-1.5 bg-secondary" />
                        <div className="flex gap-3 text-xs text-muted-foreground">
                          <span>基础 {basicFilled}/{BASIC_INFO_FIELDS.length}</span>
                          <span>话题 {topicFilled}/{COMMON_TOPICS.length}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}

            {/* Add new target card at the end of the grid */}
            <button
              onClick={() => setDialogOpen(true)}
              className="group flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border/60 bg-card/30 p-8 transition-all duration-200 hover:border-primary/40 hover:bg-card/60"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors group-hover:bg-primary/10 group-hover:text-primary">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
              </div>
              <p className="mt-3 text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                新增目标
              </p>
              <p className="mt-1 text-xs text-muted-foreground/60">
                给那个人起个代号
              </p>
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      {hasData && (
        <footer className="border-t border-border/30 py-6">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <p className="text-xs text-muted-foreground/50 italic">
              &ldquo;{quote.text}&rdquo;
            </p>
          </div>
        </footer>
      )}

      {/* Logout confirmation dialog */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-sm rounded-xl border border-border bg-card p-6">
            <h3 className="mb-2 text-lg font-medium text-foreground">确认退出</h3>
            <p className="mb-6 text-sm text-muted-foreground">退出后需要重新登录才能查看数据</p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setShowLogoutConfirm(false)}
              >
                取消
              </Button>
              <Button
                className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={confirmLogout}
              >
                退出登录
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Login prompt after 5 minutes */}
      {showLoginPrompt && (
        <LoginPromptModal
          onClose={() => setShowLoginPrompt(false)}
          onSuccess={handleLoginSuccess}
        />
      )}
    </div>
  );
}

// Inline login prompt modal component
function LoginPromptModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setError('请填写邮箱和密码');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const { getSupabaseBrowserClientWithRetry } = await import('@/lib/supabase-browser');
      const supabase = await getSupabaseBrowserClientWithRetry();
      const result = isSignUp
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) {
        setError(result.error.message);
        return;
      }

      // Migrate local data
      const { migrateLocalDataToServer, hasLocalData } = await import('@/lib/local-store');
      if (hasLocalData()) {
        await migrateLocalDataToServer();
      }

      onSuccess();
    } catch (err) {
      setError('网络错误，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="mx-4 w-full max-w-sm rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-medium text-foreground">
            {isSignUp ? '注册账号' : '登录账号'}
          </h3>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <p className="mb-4 text-sm text-muted-foreground">
          注册后数据自动同步到云端，换设备也不丢失
        </p>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">邮箱</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="bg-secondary border-border text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">密码</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少6位"
              className="bg-secondary border-border text-sm"
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {submitting ? '处理中...' : isSignUp ? '注册并同步' : '登录并同步'}
          </Button>
          <button
            onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
            className="w-full text-center text-xs text-muted-foreground hover:text-foreground"
          >
            {isSignUp ? '已有账号？去登录' : '没有账号？去注册'}
          </button>
        </div>
      </div>
    </div>
  );
}
