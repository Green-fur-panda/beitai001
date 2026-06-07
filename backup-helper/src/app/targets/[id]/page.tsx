"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { authFetch, getAuthMode, supabaseConfigReady } from "@/lib/auth-helpers";
import {
  loadCharacters,
  updateCharacter as localUpdate,
  loadNotes,
  createNote as localCreateNote,
  updateNote as localUpdateNote,
  deleteNote as localDeleteNote,
  loadDailyRecords,
  createDailyRecord as localCreateDaily,
  updateDailyRecord as localUpdateDaily,
  deleteDailyRecord as localDeleteDaily,
  type LocalCharacter,
  type LocalNote,
  type LocalDailyRecord,
} from "@/lib/local-store";
import {
  BASIC_INFO_FIELDS,
  TOPIC_LIST,
  EMOTIONAL_STATES,
  INTERACTION_SIGNALS,
  SCORE_TIERS,
} from "@/lib/constants";

type TabType = "basic_info" | "topics" | "fun_facts" | "daily_records";

interface ServerCharacter {
  id: number; nickname: string; basic_info: Record<string, string>; topics: Record<string, string>; created_at: string; updated_at: string; score?: number;
}
interface ServerNote { id: number; character_id: number; content: string; created_at: string; updated_at: string; }
interface ServerDaily { id: number; character_id: number; record_date: string; chat_progress: string | null; did_ask_back: boolean; did_find_topic: boolean; used_emoji: boolean; shared_photo: boolean; sent_voice: boolean; emotional_state: string; notes: string | null; created_at: string; updated_at: string; }

type Character = ServerCharacter | LocalCharacter;
type Note = ServerNote | LocalNote;
type Daily = ServerDaily | LocalDailyRecord;

export default function TargetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [id, setId] = useState<number>(0);
  const [authMode, setAuthMode] = useState<"checking" | "anonymous" | "logged_in">("checking");
  const [character, setCharacter] = useState<Character | null>(null);
  const [tab, setTab] = useState<TabType>("basic_info");
  const [notes, setNotes] = useState<Note[]>([]);
  const [dailyRecords, setDailyRecords] = useState<Daily[]>([]);
  const [editingNote, setEditingNote] = useState<number | null>(null);
  const [editNoteText, setEditNoteText] = useState("");
  const [newNote, setNewNote] = useState("");
  const [editingDaily, setEditingDaily] = useState<number | null>(null);
  const [editDailyData, setEditDailyData] = useState<Partial<Daily>>({});

  useEffect(() => { params.then((p) => setId(parseInt(p.id))); }, [params]);

  const loadData = useCallback(async () => {
    if (!id) return;
    const mode = await getAuthMode();
    setAuthMode(mode);
    if (mode === "logged_in") {
      const [cRes, nRes, dRes] = await Promise.all([
        authFetch(`/api/targets/${id}`),
        authFetch(`/api/targets/${id}/notes`),
        authFetch(`/api/targets/${id}/daily-records`),
      ]);
      if (cRes.ok) { const d = await cRes.json(); setCharacter(d.data); }
      if (nRes.ok) { const d = await nRes.json(); setNotes(d.data || []); }
      if (dRes.ok) { const d = await dRes.json(); setDailyRecords(d.data || []); }
    } else {
      const chars = loadCharacters();
      setCharacter(chars.find((c) => c.id === id) || null);
      setNotes(loadNotes(id));
      setDailyRecords(loadDailyRecords(id));
    }
  }, [id]);

  useEffect(() => { loadData(); }, [loadData]);

  // Track page view
  useEffect(() => {
    if (authMode === "checking" || !id) return;
    let visitorId = typeof window !== "undefined" ? localStorage.getItem("en_visitor_id") : null;
    if (!visitorId) { visitorId = "v_" + Math.random().toString(36).slice(2, 11); localStorage.setItem("en_visitor_id", visitorId); }
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitor_id: visitorId, page: "detail", is_logged_in: authMode === "logged_in" }),
    }).catch(() => {});
  }, [authMode, id]);

  const updateChar = async (updates: Partial<Character>) => {
    if (!character) return;
    if (authMode === "logged_in") {
      const res = await authFetch(`/api/targets/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (res.ok) { const d = await res.json(); setCharacter(d.data); }
    } else {
      localUpdate(id, updates as Partial<LocalCharacter>);
      const chars = loadCharacters();
      setCharacter(chars.find((c) => c.id === id) || null);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;
    if (authMode === "logged_in") {
      const res = await authFetch(`/api/targets/${id}/notes`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newNote.trim() }),
      });
      if (res.ok) { const d = await res.json(); setNotes((prev) => [...prev, d.data]); }
    } else {
      const n = localCreateNote(id, newNote.trim());
      setNotes((prev) => [...prev, n]);
    }
    setNewNote("");
  };

  const handleUpdateNote = async (noteId: number, content: string) => {
    if (authMode === "logged_in") {
      const res = await authFetch(`/api/targets/${id}/notes/${noteId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) { const d = await res.json(); setNotes((prev) => prev.map((n) => n.id === noteId ? d.data : n)); }
    } else {
      localUpdateNote(id, noteId, content);
      setNotes(loadNotes(id));
    }
    setEditingNote(null);
  };

  const handleDeleteNote = async (noteId: number) => {
    if (authMode === "logged_in") {
      await authFetch(`/api/targets/${id}/notes/${noteId}`, { method: "DELETE" });
    } else {
      localDeleteNote(id, noteId);
    }
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
  };

  const handleAddDaily = async (data: {
    record_date: string; chat_progress: string; did_ask_back: boolean; did_find_topic: boolean;
    used_emoji: boolean; shared_photo: boolean; sent_voice: boolean; emotional_state: string; notes: string;
  }) => {
    if (authMode === "logged_in") {
      const res = await authFetch(`/api/targets/${id}/daily-records`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) { const d = await res.json(); setDailyRecords((prev) => [d.data, ...prev]); }
    } else {
      const r = localCreateDaily(id, data);
      setDailyRecords((prev) => [r, ...prev]);
    }
  };

  const handleUpdateDaily = async (recordId: number, data: Partial<Daily>) => {
    if (authMode === "logged_in") {
      const res = await authFetch(`/api/targets/${id}/daily-records/${recordId}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) { const d = await res.json(); setDailyRecords((prev) => prev.map((r) => r.id === recordId ? d.data : r)); }
    } else {
      localUpdateDaily(id, recordId, data as Partial<LocalDailyRecord>);
      setDailyRecords(loadDailyRecords(id));
    }
    setEditingDaily(null);
  };

  const handleDeleteDaily = async (recordId: number) => {
    if (authMode === "logged_in") {
      await authFetch(`/api/targets/${id}/daily-records/${recordId}`, { method: "DELETE" });
    } else {
      localDeleteDaily(id, recordId);
    }
    setDailyRecords((prev) => prev.filter((r) => r.id !== recordId));
  };

  const tabs: { key: TabType; label: string }[] = [
    { key: "basic_info", label: "Basic Info" },
    { key: "topics", label: "Topics" },
    { key: "fun_facts", label: "Fun Facts" },
    { key: "daily_records", label: "Daily Log" },
  ];

  if (authMode === "checking" || !character) {
    return (
      <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center">
        <div className="text-[#8a8690] text-sm">Loading...</div>
      </div>
    );
  }

  const basicInfo = character.basic_info || {};
  const topics = character.topics || {};

  return (
    <div className="min-h-screen bg-[#0f0f11]">
      {/* Header */}
      <div className="border-b border-[#2a2a30]">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/" className="text-[#8a8690] hover:text-[#f5a623] transition-colors text-sm">← Back</Link>
          <div className="w-10 h-10 rounded-lg bg-[#f5a623]/20 text-[#f5a623] flex items-center justify-center font-semibold text-lg">
            {character.nickname.charAt(0).toUpperCase()}
          </div>
          <input
            value={character.nickname}
            onChange={(e) => updateChar({ nickname: e.target.value })}
            className="bg-transparent text-[#e8e6e3] text-lg font-medium focus:outline-none border-b border-transparent focus:border-[#f5a623] transition-colors"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-[#2a2a30]">
        <div className="max-w-3xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-3 text-sm whitespace-nowrap transition-colors border-b-2 ${
                tab === t.key
                  ? "text-[#f5a623] border-[#f5a623]"
                  : "text-[#8a8690] border-transparent hover:text-[#e8e6e3]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Basic Info Tab */}
        {tab === "basic_info" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {BASIC_INFO_FIELDS.map((field) => {
              const val = basicInfo[field.key] || "";
              const filled = val.trim() !== "";
              return (
                <div key={field.key} className="relative">
                  <label className={`text-xs mb-1 block ${filled ? "text-[#f5a623]" : "text-[#8a8690]"}`}>
                    {field.label}
                  </label>
                  <input
                    value={val}
                    onChange={(e) => updateChar({ basic_info: { ...basicInfo, [field.key]: e.target.value } })}
                    placeholder={field.placeholder || ""}
                    className={`w-full bg-[#0f0f11] rounded-lg px-3 py-2.5 text-sm focus:outline-none transition-colors ${
                      filled
                        ? "border border-[#f5a623]/40 text-[#e8e6e3] focus:border-[#f5a623]"
                        : "border border-dashed border-[#2a2a30] text-[#8a8690] focus:border-[#f5a623] placeholder-[#8a8690]/40"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Topics Tab */}
        {tab === "topics" && (
          <div className="space-y-3">
            {TOPIC_LIST.map((topic) => {
              const val = topics[topic.key] || "";
              const filled = val.trim() !== "";
              return (
                <div key={topic.key} className="bg-[#1a1a1f] rounded-lg p-4 border border-[#2a2a30]">
                  <label className={`text-sm font-medium mb-2 block ${filled ? "text-[#f5a623]" : "text-[#8a8690]"}`}>
                    {topic.label}
                  </label>
                  <input
                    value={val}
                    onChange={(e) => updateChar({ topics: { ...topics, [topic.key]: e.target.value } })}
                    placeholder="Their answer..."
                    className={`w-full bg-[#0f0f11] rounded px-3 py-2 text-sm focus:outline-none transition-colors ${
                      filled
                        ? "border border-[#f5a623]/30 text-[#e8e6e3] focus:border-[#f5a623]"
                        : "border border-dashed border-[#2a2a30] text-[#8a8690] focus:border-[#f5a623] placeholder-[#8a8690]/40"
                    }`}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Fun Facts Tab */}
        {tab === "fun_facts" && (
          <div>
            <p className="text-[#8a8690] text-sm mb-4">What else did you talk about? Jot down the fun stuff here.</p>
            {/* Add new */}
            <div className="flex gap-2 mb-4">
              <input
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
                placeholder="Add a fun fact..."
                className="flex-1 bg-[#0f0f11] border border-[#2a2a30] rounded-lg px-3 py-2.5 text-[#e8e6e3] text-sm focus:border-[#f5a623] focus:outline-none placeholder-[#8a8690]/40"
              />
              <button onClick={handleAddNote} className="bg-[#f5a623] hover:bg-[#e09510] text-[#0f0f11] px-4 py-2 rounded-lg text-sm font-medium transition-colors">Add</button>
            </div>
            {/* List */}
            <div className="space-y-2">
              {notes.map((note) => (
                <div key={note.id} className="bg-[#1a1a1f] border border-[#2a2a30] rounded-lg p-3 flex items-start gap-2 group">
                  {editingNote === note.id ? (
                    <div className="flex-1 flex gap-2">
                      <input value={editNoteText} onChange={(e) => setEditNoteText(e.target.value)} className="flex-1 bg-[#0f0f11] border border-[#f5a623] rounded px-2 py-1 text-[#e8e6e3] text-sm focus:outline-none" />
                      <button onClick={() => handleUpdateNote(note.id, editNoteText)} className="text-[#f5a623] text-xs hover:underline">Save</button>
                      <button onClick={() => setEditingNote(null)} className="text-[#8a8690] text-xs hover:underline">Cancel</button>
                    </div>
                  ) : (
                    <>
                      <span className="flex-1 text-[#e8e6e3] text-sm">{note.content}</span>
                      <div className="opacity-0 group-hover:opacity-100 flex gap-2 transition-opacity">
                        <button onClick={() => { setEditingNote(note.id); setEditNoteText(note.content); }} className="text-[#8a8690] hover:text-[#f5a623] text-xs">Edit</button>
                        <button onClick={() => handleDeleteNote(note.id)} className="text-[#8a8690] hover:text-red-400 text-xs">Del</button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {notes.length === 0 && <p className="text-[#8a8690]/50 text-sm text-center py-6">No fun facts yet. Add one above!</p>}
            </div>
          </div>
        )}

        {/* Daily Records Tab */}
        {tab === "daily_records" && (
          <div>
            {/* Add new daily record form */}
            <NewDailyRecordForm onSubmit={handleAddDaily} />
            {/* List */}
            <div className="mt-6 space-y-3">
              {dailyRecords.map((record) => (
                <DailyRecordCard
                  key={record.id}
                  record={record}
                  editing={editingDaily === record.id}
                  editData={editDailyData}
                  onEdit={() => { setEditingDaily(record.id); setEditDailyData({ ...record }); }}
                  onSave={() => handleUpdateDaily(record.id, editDailyData)}
                  onCancel={() => setEditingDaily(null)}
                  onChange={(data) => setEditDailyData((prev) => ({ ...prev, ...data }))}
                  onDelete={() => handleDeleteDaily(record.id)}
                />
              ))}
              {dailyRecords.length === 0 && <p className="text-[#8a8690]/50 text-sm text-center py-6">No daily logs yet. Start tracking above!</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NewDailyRecordForm({ onSubmit }: { onSubmit: (data: {
  record_date: string; chat_progress: string; did_ask_back: boolean; did_find_topic: boolean;
  used_emoji: boolean; shared_photo: boolean; sent_voice: boolean; emotional_state: string; notes: string;
}) => void }) {
  const today = new Date().toISOString().split("T")[0];
  const [date, setDate] = useState(today);
  const [progress, setProgress] = useState("");
  const [signals, setSignals] = useState<Record<string, boolean>>({});
  const [emotion, setEmotion] = useState("neutral");
  const [notes, setNotes] = useState("");

  const handleSubmit = () => {
    if (!date) return;
    onSubmit({
      record_date: date,
      chat_progress: progress,
      did_ask_back: !!signals.did_ask_back,
      did_find_topic: !!signals.did_find_topic,
      used_emoji: !!signals.used_emoji,
      shared_photo: !!signals.shared_photo,
      sent_voice: !!signals.sent_voice,
      emotional_state: emotion,
      notes,
    });
    setProgress(""); setSignals({}); setEmotion("neutral"); setNotes("");
  };

  return (
    <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-4">
      <h4 className="text-[#e8e6e3] text-sm font-medium mb-3">New Daily Log</h4>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="text-[#8a8690] text-xs mb-1 block">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623]" />
        </div>
        <div>
          <label className="text-[#8a8690] text-xs mb-1 block">Emotional State</label>
          <select value={emotion} onChange={(e) => setEmotion(e.target.value)} className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623]">
            {EMOTIONAL_STATES.map((s) => <option key={s.value} value={s.value}>{s.label} ({s.score > 0 ? `+${s.score}` : s.score})</option>)}
          </select>
        </div>
      </div>
      <div className="mb-3">
        <label className="text-[#8a8690] text-xs mb-1 block">Chat Progress</label>
        <input value={progress} onChange={(e) => setProgress(e.target.value)} placeholder="How did the conversation go today?" className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623] placeholder-[#8a8690]/40" />
      </div>
      <div className="mb-3">
        <label className="text-[#8a8690] text-xs mb-2 block">Interaction Signals</label>
        <div className="flex flex-wrap gap-2">
          {INTERACTION_SIGNALS.map((sig) => (
            <button
              key={sig.key}
              onClick={() => setSignals((prev) => ({ ...prev, [sig.key]: !prev[sig.key] }))}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                signals[sig.key]
                  ? "border-[#f5a623] bg-[#f5a623]/15 text-[#f5a623]"
                  : "border-[#2a2a30] text-[#8a8690] hover:border-[#8a8690]"
              }`}
            >
              {sig.label} (+{sig.score})
            </button>
          ))}
        </div>
      </div>
      <div className="mb-3">
        <label className="text-[#8a8690] text-xs mb-1 block">Notes</label>
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any extra thoughts..." className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623] placeholder-[#8a8690]/40" />
      </div>
      <button onClick={handleSubmit} className="w-full bg-[#f5a623] hover:bg-[#e09510] text-[#0f0f11] py-2 rounded-lg text-sm font-medium transition-colors">
        Save Daily Log
      </button>
    </div>
  );
}

function DailyRecordCard({ record, editing, editData, onEdit, onSave, onCancel, onChange, onDelete }: {
  record: Daily; editing: boolean; editData: Partial<Daily>;
  onEdit: () => void; onSave: () => void; onCancel: () => void;
  onChange: (data: Partial<Daily>) => void; onDelete: () => void;
}) {
  if (editing) {
    return (
      <div className="bg-[#1a1a1f] border border-[#f5a623]/30 rounded-xl p-4">
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-[#8a8690] text-xs mb-1 block">Date</label>
            <input type="date" value={editData.record_date || ""} onChange={(e) => onChange({ record_date: e.target.value })} className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623]" />
          </div>
          <div>
            <label className="text-[#8a8690] text-xs mb-1 block">Emotional State</label>
            <select value={editData.emotional_state || "neutral"} onChange={(e) => onChange({ emotional_state: e.target.value })} className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623]">
              {EMOTIONAL_STATES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
        </div>
        <div className="mb-3">
          <label className="text-[#8a8690] text-xs mb-1 block">Chat Progress</label>
          <input value={editData.chat_progress || ""} onChange={(e) => onChange({ chat_progress: e.target.value })} className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded px-3 py-2 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623]" />
        </div>
        <div className="flex flex-wrap gap-2 mb-3">
          {INTERACTION_SIGNALS.map((sig) => (
            <button
              key={sig.key}
              onClick={() => onChange({ [sig.key]: !(editData as Record<string, unknown>)[sig.key] })}
              className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                (editData as Record<string, unknown>)[sig.key]
                  ? "border-[#f5a623] bg-[#f5a623]/15 text-[#f5a623]"
                  : "border-[#2a2a30] text-[#8a8690]"
              }`}
            >
              {sig.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={onSave} className="flex-1 bg-[#f5a623] text-[#0f0f11] py-2 rounded-lg text-sm font-medium">Save</button>
          <button onClick={onCancel} className="flex-1 border border-[#2a2a30] text-[#8a8690] py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </div>
    );
  }

  const emotionState = EMOTIONAL_STATES.find((s) => s.value === record.emotional_state);

  return (
    <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-4 group">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[#e8e6e3] text-sm font-medium">{record.record_date}</span>
        <div className="flex items-center gap-2">
          {emotionState && (
            <span className="text-xs px-2 py-0.5 rounded-full border" style={{
              color: emotionState.score > 0 ? "#4ecdc4" : emotionState.score < 0 ? "#e8927c" : "#8a8690",
              borderColor: emotionState.score > 0 ? "#4ecdc444" : emotionState.score < 0 ? "#e8927c44" : "#2a2a30",
              backgroundColor: emotionState.score > 0 ? "#4ecdc415" : emotionState.score < 0 ? "#e8927c15" : "transparent",
            }}>
              {emotionState.label} ({emotionState.score > 0 ? `+${emotionState.score}` : emotionState.score})
            </span>
          )}
          <div className="opacity-0 group-hover:opacity-100 flex gap-2 transition-opacity">
            <button onClick={onEdit} className="text-[#8a8690] hover:text-[#f5a623] text-xs">Edit</button>
            <button onClick={onDelete} className="text-[#8a8690] hover:text-red-400 text-xs">Del</button>
          </div>
        </div>
      </div>
      {record.chat_progress && <p className="text-[#e8e6e3] text-sm mb-2">{record.chat_progress}</p>}
      <div className="flex flex-wrap gap-1.5">
        {INTERACTION_SIGNALS.map((sig) => {
          const active = (record as Record<string, unknown>)[sig.key] as boolean;
          if (!active) return null;
          return (
            <span key={sig.key} className="text-xs px-2 py-0.5 rounded-full bg-[#f5a623]/15 text-[#f5a623] border border-[#f5a623]/30">
              {sig.label} +{sig.score}
            </span>
          );
        })}
      </div>
      {record.notes && <p className="text-[#8a8690] text-xs mt-2">{record.notes}</p>}
    </div>
  );
}
