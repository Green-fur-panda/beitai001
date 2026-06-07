import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string; recordId: string }>;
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

// PUT /api/characters/[id]/daily-records/[recordId] - update daily record
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { recordId } = await params;
  const body = await request.json();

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
    .eq('user_id', user.id)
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
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { recordId } = await params;
  const { error } = await client
    .from('daily_records')
    .delete()
    .eq('id', parseInt(recordId, 10))
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
