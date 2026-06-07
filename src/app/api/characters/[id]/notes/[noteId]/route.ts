import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string; noteId: string }>;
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

// PUT /api/characters/[id]/notes/[noteId] - update custom note
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { noteId } = await params;
  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return NextResponse.json({ error: '笔记内容不能为空' }, { status: 400 });
  }

  const { data, error } = await client
    .from('custom_notes')
    .update({
      content: content.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', parseInt(noteId, 10))
    .eq('user_id', user.id)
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
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { noteId } = await params;
  const { error } = await client
    .from('custom_notes')
    .delete()
    .eq('id', parseInt(noteId, 10))
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
