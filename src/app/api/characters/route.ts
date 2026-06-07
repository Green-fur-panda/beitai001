import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { BASIC_INFO_FIELDS, COMMON_TOPICS } from '@/lib/constants';

function calculateScore(
  basicInfo: Record<string, string>,
  topics: Record<string, string>,
  noteCount: number,
  dailyRecordCount: number
): number {
  // Base score: 100 points total
  // 基础信息: 40 points (15 fields)
  const basicFilled = BASIC_INFO_FIELDS.filter(f => basicInfo?.[f.key]?.trim()).length;
  const basicScore = Math.round((basicFilled / BASIC_INFO_FIELDS.length) * 40);

  // 常用话题: 25 points (20 topics)
  const topicFilled = COMMON_TOPICS.filter(f => topics?.[f.key]?.trim()).length;
  const topicScore = Math.round((topicFilled / COMMON_TOPICS.length) * 25);

  // 趣事记录: 15 points (has at least 1 note)
  const noteScore = noteCount > 0 ? 15 : 0;

  // 每日记录基础: 20 points (has at least 1 record)
  const dailyBaseScore = dailyRecordCount > 0 ? 20 : 0;

  const baseScore = basicScore + topicScore + noteScore + dailyBaseScore;

  // Bonus: every 7 days of daily records adds 10 points
  const dailyBonus = Math.floor(dailyRecordCount / 7) * 10;

  return baseScore + dailyBonus;
}

// GET /api/characters - list all characters with scores
export async function GET() {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('characters')
    .select('id, nickname, basic_info, topics, created_at, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Fetch note counts and daily record counts for all characters
  const [notesRes, recordsRes] = await Promise.all([
    client.from('custom_notes').select('character_id'),
    client.from('daily_records').select('character_id'),
  ]);

  const noteCounts = new Map<number, number>();
  const recordCounts = new Map<number, number>();

  if (notesRes.data) {
    for (const n of notesRes.data) {
      noteCounts.set(n.character_id, (noteCounts.get(n.character_id) || 0) + 1);
    }
  }
  if (recordsRes.data) {
    for (const r of recordsRes.data) {
      recordCounts.set(r.character_id, (recordCounts.get(r.character_id) || 0) + 1);
    }
  }

  // Add score to each character
  const charactersWithScores = (data || []).map(char => ({
    ...char,
    score: calculateScore(
      char.basic_info || {},
      char.topics || {},
      noteCounts.get(char.id) || 0,
      recordCounts.get(char.id) || 0
    ),
  }));

  return NextResponse.json({ data: charactersWithScores });
}

// POST /api/characters - create a new character
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { nickname } = body;

  if (!nickname || typeof nickname !== 'string' || nickname.trim().length === 0) {
    return NextResponse.json({ error: '昵称不能为空' }, { status: 400 });
  }

  // Check count limit (max 50)
  const client = getSupabaseClient();
  const { count, error: countError } = await client
    .from('characters')
    .select('*', { count: 'exact', head: true });

  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 500 });
  }

  if (count && count >= 50) {
    return NextResponse.json({ error: '最多只能创建50个目标' }, { status: 400 });
  }

  const { data, error } = await client
    .from('characters')
    .insert({
      nickname: nickname.trim(),
      basic_info: {},
      topics: {},
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
