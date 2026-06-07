import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const supabase = getSupabaseClient();

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data, error } = await supabase.from('en_daily_records').select('*').eq('character_id', id).order('record_date', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json();
  const authHeader = request.headers.get('x-session');
  const insertData: Record<string, unknown> = {
    character_id: parseInt(id),
    record_date: body.record_date,
    chat_progress: body.chat_progress || '',
    did_ask_back: body.did_ask_back || false,
    did_find_topic: body.did_find_topic || false,
    used_emoji: body.used_emoji || false,
    shared_photo: body.shared_photo || false,
    sent_voice: body.sent_voice || false,
    emotional_state: body.emotional_state || 'neutral',
    notes: body.notes || '',
  };
  if (authHeader) insertData.user_id = authHeader;
  const { data, error } = await supabase.from('en_daily_records').insert(insertData).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}
