'use client';

// LocalStorage data layer for anonymous (unauthenticated) usage

const STORAGE_KEY = 'tg_app_data';

interface LocalCharacter {
  id: number;
  nickname: string;
  basic_info: Record<string, string>;
  topics: Record<string, string>;
  created_at: string;
  updated_at: string;
}

interface LocalCustomNote {
  id: number;
  character_id: number;
  content: string;
  created_at: string;
  updated_at: string;
}

interface LocalDailyRecord {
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

interface LocalData {
  characters: LocalCharacter[];
  notes: LocalCustomNote[];
  dailyRecords: LocalDailyRecord[];
  nextId: number;
}

function getStore(): LocalData {
  if (typeof window === 'undefined') return { characters: [], notes: [], dailyRecords: [], nextId: 1 };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { characters: [], notes: [], dailyRecords: [], nextId: 1 };
}

function saveStore(data: LocalData): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function now(): string {
  return new Date().toISOString();
}

// Calculate score locally (same algorithm as server)
function calculateLocalScore(char: LocalCharacter, notes: LocalCustomNote[], dailyRecords: LocalDailyRecord[]): number {
  const SCORING = {
    basic_info_per_field: 2,
    topics_section_total: 20,
    note_per_item: 5,
    note_max: 15,
    daily_base_per_7days: 20,
    daily_bonus_per_7days: 10,
    did_ask_back: 3,
    did_find_topic: 2,
    used_emoji: 1,
    shared_photo: 3,
    sent_voice: 2,
  };
  const EMOTION_SCORES: Record<string, number> = {
    enthusiastic: 3, happy: 1, neutral: 0, cold: -1, annoyed: -3, ambiguous: 2,
  };

  const BASIC_INFO_FIELDS_COUNT = 15;
  const COMMON_TOPICS_COUNT = 20;

  const filledBasic = Object.values(char.basic_info || {}).filter((v: string) => v?.trim()).length;
  const filledTopics = Object.values(char.topics || {}).filter((v: string) => v?.trim()).length;

  const basicScore = filledBasic * SCORING.basic_info_per_field;
  const topicScore = Math.round((filledTopics / COMMON_TOPICS_COUNT) * SCORING.topics_section_total);
  const noteScore = Math.min(notes.length * SCORING.note_per_item, SCORING.note_max);

  const dayCount = dailyRecords.length;
  const dailyBase = dayCount >= 7 ? SCORING.daily_base_per_7days : Math.round((dayCount / 7) * SCORING.daily_base_per_7days);
  const dailyBonus = dayCount > 7 ? Math.floor((dayCount - 7) / 7) * SCORING.daily_bonus_per_7days : 0;

  let interactionScore = 0;
  for (const record of dailyRecords) {
    if (record.did_ask_back) interactionScore += SCORING.did_ask_back;
    if (record.did_find_topic) interactionScore += SCORING.did_find_topic;
    if (record.used_emoji) interactionScore += SCORING.used_emoji;
    if (record.shared_photo) interactionScore += SCORING.shared_photo;
    if (record.sent_voice) interactionScore += SCORING.sent_voice;
    if (record.emotional_state) {
      interactionScore += EMOTION_SCORES[record.emotional_state] || 0;
    }
  }

  return basicScore + topicScore + noteScore + dailyBase + dailyBonus + interactionScore;
}

// ===== Public API =====

export function getLocalCharacters(): (LocalCharacter & { score: number })[] {
  const store = getStore();
  return store.characters.map(char => {
    const charNotes = store.notes.filter(n => n.character_id === char.id);
    const charRecords = store.dailyRecords.filter(r => r.character_id === char.id);
    return { ...char, score: calculateLocalScore(char, charNotes, charRecords) };
  });
}

export function createLocalCharacter(nickname: string): LocalCharacter {
  const store = getStore();
  const char: LocalCharacter = {
    id: store.nextId,
    nickname,
    basic_info: {},
    topics: {},
    created_at: now(),
    updated_at: now(),
  };
  store.characters.unshift(char);
  store.nextId++;
  saveStore(store);
  return char;
}

export function getLocalCharacter(id: number): LocalCharacter | null {
  return getStore().characters.find(c => c.id === id) || null;
}

export function updateLocalCharacter(id: number, updates: Partial<Pick<LocalCharacter, 'nickname' | 'basic_info' | 'topics'>>): LocalCharacter | null {
  const store = getStore();
  const idx = store.characters.findIndex(c => c.id === id);
  if (idx === -1) return null;
  store.characters[idx] = { ...store.characters[idx], ...updates, updated_at: now() };
  saveStore(store);
  return store.characters[idx];
}

export function deleteLocalCharacter(id: number): boolean {
  const store = getStore();
  store.characters = store.characters.filter(c => c.id !== id);
  store.notes = store.notes.filter(n => n.character_id !== id);
  store.dailyRecords = store.dailyRecords.filter(r => r.character_id !== id);
  saveStore(store);
  return true;
}

export function getLocalNotes(characterId: number): LocalCustomNote[] {
  return getStore().notes.filter(n => n.character_id === characterId);
}

export function createLocalNote(characterId: number, content: string): LocalCustomNote {
  const store = getStore();
  const note: LocalCustomNote = {
    id: store.nextId,
    character_id: characterId,
    content,
    created_at: now(),
    updated_at: now(),
  };
  store.notes.unshift(note);
  store.nextId++;
  // Update character's updated_at
  const charIdx = store.characters.findIndex(c => c.id === characterId);
  if (charIdx !== -1) store.characters[charIdx].updated_at = now();
  saveStore(store);
  return note;
}

export function updateLocalNote(noteId: number, content: string): LocalCustomNote | null {
  const store = getStore();
  const idx = store.notes.findIndex(n => n.id === noteId);
  if (idx === -1) return null;
  store.notes[idx] = { ...store.notes[idx], content, updated_at: now() };
  saveStore(store);
  return store.notes[idx];
}

export function deleteLocalNote(noteId: number): boolean {
  const store = getStore();
  store.notes = store.notes.filter(n => n.id !== noteId);
  saveStore(store);
  return true;
}

export function getLocalDailyRecords(characterId: number): LocalDailyRecord[] {
  return getStore().dailyRecords.filter(r => r.character_id === characterId);
}

export function createLocalDailyRecord(characterId: number, data: Omit<LocalDailyRecord, 'id' | 'character_id' | 'created_at' | 'updated_at'>): LocalDailyRecord {
  const store = getStore();
  const record: LocalDailyRecord = {
    ...data,
    id: store.nextId,
    character_id: characterId,
    created_at: now(),
    updated_at: now(),
  };
  store.dailyRecords.unshift(record);
  store.nextId++;
  const charIdx = store.characters.findIndex(c => c.id === characterId);
  if (charIdx !== -1) store.characters[charIdx].updated_at = now();
  saveStore(store);
  return record;
}

export function deleteLocalDailyRecord(recordId: number): boolean {
  const store = getStore();
  store.dailyRecords = store.dailyRecords.filter(r => r.id !== recordId);
  saveStore(store);
  return true;
}

export function hasLocalData(): boolean {
  const store = getStore();
  return store.characters.length > 0 || store.notes.length > 0 || store.dailyRecords.length > 0;
}

// Migrate local data to server after login
export async function migrateLocalDataToServer(): Promise<void> {
  const store = getStore();

  // Get session token for authenticated requests
  let sessionToken = '';
  try {
    const { getSupabaseBrowserClientWithRetry } = await import('@/lib/supabase-browser');
    const supabase = await getSupabaseBrowserClientWithRetry();
    const { data: { session } } = await supabase.auth.getSession();
    sessionToken = session?.access_token || '';
  } catch {
    console.error('Failed to get session for migration');
    return;
  }

  if (!sessionToken) return;

  const headers = {
    'Content-Type': 'application/json',
    'x-session': sessionToken,
  };

  // Migrate characters first, keeping a mapping of old id -> new id
  const idMapping: Record<number, number> = {};

  for (const char of store.characters) {
    try {
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers,
        body: JSON.stringify({ nickname: char.nickname }),
      });
      const json = await res.json();
      if (json.data) {
        const newId = json.data.id;
        idMapping[char.id] = newId;

        // Update basic_info and topics
        if (Object.keys(char.basic_info || {}).length > 0 || Object.keys(char.topics || {}).length > 0) {
          await fetch(`/api/characters/${newId}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({ basic_info: char.basic_info, topics: char.topics }),
          });
        }
      }
    } catch (err) {
      console.error('Failed to migrate character:', err);
    }
  }

  // Migrate notes
  for (const note of store.notes) {
    const newCharId = idMapping[note.character_id];
    if (!newCharId) continue;
    try {
      await fetch(`/api/characters/${newCharId}/notes`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ content: note.content }),
      });
    } catch (err) {
      console.error('Failed to migrate note:', err);
    }
  }

  // Migrate daily records
  for (const record of store.dailyRecords) {
    const newCharId = idMapping[record.character_id];
    if (!newCharId) continue;
    try {
      await fetch(`/api/characters/${newCharId}/daily-records`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          record_date: record.record_date,
          chat_progress: record.chat_progress,
          did_ask_back: record.did_ask_back,
          did_find_topic: record.did_find_topic,
          used_emoji: record.used_emoji,
          shared_photo: record.shared_photo,
          sent_voice: record.sent_voice,
          emotional_state: record.emotional_state,
          notes: record.notes,
        }),
      });
    } catch (err) {
      console.error('Failed to migrate daily record:', err);
    }
  }

  // Clear local data after successful migration
  localStorage.removeItem(STORAGE_KEY);
}

export type { LocalCharacter, LocalCustomNote, LocalDailyRecord };
