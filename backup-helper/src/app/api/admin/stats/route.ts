import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const supabase = getSupabaseClient();
const ADMIN_KEY = process.env.ADMIN_KEY || 'wingman2026';

export async function GET(request: Request) {
  const key = request.headers.get('x-admin-key');
  if (key !== ADMIN_KEY) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { count: totalViews } = (await supabase.from('en_page_views').select('*', { count: 'exact', head: true })) as unknown as { count: number };
    const today = new Date().toISOString().split('T')[0];
    const { count: todayViews } = (await supabase.from('en_page_views').select('*', { count: 'exact', head: true }).gte('created_at', today)) as unknown as { count: number };
    const { data: uniqueData } = await supabase.from('en_page_views').select('visitor_id');
    const uniqueVisitors = new Set(uniqueData?.map((r: { visitor_id: string }) => r.visitor_id)).size;
    const { data: todayUniqueData } = await supabase.from('en_page_views').select('visitor_id').gte('created_at', today);
    const todayUnique = new Set(todayUniqueData?.map((r: { visitor_id: string }) => r.visitor_id)).size;
    const { count: loggedInVisits } = (await supabase.from('en_page_views').select('*', { count: 'exact', head: true }).eq('is_logged_in', true)) as unknown as { count: number };
    const { count: registeredUsers } = (await supabase.from('auth.users').select('*', { count: 'exact', head: true })) as unknown as { count: number };
    const { count: totalTargets } = (await supabase.from('en_characters').select('*', { count: 'exact', head: true })) as unknown as { count: number };

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: dailyData } = await supabase.from('en_page_views').select('created_at, visitor_id').gte('created_at', sevenDaysAgo);
    const dailyBreakdown: { date: string; views: number; unique_visitors: number }[] = [];
    if (dailyData) {
      const byDate: Record<string, { views: number; visitors: Set<string> }> = {};
      for (const r of dailyData as { created_at: string; visitor_id: string }[]) {
        const date = r.created_at.split('T')[0];
        if (!byDate[date]) byDate[date] = { views: 0, visitors: new Set() };
        byDate[date].views++;
        byDate[date].visitors.add(r.visitor_id);
      }
      for (const [date, v] of Object.entries(byDate)) {
        dailyBreakdown.push({ date, views: v.views, unique_visitors: v.visitors.size });
      }
      dailyBreakdown.sort((a, b) => a.date.localeCompare(b.date));
    }

    const { data: pageData } = await supabase.from('en_page_views').select('page');
    const pageBreakdown: Record<string, number> = {};
    if (pageData) { for (const r of pageData as { page: string }[]) { pageBreakdown[r.page] = (pageBreakdown[r.page] || 0) + 1; } }

    return NextResponse.json({
      total_views: totalViews || 0,
      unique_visitors: uniqueVisitors,
      today_views: todayViews || 0,
      today_unique_visitors: todayUnique,
      logged_in_visits: loggedInVisits || 0,
      registered_users: registeredUsers || 0,
      total_targets: totalTargets || 0,
      registration_rate: totalViews ? ((loggedInVisits || 0) / totalViews * 100).toFixed(1) : '0',
      daily_breakdown: dailyBreakdown,
      page_breakdown: pageBreakdown,
    });
  } catch (err) {
    console.error('Stats error:', err);
    return NextResponse.json({ error: 'Query failed' }, { status: 500 });
  }
}
