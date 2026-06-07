import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string; noteId: string }>;
}

// PUT /api/characters/[id]/notes/[noteId] - update custom note
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { noteId } = await params;
  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return NextResponse.json({ error: '笔记内容不能为空' }, { status: 400 });
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('custom_notes')
    .update({
      content: content.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', parseInt(noteId, 10))
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: '笔记不存在' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

// DELETE /api/characters/[id]/notes/[noteId] - delete custom note
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { noteId } = await params;
  const client = getSupabaseClient();

  const { error } = await client
    .from('custom_notes')
    .delete()
    .eq('id', parseInt(noteId, 10));

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
