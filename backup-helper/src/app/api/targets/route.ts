import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const supabase = getSupabaseClient();

function calculateScore(character: Record<string, unknown>, notesCount: number, dailyRecords: Record<string, unknown>[]): number {
  let score = 0;
  // Basic info: 2 points each, 15 fields max 30
  const basicInfo = (character.basic_info as Record<string, string>) || {};
  const filledBasic = Object.values(basicInfo).filter(v => v && String(v).trim()).length;
  score += Math.min(filledBasic * 2, 30);
  // Topics: total 20 points, proportional
  const topics = (character.topics as Record<string, string>) || {};
  const filledTopics = Object.values(topics).filter(v => v && String(v).trim()).length;
  score += Math.round((filledTopics / 20) * 20);
  // Notes: 5 each, 3 max 15
  score += Math.min(notesCount * 5, 15);
  // Daily records base: 7 days = 20 points
  const totalDays = dailyRecords.length;
  if (totalDays > 0) {
    score += Math.min(Math.round((totalDays / 7) * 20), 20);
    // Extra: every 7 days beyond first = +10
    if (totalDays > 7) { score += Math.floor((totalDays - 7) / 7) * 10; }
    // Interaction bonuses
    dailyRecords.forEach(r => {
      if (r.did_ask_back) score += 3;
      if (r.did_find_topic) score += 2;
      if (r.used_emoji) score += 1;
      if (r.shared_photo) score += 3;
      if (r.sent_voice) score += 2;
      const state = r.emotional_state as string;
      if (state === 'enthusiastic') score += 3;
      else if (state === 'happy') score += 1;
      else if (state === 'flat') score += 0;
      else if (state === 'cold') score -= 1;
      else if (state === 'annoyed') score -= 3;
      else if (state === 'flirty') score += 2;
    });
  }
  return Math.max(score, 0);
}

export async function GET() {
  const { data, error } = await supabase.from('en_characters').select('*').order('updated_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const withScores = await Promise.all((data || []).map(async (c) => {
    const { count: notesCount } = await supabase.from('en_custom_notes').select('*', { count: 'exact', head: true }).eq('character_id', c.id);
    const { data: records } = await supabase.from('en_daily_records').select('*').eq('character_id', c.id);
    return { ...c, score: calculateScore(c, notesCount || 0, records || []) };
  }));
  return NextResponse.json({ data: withScores });
}

export async function POST(request: Request) {
  const body = await request.json();
  const authHeader = request.headers.get('x-session');
  const nickname = body.nickname;
  if (!nickname || !nickname.trim()) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  const insertData: Record<string, unknown> = { nickname: nickname.trim() };
  if (authHeader) { insertData.user_id = authHeader; }
  const { data, error } = await supabase.from('en_characters').insert(insertData).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}
