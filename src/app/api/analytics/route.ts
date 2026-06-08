import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { visitor_id, page, referrer, is_logged_in } = body as {
      visitor_id?: string;
      page?: string;
      referrer?: string;
      is_logged_in?: boolean;
    };

    if (!visitor_id || !page) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const supabase = getSupabaseClient();

    // Dedup: skip if same visitor + page within 5 minutes
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from('page_views')
      .select('id')
      .eq('visitor_id', visitor_id)
      .eq('page', page)
      .gte('created_at', fiveMinAgo)
      .limit(1);

    if (recent && recent.length > 0) {
      return NextResponse.json({ ok: true, dedup: true });
    }

    const { error } = await supabase.from('page_views').insert({
      visitor_id,
      page,
      referrer: referrer || null,
      user_agent: request.headers.get('user-agent') || null,
      is_logged_in: is_logged_in || false,
    });

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Analytics error:', err);
    return NextResponse.json({ ok: true }); // silently fail
  }
}
