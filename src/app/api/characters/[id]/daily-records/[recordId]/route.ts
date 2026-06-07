import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string; recordId: string }>;
}

// PUT /api/characters/[id]/daily-records/[recordId] - update daily record
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { recordId } = await params;
  const body = await request.json();
  const client = getSupabaseClient();

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.record_date !== undefined) updateData.record_date = body.record_date;
  if (body.chat_progress !== undefined) updateData.chat_progress = body.chat_progress;
  if (body.did_ask_back !== undefined) updateData.did_ask_back = body.did_ask_back;
  if (body.did_find_topic !== undefined) updateData.did_find_topic = body.did_find_topic;
  if (body.used_emoji !== undefined) updateData.used_emoji = body.used_emoji;
  if (body.shared_photo !== undefined) updateData.shared_photo = body.shared_photo;
  if (body.sent_voice !== undefined) updateData.sent_voice = body.sent_voice;
  if (body.emotional_state !== undefined) updateData.emotional_state = body.emotional_state;
  if (body.notes !== undefined) updateData.notes = body.notes;

  const { data, error } = await client
    .from('daily_records')
    .update(updateData)
    .eq('id', parseInt(recordId, 10))
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: '记录不存在' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

// DELETE /api/characters/[id]/daily-records/[recordId] - delete daily record
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { recordId } = await params;
  const client = getSupabaseClient();

  const { error } = await client
    .from('daily_records')
    .delete()
    .eq('id', parseInt(recordId, 10));

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
