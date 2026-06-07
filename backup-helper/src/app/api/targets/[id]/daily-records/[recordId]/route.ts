import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const supabase = getSupabaseClient();

export async function PUT(request: Request, { params }: { params: Promise<{ id: string; recordId: string }> }) {
  const { recordId } = await params;
  const body = await request.json();
  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
  const fields = ['chat_progress', 'did_ask_back', 'did_find_topic', 'used_emoji', 'shared_photo', 'sent_voice', 'emotional_state', 'notes', 'record_date'];
  for (const f of fields) { if (body[f] !== undefined) updateData[f] = body[f]; }
  const { data, error } = await supabase.from('en_daily_records').update(updateData).eq('id', recordId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; recordId: string }> }) {
  const { recordId } = await params;
  const { error } = await supabase.from('en_daily_records').delete().eq('id', recordId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
