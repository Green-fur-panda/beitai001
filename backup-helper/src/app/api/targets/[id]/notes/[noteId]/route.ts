import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const supabase = getSupabaseClient();

export async function PUT(request: Request, { params }: { params: Promise<{ id: string; noteId: string }> }) {
  const { noteId } = await params;
  const body = await request.json();
  const { data, error } = await supabase.from('en_custom_notes').update({ content: body.content, updated_at: new Date().toISOString() }).eq('id', noteId).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string; noteId: string }> }) {
  const { noteId } = await params;
  const { error } = await supabase.from('en_custom_notes').delete().eq('id', noteId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
