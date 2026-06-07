import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/characters/[id]/daily-records - list daily records
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('daily_records')
    .select('*')
    .eq('character_id', id)
    .order('record_date', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// POST /api/characters/[id]/daily-records - create daily record
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const body = await request.json();
  const { record_date, chat_progress, did_ask_back, did_find_topic, used_emoji, shared_photo, sent_voice, emotional_state, notes } = body;

  if (!record_date) {
    return NextResponse.json({ error: '日期不能为空' }, { status: 400 });
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('daily_records')
    .insert({
      character_id: parseInt(id, 10),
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
