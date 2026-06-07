import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/characters/[id] - get character detail
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('characters')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: '角色不存在' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

// PUT /api/characters/[id] - update character
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const body = await request.json();
  const client = getSupabaseClient();

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.nickname !== undefined) updateData.nickname = body.nickname;
  if (body.avatar_emoji !== undefined) updateData.avatar_emoji = body.avatar_emoji;
  if (body.basic_info !== undefined) updateData.basic_info = body.basic_info;
  if (body.topics !== undefined) updateData.topics = body.topics;

  const { data, error } = await client
    .from('characters')
    .update(updateData)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: '角色不存在' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

// DELETE /api/characters/[id] - delete character
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const client = getSupabaseClient();

  const { error } = await client
    .from('characters')
    .delete()
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
