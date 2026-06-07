import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const supabase = getSupabaseClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { visitor_id, page, referrer, user_agent, is_logged_in } = body;
    const { error } = await supabase.from('en_page_views').insert({
      visitor_id: visitor_id || 'unknown',
      page: page || 'unknown',
      referrer: referrer || null,
      user_agent: user_agent || null,
      is_logged_in: is_logged_in || false,
    });
    if (error) console.error('Analytics insert error:', error.message);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
