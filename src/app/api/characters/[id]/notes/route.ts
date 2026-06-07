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

// GET /api/characters/[id]/notes - list custom notes
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const { data, error } = await client
    .from('custom_notes')
    .select('*')
    .eq('character_id', id)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// POST /api/characters/[id]/notes - create custom note
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { error: authError, user, client } = await authenticate(request);
  if (authError || !user || !client) return authError!;

  const { id } = await params;
  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return NextResponse.json({ error: '笔记内容不能为空' }, { status: 400 });
  }

  const { data, error } = await client
    .from('custom_notes')
    .insert({
      character_id: parseInt(id, 10),
      content: content.trim(),
      user_id: user.id,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
