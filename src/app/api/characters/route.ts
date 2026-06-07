import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET /api/characters - list all characters
export async function GET() {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('characters')
    .select('id, nickname, avatar_emoji, basic_info, topics, created_at, updated_at')
    .order('updated_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// POST /api/characters - create a new character
export async function POST(request: NextRequest) {
  const body = await request.json();
  const { nickname, avatar_emoji } = body;

  if (!nickname || typeof nickname !== 'string' || nickname.trim().length === 0) {
    return NextResponse.json({ error: '昵称不能为空' }, { status: 400 });
  }

  // Check count limit (max 50)
  const client = getSupabaseClient();
  const { count, error: countError } = await client
    .from('characters')
    .select('*', { count: 'exact', head: true });

  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 500 });
  }

  if (count && count >= 50) {
    return NextResponse.json({ error: '最多只能创建50个角色' }, { status: 400 });
  }

  const { data, error } = await client
    .from('characters')
    .insert({
      nickname: nickname.trim(),
      avatar_emoji: avatar_emoji || '👤',
      basic_info: {},
      topics: {},
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
