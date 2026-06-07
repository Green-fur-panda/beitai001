import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string }>;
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

// GET /api/characters/[id]/daily-records - list daily records
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const { data, error } = await client
    .from('daily_records')
    .select('*')
    .eq('character_id', id)
    .eq('user_id', user.id)
    .order('record_date', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// POST /api/characters/[id]/daily-records - create daily record
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const body = await request.json();
  const { record_date, chat_progress, did_ask_back, did_find_topic, used_emoji, shared_photo, sent_voice, emotional_state, notes } = body;

  if (!record_date) {
    return NextResponse.json({ error: '日期不能为空' }, { status: 400 });
  }

  const { data, error } = await client
    .from('daily_records')
    .insert({
      character_id: parseInt(id, 10),
      user_id: user.id,
      record_date,
      chat_progress: chat_progress || null,
      did_ask_back: did_ask_back ?? null,
      did_find_topic: did_find_topic ?? null,
      used_emoji: used_emoji ?? null,
      shared_photo: shared_photo ?? null,
      sent_voice: sent_voice ?? null,
      emotional_state: emotional_state || null,
      notes: notes || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
