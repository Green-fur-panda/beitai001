// Local storage layer for anonymous mode (English version)

export interface LocalTarget {
  id: number;
  nickname: string;
  basic_info: Record<string, string>;
  topics: Record<string, string>;
  score: number;
  created_at: string;
  updated_at: string;
}

export interface LocalNote {
  id: number;
  character_id: number;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface LocalDailyRecord {
  id: number;
  character_id: number;
  record_date: string;
  chat_progress: string | null;
  did_ask_back: boolean;
  did_find_topic: boolean;
  used_emoji: boolean;
  shared_photo: boolean;
  sent_voice: boolean;
  emotional_state: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

const KEYS = {
  targets: 'rt_targets',
  notes: 'rt_notes',
  dailyRecords: 'rt_daily_records',
  nextId: 'rt_next_id',
  firstVisit: 'rt_first_visit',
  visitorId: 'rt_visitor_id',
};

function getNextId(): number {
  const id = parseInt(localStorage.getItem(KEYS.nextId) || '1', 10);
  localStorage.setItem(KEYS.nextId, String(id + 1));
  return id;
}

function getItems<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
}

function setItems<T>(key: string, items: T[]): void {
  localStorage.setItem(key, JSON.stringify(items));
}

// Targets
export function getLocalTargets(): LocalTarget[] { return getItems<LocalTarget>(KEYS.targets); }

export function createLocalTarget(nickname: string): LocalTarget {
  const targets = getLocalTargets();
  const target: LocalTarget = {
    id: getNextId(), nickname, basic_info: {}, topics: {}, score: 0,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  targets.push(target);
  setItems(KEYS.targets, targets);
  return target;
}

export function updateLocalTarget(id: number, updates: Partial<LocalTarget>): LocalTarget | null {
  const targets = getLocalTargets();
  const idx = targets.findIndex(t => t.id === id);
  if (idx === -1) return null;
  targets[idx] = { ...targets[idx], ...updates, updated_at: new Date().toISOString() };
  setItems(KEYS.targets, targets);
  return targets[idx];
}

export function deleteLocalTarget(id: number): void {
  setItems(KEYS.targets, getLocalTargets().filter(t => t.id !== id));
  setItems(KEYS.notes, getItems<LocalNote>(KEYS.notes).filter(n => n.character_id !== id));
  setItems(KEYS.dailyRecords, getItems<LocalDailyRecord>(KEYS.dailyRecords).filter(r => r.character_id !== id));
}

// Notes
export function getLocalNotes(characterId: number): LocalNote[] {
  return getItems<LocalNote>(KEYS.notes).filter(n => n.character_id === characterId);
}

export function createLocalNote(characterId: number, content: string): LocalNote {
  const notes = getItems<LocalNote>(KEYS.notes);
  const note: LocalNote = {
    id: getNextId(), character_id: characterId, content,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  notes.push(note);
  setItems(KEYS.notes, notes);
  return note;
}

export function updateLocalNote(id: number, content: string): LocalNote | null {
  const notes = getItems<LocalNote>(KEYS.notes);
  const idx = notes.findIndex(n => n.id === id);
  if (idx === -1) return null;
  notes[idx] = { ...notes[idx], content, updated_at: new Date().toISOString() };
  setItems(KEYS.notes, notes);
  return notes[idx];
}

export function deleteLocalNote(id: number): void {
  setItems(KEYS.notes, getItems<LocalNote>(KEYS.notes).filter(n => n.id !== id));
}

// Daily Records
export function getLocalDailyRecords(characterId: number): LocalDailyRecord[] {
  return getItems<LocalDailyRecord>(KEYS.dailyRecords).filter(r => r.character_id === characterId);
}

export function createLocalDailyRecord(characterId: number, data: Omit<LocalDailyRecord, 'id' | 'created_at' | 'updated_at' | 'character_id'>): LocalDailyRecord {
  const records = getItems<LocalDailyRecord>(KEYS.dailyRecords);
  const record: LocalDailyRecord = {
    id: getNextId(), character_id: characterId, ...data,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  };
  records.push(record);
  setItems(KEYS.dailyRecords, records);
  return record;
}

export function updateLocalDailyRecord(id: number, data: Partial<LocalDailyRecord>): LocalDailyRecord | null {
  const records = getItems<LocalDailyRecord>(KEYS.dailyRecords);
  const idx = records.findIndex(r => r.id === id);
  if (idx === -1) return null;
  records[idx] = { ...records[idx], ...data, updated_at: new Date().toISOString() };
  setItems(KEYS.dailyRecords, records);
  return records[idx];
}

export function deleteLocalDailyRecord(id: number): void {
  setItems(KEYS.dailyRecords, getItems<LocalDailyRecord>(KEYS.dailyRecords).filter(r => r.id !== id));
}

// Visitor tracking
export function getVisitorId(): string {
  let id = localStorage.getItem(KEYS.visitorId);
  if (!id) { id = 'v_' + Math.random().toString(36).slice(2, 12); localStorage.setItem(KEYS.visitorId, id); }
  return id;
}

export function getFirstVisitTime(): number {
  let t = localStorage.getItem(KEYS.firstVisit);
  if (!t) { t = String(Date.now()); localStorage.setItem(KEYS.firstVisit, t); }
  return parseInt(t, 10);
}

export function clearAllLocalData(): void {
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
}

// Score calculation (matches API logic)
export function calcScore(target: LocalTarget, notes: LocalNote[], dailyRecords: LocalDailyRecord[]): number {
  let score = 0;
  // Basic info: 2 pts each, max 30
  const filledBasic = Object.values(target.basic_info).filter(v => v && v.trim()).length;
  score += filledBasic * 2;
  // Topics: total 20, proportional
  const filledTopics = Object.values(target.topics).filter(v => v && v.trim()).length;
  score += Math.round((filledTopics / 20) * 20);
  // Notes: 5 pts each, 3 max = 15
  score += Math.min(15, notes.length * 5);
  // Daily records: 7 days = 20, proportional
  const days = dailyRecords.length;
  if (days > 0) {
    score += Math.min(20, Math.round((Math.min(days, 7) / 7) * 20));
    // Bonus: every 7 days over the first 7
    if (days > 7) {
      score += Math.floor((days - 7) / 7) * 10;
    }
  }
  // Interaction signals + emotional state
  for (const r of dailyRecords) {
    if (r.did_ask_back) score += 3;
    if (r.did_find_topic) score += 2;
    if (r.used_emoji) score += 1;
    if (r.shared_photo) score += 3;
    if (r.sent_voice) score += 2;
    if (r.emotional_state === 'enthusiastic') score += 3;
    else if (r.emotional_state === 'happy') score += 1;
    else if (r.emotional_state === 'flirty') score += 2;
    else if (r.emotional_state === 'cold') score -= 1;
    else if (r.emotional_state === 'annoyed') score -= 3;
  }
  return score;
}

// Aliases for page.tsx compatibility
export type LocalCharacter = LocalTarget;
export const loadCharacters = getLocalTargets;
export const createCharacter = createLocalTarget;
export const deleteCharacter = deleteLocalTarget;
export const updateCharacter = updateLocalTarget;
export const loadNotes = getLocalNotes;
export const createNote = createLocalNote;
export const updateNote = updateLocalNote;
export const deleteNote = deleteLocalNote;
export const loadDailyRecords = getLocalDailyRecords;
export const createDailyRecord = createLocalDailyRecord;
export const updateDailyRecord = updateLocalDailyRecord;
export const deleteDailyRecord = deleteLocalDailyRecord;
