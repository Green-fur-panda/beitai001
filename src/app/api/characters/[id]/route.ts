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

// GET /api/characters/[id] - get character detail
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const { data, error } = await client
    .from('characters')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: '目标不存在' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

// PUT /api/characters/[id] - update character
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const body = await request.json();

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.nickname !== undefined) updateData.nickname = body.nickname;
  if (body.basic_info !== undefined) updateData.basic_info = body.basic_info;
  if (body.topics !== undefined) updateData.topics = body.topics;

  const { data, error } = await client
    .from('characters')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: '目标不存在' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

// DELETE /api/characters/[id] - delete character
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const { error } = await client
    .from('characters')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
