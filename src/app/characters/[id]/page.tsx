'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BASIC_INFO_FIELDS, COMMON_TOPICS, EMOTIONAL_STATES, DAILY_INTERACTION_FIELDS } from '@/lib/constants';
import { authFetch, requireAuth } from '@/lib/auth-helpers';
import * as localStore from '@/lib/local-store';
import { useSupabaseConfig } from '@/lib/supabase-config-inject';

interface Character {
  id: number;
  nickname: string;
  basic_info: Record<string, string>;
  topics: Record<string, string>;
  score?: number;
  created_at: string;
  updated_at: string;
}

interface CustomNote {
  id: number;
  character_id: number;
  content: string;
  created_at: string;
  updated_at: string;
}

interface DailyRecord {
  id: number;
  character_id: number;
  record_date: string;
  chat_progress: string | null;
  did_ask_back: boolean | null;
  did_find_topic: boolean | null;
  used_emoji: boolean | null;
  shared_photo: boolean | null;
  sent_voice: boolean | null;
  emotional_state: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export default function CharacterDetailPage() {
  const params = useParams();
  const router = useRouter();
  const characterId = params.id as string;

  const [character, setCharacter] = useState<Character | null>(null);
  const [notes, setNotes] = useState<CustomNote[]>([]);
  const [dailyRecords, setDailyRecords] = useState<DailyRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameValue, setNicknameValue] = useState('');

  // Note creation
  const [newNoteContent, setNewNoteContent] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState('');

  // Daily record creation
  const [newRecordDate, setNewRecordDate] = useState(new Date().toISOString().split('T')[0]);
  const [newRecordProgress, setNewRecordProgress] = useState('');
  const [newRecordEmotion, setNewRecordEmotion] = useState('');
  const [newRecordNotes, setNewRecordNotes] = useState('');
  const [newRecordInteractions, setNewRecordInteractions] = useState<Record<string, string>>({});

  const { isLoading: configLoading } = useSupabaseConfig();
  const [authMode, setAuthMode] = useState<'checking' | 'anonymous' | 'authenticated'>('checking');

  useEffect(() => {
    if (configLoading) return;
    requireAuth().then(user => {
      setAuthMode(user ? 'authenticated' : 'anonymous');
    });
  }, [configLoading]);

  const fetchData = useCallback(async () => {
    if (authMode === 'checking') return;
    try {
      if (authMode === 'authenticated') {
        const [charRes, notesRes, recordsRes] = await Promise.all([
          authFetch(`/api/characters/${characterId}`),
          authFetch(`/api/characters/${characterId}/notes`),
          authFetch(`/api/characters/${characterId}/daily-records`),
        ]);
        const charJson = await charRes.json();
        const notesJson = await notesRes.json();
        const recordsJson = await recordsRes.json();

        if (charJson.data) {
          setCharacter(charJson.data);
          setNicknameValue(charJson.data.nickname);
      }
        if (notesJson.data) setNotes(notesJson.data);
        if (recordsJson.data) setDailyRecords(recordsJson.data);
      } else {
        // Anonymous mode - localStorage
        const localChar = localStore.getLocalCharacter(parseInt(characterId));
        if (localChar) {
          const charNotes = localStore.getLocalNotes(parseInt(characterId));
          const charRecords = localStore.getLocalDailyRecords(parseInt(characterId));
          const allChars = localStore.getLocalCharacters();
          const scoredChar = allChars.find(c => c.id === localChar.id);
          setCharacter({ ...localChar, score: scoredChar?.score || 0 });
          setNicknameValue(localChar.nickname);
        }
        setNotes(localStore.getLocalNotes(parseInt(characterId)));
        setDailyRecords(localStore.getLocalDailyRecords(parseInt(characterId)));
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }, [characterId, authMode]);

  useEffect(() => {
    if (configLoading || authMode === 'checking') return;
    fetchData();
  }, [fetchData, configLoading, authMode]);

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
          page: 'detail',
          referrer: document.referrer || undefined,
          is_logged_in: authMode === 'authenticated',
        }),
      }).catch(() => {});
    } catch {}
  }, [authMode]);

  // Basic info update
  const updateBasicInfo = async (key: string, value: string) => {
    if (!character) return;
    const newBasicInfo = { ...(character.basic_info || {}), [key]: value };
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ basic_info: newBasicInfo }),
        });
        const json = await res.json();
        if (json.data) setCharacter(json.data);
      } else {
        localStore.updateLocalCharacter(parseInt(characterId), { basic_info: newBasicInfo });
        setCharacter(prev => prev ? { ...prev, basic_info: newBasicInfo } : null);
      }
    } catch (err) {
      console.error('Failed to update basic info:', err);
    }
  };

  // Topic update
  const updateTopic = async (key: string, value: string) => {
    if (!character) return;
    const newTopics = { ...(character.topics || {}), [key]: value };
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topics: newTopics }),
        });
        const json = await res.json();
        if (json.data) setCharacter(json.data);
      } else {
        localStore.updateLocalCharacter(parseInt(characterId), { topics: newTopics });
        setCharacter(prev => prev ? { ...prev, topics: newTopics } : null);
      }
    } catch (err) {
      console.error('Failed to update topic:', err);
    }
  };

  // Nickname update
  const updateNickname = async () => {
    if (!nicknameValue.trim()) return;
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nickname: nicknameValue.trim() }),
        });
        const json = await res.json();
        if (json.data) setCharacter(json.data);
      } else {
        localStore.updateLocalCharacter(parseInt(characterId), { nickname: nicknameValue.trim() });
        setCharacter(prev => prev ? { ...prev, nickname: nicknameValue.trim() } : null);
      }
      setEditingNickname(false);
    } catch (err) {
      console.error('Failed to update nickname:', err);
    }
  };

  // Note CRUD
  const createNote = async () => {
    if (!newNoteContent.trim()) return;
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: newNoteContent.trim() }),
        });
        const json = await res.json();
        if (json.data) {
          setNotes(prev => [json.data, ...prev]);
          setNewNoteContent('');
        }
      } else {
        const newNote = localStore.createLocalNote(parseInt(characterId), newNoteContent.trim());
        setNotes(prev => [newNote, ...prev]);
        setNewNoteContent('');
      }
    } catch (err) {
      console.error('Failed to create note:', err);
    }
  };

  const updateNote = async (noteId: number) => {
    if (!editingNoteContent.trim()) return;
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}/notes/${noteId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: editingNoteContent.trim() }),
        });
        const json = await res.json();
        if (json.data) {
          setNotes(prev => prev.map(n => n.id === noteId ? json.data : n));
          setEditingNoteId(null);
        }
      } else {
        localStore.updateLocalNote(noteId, editingNoteContent.trim());
        setNotes(prev => prev.map(n => n.id === noteId ? { ...n, content: editingNoteContent.trim(), updated_at: new Date().toISOString() } : n));
        setEditingNoteId(null);
      }
    } catch (err) {
      console.error('Failed to update note:', err);
    }
  };

  const deleteNote = async (noteId: number) => {
    if (!confirm('确定删除这条笔记？')) return;
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}/notes/${noteId}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          setNotes(prev => prev.filter(n => n.id !== noteId));
        }
      } else {
        localStore.deleteLocalNote(noteId);
        setNotes(prev => prev.filter(n => n.id !== noteId));
      }
    } catch (err) {
      console.error('Failed to delete note:', err);
    }
  };

  // Daily record CRUD
  const createDailyRecord = async () => {
    if (!newRecordDate) return;
    try {
      const interactionData: Record<string, boolean | null> = {};
      for (const field of DAILY_INTERACTION_FIELDS) {
        const val = newRecordInteractions[field.key];
        interactionData[field.key] = val === 'yes' ? true : val === 'no' ? false : null;
      }
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}/daily-records`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            record_date: newRecordDate,
            chat_progress: newRecordProgress || null,
            ...interactionData,
            emotional_state: newRecordEmotion || null,
            notes: newRecordNotes || null,
          }),
        });
        const json = await res.json();
        if (json.data) {
          setDailyRecords(prev => [json.data, ...prev]);
          setNewRecordProgress('');
          setNewRecordEmotion('');
          setNewRecordNotes('');
          setNewRecordInteractions({});
        }
      } else {
        const newRecord = localStore.createLocalDailyRecord(parseInt(characterId), {
          record_date: newRecordDate,
          chat_progress: newRecordProgress || null,
          did_ask_back: interactionData.did_ask_back ?? null,
          did_find_topic: interactionData.did_find_topic ?? null,
          used_emoji: interactionData.used_emoji ?? null,
          shared_photo: interactionData.shared_photo ?? null,
          sent_voice: interactionData.sent_voice ?? null,
          emotional_state: newRecordEmotion || null,
          notes: newRecordNotes || null,
        });
        setDailyRecords(prev => [newRecord, ...prev]);
        setNewRecordProgress('');
        setNewRecordEmotion('');
        setNewRecordNotes('');
        setNewRecordInteractions({});
      }
    } catch (err) {
      console.error('Failed to create daily record:', err);
    }
  };

  const deleteDailyRecord = async (recordId: number) => {
    if (!confirm('确定删除这条记录？')) return;
    try {
      if (authMode === 'authenticated') {
        const res = await authFetch(`/api/characters/${characterId}/daily-records/${recordId}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          setDailyRecords(prev => prev.filter(r => r.id !== recordId));
        }
      } else {
        localStore.deleteLocalDailyRecord(recordId);
        setDailyRecords(prev => prev.filter(r => r.id !== recordId));
      }
    } catch (err) {
      console.error('Failed to delete daily record:', err);
    }
  };

  const getEmotionLabel = (value: string | null) => {
    if (!value) return null;
    return EMOTIONAL_STATES.find(e => e.value === value);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <div className="mb-4 text-5xl">🔍</div>
        <h2 className="mb-2 text-lg font-medium">目标不存在</h2>
        <Link href="/" className="text-sm text-primary hover:underline">返回首页</Link>
      </div>
    );
  }

  const basicFilled = BASIC_INFO_FIELDS.filter(f => character.basic_info?.[f.key]?.trim()).length;
  const topicFilled = COMMON_TOPICS.filter(f => character.topics?.[f.key]?.trim()).length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => router.push('/')}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>

          {/* Nickname - directly editable */}
          {editingNickname ? (
            <div className="flex items-center gap-2">
              <Input
                value={nicknameValue}
                onChange={(e) => setNicknameValue(e.target.value)}
                className="h-8 bg-secondary border-border text-sm"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && updateNickname()}
                onBlur={() => { setEditingNickname(false); setNicknameValue(character.nickname); }}
              />
              <Button size="sm" variant="ghost" onClick={updateNickname} className="h-8 text-primary">保存</Button>
            </div>
          ) : (
            <button
              onClick={() => setEditingNickname(true)}
              className="flex items-center gap-2 text-lg font-semibold text-foreground hover:text-primary transition-colors"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary/30 to-primary/10 text-sm font-semibold">
                {character.nickname.charAt(0).toUpperCase()}
              </span>
              {character.nickname}
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
            </button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <main className="mx-auto max-w-3xl px-4 py-4 sm:px-6">
        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="w-full bg-secondary/50 p-1">
            <TabsTrigger value="basic" className="flex-1 data-[state=active]:bg-card data-[state=active]:text-primary">
              <span className="hidden sm:inline">基础信息</span>
              <span className="sm:hidden">基础</span>
              <Badge variant="secondary" className="ml-1.5 bg-primary/10 text-primary text-[10px] px-1.5">
                {basicFilled}/{BASIC_INFO_FIELDS.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="topics" className="flex-1 data-[state=active]:bg-card data-[state=active]:text-primary">
              <span className="hidden sm:inline">常用话题</span>
              <span className="sm:hidden">话题</span>
              <Badge variant="secondary" className="ml-1.5 bg-primary/10 text-primary text-[10px] px-1.5">
                {topicFilled}/{COMMON_TOPICS.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="notes" className="flex-1 data-[state=active]:bg-card data-[state=active]:text-primary">
              趣事记录
            </TabsTrigger>
            <TabsTrigger value="daily" className="flex-1 data-[state=active]:bg-card data-[state=active]:text-primary">
              每日记录
            </TabsTrigger>
          </TabsList>

          {/* Basic Info Tab */}
          <TabsContent value="basic" className="mt-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">聊到就填，没聊到的留空</p>
              <p className="text-xs text-muted-foreground">已填写 {basicFilled}/{BASIC_INFO_FIELDS.length} 项</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {BASIC_INFO_FIELDS.map((field) => {
                const value = character.basic_info?.[field.key] || '';
                const isFilled = !!value.trim();
                return (
                  <div key={field.key} className="space-y-1.5">
                    <Label className={`text-xs font-medium ${isFilled ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {field.label}
                      {isFilled && <span className="ml-1.5 text-[10px] text-success">✓</span>}
                    </Label>
                    <Input
                      value={value}
                      onChange={(e) => updateBasicInfo(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className={`bg-secondary/50 border-border text-sm ${
                        !isFilled ? 'field-unfilled' : 'border-primary/20'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* Topics Tab */}
          <TabsContent value="topics" className="mt-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">聊到的话题，简单记录对方回答</p>
              <p className="text-xs text-muted-foreground">已记录 {topicFilled}/{COMMON_TOPICS.length} 项</p>
            </div>
            <div className="space-y-3">
              {COMMON_TOPICS.map((topic) => {
                const value = character.topics?.[topic.key] || '';
                const isFilled = !!value.trim();
                return (
                  <Card key={topic.key} className={`border-border bg-card/50 transition-all ${isFilled ? 'border-primary/20' : ''}`}>
                    <CardContent className="p-3">
                      <div className="mb-1.5 flex items-center gap-2">
                        <span className={`text-xs font-medium ${isFilled ? 'text-foreground' : 'text-muted-foreground'}`}>
                          {topic.label}
                        </span>
                        {isFilled && <span className="text-[10px] text-success">✓ 已记录</span>}
                        {!isFilled && <span className="text-[10px] text-muted-foreground">待聊</span>}
                      </div>
                      <Textarea
                        value={value}
                        onChange={(e) => updateTopic(topic.key, e.target.value)}
                        placeholder={topic.placeholder}
                        rows={2}
                        className={`bg-secondary/30 border-border text-sm resize-none ${
                          !isFilled ? 'field-unfilled' : ''
                        }`}
                      />
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Custom Notes Tab */}
          <TabsContent value="notes" className="mt-4">
            <div className="mb-3">
              <p className="text-xs text-muted-foreground">你们还聊了什么有趣的事？</p>
            </div>

            {/* Add note */}
            <Card className="mb-4 border-border bg-card/50">
              <CardContent className="p-3">
                <Textarea
                  value={newNoteContent}
                  onChange={(e) => setNewNoteContent(e.target.value)}
                  placeholder="记点什么有趣的... 他们还聊了什么有趣的事？"
                  rows={3}
                  className="bg-secondary/30 border-border text-sm resize-none"
                />
                <div className="mt-2 flex justify-end">
                  <Button
                    size="sm"
                    onClick={createNote}
                    disabled={!newNoteContent.trim()}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    添加笔记
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Notes list */}
            {notes.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                还没有趣事记录
              </div>
            ) : (
              <div className="space-y-2">
                {notes.map((note) => (
                  <Card key={note.id} className="border-border bg-card/50">
                    <CardContent className="p-3">
                      {editingNoteId === note.id ? (
                        <div className="space-y-2">
                          <Textarea
                            value={editingNoteContent}
                            onChange={(e) => setEditingNoteContent(e.target.value)}
                            rows={3}
                            className="bg-secondary/30 border-border text-sm resize-none"
                            autoFocus
                          />
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="ghost" onClick={() => setEditingNoteId(null)} className="h-7 text-xs">取消</Button>
                            <Button size="sm" onClick={() => updateNote(note.id)} className="h-7 bg-primary text-primary-foreground text-xs">保存</Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <p className="whitespace-pre-wrap text-sm text-foreground">{note.content}</p>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-[10px] text-muted-foreground">
                              {new Date(note.created_at).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <div className="flex gap-1">
                              <button
                                onClick={() => { setEditingNoteId(note.id); setEditingNoteContent(note.content); }}
                                className="rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                              </button>
                              <button
                                onClick={() => deleteNote(note.id)}
                                className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Daily Records Tab */}
          <TabsContent value="daily" className="mt-4">
            <div className="mb-3">
              <p className="text-xs text-muted-foreground">追踪每天的聊天进度和状态</p>
            </div>

            {/* Add daily record */}
            <Card className="mb-4 border-border bg-card/50">
              <CardHeader className="p-3 pb-2">
                <CardTitle className="text-sm font-medium">新增每日记录</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-3 pt-0">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">日期</Label>
                    <Input
                      type="date"
                      value={newRecordDate}
                      onChange={(e) => setNewRecordDate(e.target.value)}
                      className="bg-secondary/30 border-border text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">情绪状态</Label>
                    <Select value={newRecordEmotion} onValueChange={setNewRecordEmotion}>
                      <SelectTrigger className="bg-secondary/30 border-border text-sm">
                        <SelectValue placeholder="选择情绪..." />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {EMOTIONAL_STATES.map((state) => (
                          <SelectItem key={state.value} value={state.value}>
                            {state.emoji} {state.label} ({state.score > 0 ? '+' : ''}{state.score})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">聊天进度</Label>
                  <Textarea
                    value={newRecordProgress}
                    onChange={(e) => setNewRecordProgress(e.target.value)}
                    placeholder="今天聊到什么了？进展如何？"
                    rows={2}
                    className="bg-secondary/30 border-border text-sm resize-none"
                  />
                </div>
                {/* Interaction signals */}
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">互动信号（记录后计入评分）</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {DAILY_INTERACTION_FIELDS.map((field) => (
                      <div key={field.key} className="flex items-center justify-between rounded-md border border-border bg-secondary/20 px-3 py-2">
                        <span className="text-xs text-foreground">
                          {field.icon} {field.label}
                          <span className="ml-1 text-[10px] text-primary">+{field.score}</span>
                        </span>
                        <Select
                          value={newRecordInteractions[field.key] || ''}
                          onValueChange={(val) => setNewRecordInteractions(prev => ({ ...prev, [field.key]: val }))}
                        >
                          <SelectTrigger className="h-7 w-20 bg-secondary/50 border-border text-xs">
                            <SelectValue placeholder="—" />
                          </SelectTrigger>
                          <SelectContent className="bg-card border-border">
                            <SelectItem value="yes" className="text-xs">有</SelectItem>
                            <SelectItem value="no" className="text-xs">没有</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">备注</Label>
                  <Input
                    value={newRecordNotes}
                    onChange={(e) => setNewRecordNotes(e.target.value)}
                    placeholder="其他观察..."
                    className="bg-secondary/30 border-border text-sm"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    onClick={createDailyRecord}
                    disabled={!newRecordDate}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    添加记录
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Daily records list */}
            {dailyRecords.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                还没有每日记录
              </div>
            ) : (
              <div className="space-y-2">
                {dailyRecords.map((record) => {
                  const emotion = getEmotionLabel(record.emotional_state);
                  return (
                    <Card key={record.id} className="border-border bg-card/50">
                      <CardContent className="p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-medium text-primary">
                              {record.record_date}
                            </span>
                            {emotion && (
                              <Badge variant="secondary" className="bg-secondary text-xs">
                                {emotion.emoji} {emotion.label}
                              </Badge>
                            )}
                          </div>
                          <button
                            onClick={() => deleteDailyRecord(record.id)}
                            className="rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                          </button>
                        </div>
                        {/* Interaction signals */}
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {DAILY_INTERACTION_FIELDS.map((field) => {
                            const val = record[field.key as keyof DailyRecord];
                            if (val === true) return (
                              <Badge key={field.key} variant="secondary" className="bg-success/10 text-success text-[11px]">
                                {field.icon} {field.label}
                              </Badge>
                            );
                            if (val === false) return (
                              <Badge key={field.key} variant="secondary" className="bg-muted text-muted-foreground text-[11px]">
                                未{field.label.replace('对方', '').replace('主动', '')}
                              </Badge>
                            );
                            return null;
                          })}
                        </div>
                        {record.chat_progress && (
                          <p className="mb-1.5 text-sm text-foreground whitespace-pre-wrap">{record.chat_progress}</p>
                        )}
                        {record.notes && (
                          <p className="text-xs text-muted-foreground">备注: {record.notes}</p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
