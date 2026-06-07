'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BASIC_INFO_FIELDS, COMMON_TOPICS, AVATAR_EMOJIS } from '@/lib/constants';

interface Character {
  id: number;
  nickname: string;
  avatar_emoji: string;
  basic_info: Record<string, string>;
  topics: Record<string, string>;
  created_at: string;
  updated_at: string;
}

function calculateProgress(basicInfo: Record<string, string>, topics: Record<string, string>) {
  const basicFilled = BASIC_INFO_FIELDS.filter(f => basicInfo?.[f.key]?.trim()).length;
  const topicFilled = COMMON_TOPICS.filter(f => topics?.[f.key]?.trim()).length;
  const total = BASIC_INFO_FIELDS.length + COMMON_TOPICS.length;
  return Math.round(((basicFilled + topicFilled) / total) * 100);
}

export default function HomePage() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newNickname, setNewNickname] = useState('');
  const [newEmoji, setNewEmoji] = useState('👤');

  const fetchCharacters = useCallback(async () => {
    try {
      const res = await fetch('/api/characters');
      const json = await res.json();
      if (json.data) {
        setCharacters(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch characters:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCharacters();
  }, [fetchCharacters]);

  const handleCreate = async () => {
    if (!newNickname.trim()) return;
    try {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nickname: newNickname.trim(), avatar_emoji: newEmoji }),
      });
      const json = await res.json();
      if (json.data) {
        setCharacters(prev => [json.data, ...prev]);
        setNewNickname('');
        setNewEmoji('👤');
        setDialogOpen(false);
      } else if (json.error) {
        alert(json.error);
      }
    } catch (err) {
      console.error('Failed to create character:', err);
    }
  };

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm('确定要删除这个角色吗？所有相关数据将被清除。')) return;

    try {
      const res = await fetch(`/api/characters/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setCharacters(prev => prev.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete character:', err);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-lg">
              🎯
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">备胎辅助器</h1>
              <p className="text-xs text-muted-foreground">社交情报管理台</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground">{characters.length}/50</span>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  + 新增
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-border">
                <DialogHeader>
                  <DialogTitle>新增角色</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>选择头像</Label>
                    <div className="grid grid-cols-10 gap-1.5">
                      {AVATAR_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => setNewEmoji(emoji)}
                          className={`flex h-9 w-9 items-center justify-center rounded-md text-lg transition-all ${
                            newEmoji === emoji
                              ? 'bg-primary/20 ring-2 ring-primary'
                              : 'bg-secondary hover:bg-secondary/80'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nickname">昵称 / 代号</Label>
                    <Input
                      id="nickname"
                      value={newNickname}
                      onChange={(e) => setNewNickname(e.target.value)}
                      placeholder="给对方起个代号..."
                      className="bg-secondary border-border"
                      onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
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
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-muted-foreground">加载中...</div>
          </div>
        ) : characters.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 text-5xl">📋</div>
            <h2 className="mb-2 text-lg font-medium text-foreground">还没有角色</h2>
            <p className="mb-6 text-sm text-muted-foreground">
              点击「新增」开始记录你的社交情报
            </p>
            <Button
              onClick={() => setDialogOpen(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              + 新增角色
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {characters.map((char) => {
              const progress = calculateProgress(char.basic_info || {}, char.topics || {});
              const basicFilled = BASIC_INFO_FIELDS.filter(f => char.basic_info?.[f.key]?.trim()).length;
              const topicFilled = COMMON_TOPICS.filter(f => char.topics?.[f.key]?.trim()).length;

              return (
                <Link key={char.id} href={`/characters/${char.id}`}>
                  <Card className="group cursor-pointer border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5">
                    <CardContent className="p-4">
                      <div className="mb-3 flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-2xl">
                            {char.avatar_emoji}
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
          </div>
        )}
      </main>
    </div>
  );
}
