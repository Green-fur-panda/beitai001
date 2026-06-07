import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/characters/[id]/notes - list custom notes
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const client = getSupabaseClient();

  const { data, error } = await client
    .from('custom_notes')
    .select('*')
    .eq('character_id', id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// POST /api/characters/[id]/notes - create custom note
export async function POST(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== 'string' || content.trim().length === 0) {
    return NextResponse.json({ error: '笔记内容不能为空' }, { status: 400 });
  }

  const client = getSupabaseClient();
  const { data, error } = await client
    .from('custom_notes')
    .insert({
      character_id: parseInt(id, 10),
      content: content.trim(),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
