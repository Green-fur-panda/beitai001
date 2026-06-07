import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { BASIC_INFO_FIELDS, COMMON_TOPICS, SCORING, EMOTIONAL_STATES } from '@/lib/constants';

interface DailyRecordRow {
  character_id: number;
  did_ask_back: boolean | null;
  did_find_topic: boolean | null;
  used_emoji: boolean | null;
  shared_photo: boolean | null;
  sent_voice: boolean | null;
  emotional_state: string | null;
}

function calculateScore(
  basicInfo: Record<string, string>,
  topics: Record<string, string>,
  noteCount: number,
  dailyRecordCount: number,
  dailyRecords: DailyRecordRow[]
): number {
  // 基础信息: 2分/项 × 15项 = 30分
  const basicFilled = BASIC_INFO_FIELDS.filter(f => basicInfo?.[f.key]?.trim()).length;
  const basicScore = basicFilled * SCORING.basic_info_per_field;

  // 常用话题: 总分20分，按比例计算
  const topicFilled = COMMON_TOPICS.filter(f => topics?.[f.key]?.trim()).length;
  const topicScore = Math.round((topicFilled / COMMON_TOPICS.length) * SCORING.topics_section_total);

  // 趣事记录: 每条5分，3条满分15分
  const noteScore = Math.min(SCORING.note_max, noteCount * SCORING.note_per_item);

  // 每日记录基础: 每7天20分
  const dailyBase = Math.round((dailyRecordCount / 7) * SCORING.daily_base_per_7days);

  // 每日互动加分（反问、找话题、表情包、照片、语音）
  let interactionScore = 0;
  for (const record of dailyRecords) {
    if (record.did_ask_back) interactionScore += SCORING.did_ask_back;
    if (record.did_find_topic) interactionScore += SCORING.did_find_topic;
    if (record.used_emoji) interactionScore += SCORING.used_emoji;
    if (record.shared_photo) interactionScore += SCORING.shared_photo;
    if (record.sent_voice) interactionScore += SCORING.sent_voice;
    const emotion = EMOTIONAL_STATES.find(e => e.value === record.emotional_state);
    if (emotion) interactionScore += emotion.score;
  }

  // 每日记录7天周期加分
  const dailyBonus = dailyRecordCount > 7 ? Math.floor((dailyRecordCount - 7) / 7) * SCORING.daily_bonus_per_7days : 0;

  return basicScore + topicScore + noteScore + dailyBase + interactionScore + dailyBonus;
}

async function authenticate(request: NextRequest) {
  const token = request.headers.get('x-session');
  if (!token) {
    return { error: NextResponse.json({ error: '请先登录' }, { status: 401 }), user: null, client: null };
  }
  const client = getSupabaseClient(token);
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) {
    return { error: NextResponse.json({ error: '认证失败' }, { status: 401 }), user: null, client: null };
  }
  return { error: null, user, client };
}

// GET /api/characters - list all characters with scores
export async function GET(request: NextRequest) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { data, error } = await client
    .from('characters')
    .select('id, nickname, basic_info, topics, created_at, updated_at')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Fetch note counts and full daily records for scoring
  const [notesRes, recordsRes] = await Promise.all([
    client.from('custom_notes').select('character_id').eq('user_id', user.id),
    client.from('daily_records').select('character_id, did_ask_back, did_find_topic, used_emoji, shared_photo, sent_voice, emotional_state').eq('user_id', user.id),
  ]);

  const noteCounts = new Map<number, number>();
  const recordCounts = new Map<number, number>();
  const recordsByChar = new Map<number, DailyRecordRow[]>();

  if (notesRes.data) {
    for (const n of notesRes.data) {
      noteCounts.set(n.character_id, (noteCounts.get(n.character_id) || 0) + 1);
    }
  }
  if (recordsRes.data) {
    for (const r of recordsRes.data) {
      recordCounts.set(r.character_id, (recordCounts.get(r.character_id) || 0) + 1);
      if (!recordsByChar.has(r.character_id)) recordsByChar.set(r.character_id, []);
      recordsByChar.get(r.character_id)!.push(r as DailyRecordRow);
    }
  }

  const charactersWithScores = (data || []).map(char => ({
    ...char,
    score: calculateScore(
      char.basic_info || {},
      char.topics || {},
      noteCounts.get(char.id) || 0,
      recordCounts.get(char.id) || 0,
      recordsByChar.get(char.id) || []
    ),
  }));

  return NextResponse.json({ data: charactersWithScores });
}

// POST /api/characters - create a new character
export async function POST(request: NextRequest) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const body = await request.json();
  const { nickname } = body;

  if (!nickname || typeof nickname !== 'string' || nickname.trim().length === 0) {
    return NextResponse.json({ error: '昵称不能为空' }, { status: 400 });
  }

  // Check count limit (max 50)
  const { count, error: countError } = await client
    .from('characters')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id);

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
      user_id: user.id,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
