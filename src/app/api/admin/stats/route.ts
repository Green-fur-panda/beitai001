import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

const ADMIN_PASSWORD = 'tiangou2026';

export async function GET(request: NextRequest) {
  try {
    const auth = request.headers.get('x-admin-key');
    if (auth !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const supabase = getSupabaseClient();

    // Total page views
    const { count: totalViews } = await supabase
      .from('page_views')
      .select('*', { count: 'exact', head: true });

    // Unique visitors
    const { data: uniqueData } = await supabase
      .from('page_views')
      .select('visitor_id');
    const uniqueVisitors = new Set(uniqueData?.map((r: { visitor_id: string }) => r.visitor_id)).size;

    // Today's views
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { count: todayViews } = await supabase
      .from('page_views')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today.toISOString());

    // Today's unique visitors
    const { data: todayUniqueData } = await supabase
      .from('page_views')
      .select('visitor_id')
      .gte('created_at', today.toISOString());
    const todayUniqueVisitors = new Set(todayUniqueData?.map((r: { visitor_id: string }) => r.visitor_id)).size;

    // Last 7 days daily stats
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const { data: dailyData } = await supabase
      .from('page_views')
      .select('created_at, visitor_id')
      .gte('created_at', sevenDaysAgo.toISOString());

    const dailyStats: Record<string, { views: number; visitors: Set<string> }> = {};
    for (const row of (dailyData || [])) {
      const day = (row.created_at as string).slice(0, 10);
      if (!dailyStats[day]) dailyStats[day] = { views: 0, visitors: new Set() };
      dailyStats[day].views++;
      dailyStats[day].visitors.add(row.visitor_id as string);
    }

    const dailyBreakdown = Object.entries(dailyStats)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, stat]) => ({ date, views: stat.views, unique_visitors: stat.visitors.size }));

    // Page breakdown
    const { data: pageData } = await supabase
      .from('page_views')
      .select('page');
    const pageBreakdown: Record<string, number> = {};
    for (const row of (pageData || [])) {
      pageBreakdown[row.page] = (pageBreakdown[row.page] || 0) + 1;
    }

    // Registered users count
    const { count: registeredUsers } = await supabase
      .from('characters')
      .select('user_id', { count: 'exact', head: true })
      .not('user_id', 'is', null);

    // Characters count
    const { count: totalCharacters } = await supabase
      .from('characters')
      .select('*', { count: 'exact', head: true });

    // Logged in visits
    const { count: loggedInVisits } = await supabase
      .from('page_views')
      .select('*', { count: 'exact', head: true })
      .eq('is_logged_in', true);

    return NextResponse.json({
      total_views: totalViews || 0,
      unique_visitors: uniqueVisitors || 0,
      today_views: todayViews || 0,
      today_unique_visitors: todayUniqueVisitors || 0,
      logged_in_visits: loggedInVisits || 0,
      registered_users: registeredUsers || 0,
      total_characters: totalCharacters || 0,
      daily_breakdown: dailyBreakdown,
      page_breakdown: pageBreakdown,
    });
  } catch (err) {
    console.error('Stats error:', err);
    return NextResponse.json({ error: '查询失败' }, { status: 500 });
  }
}
