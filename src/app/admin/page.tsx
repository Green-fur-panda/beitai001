'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface Stats {
  total_views: number;
  unique_visitors: number;
  today_views: number;
  today_unique_visitors: number;
  logged_in_visits: number;
  registered_users: number;
  total_characters: number;
  daily_breakdown: { date: string; views: number; unique_visitors: number }[];
  page_breakdown: Record<string, number>;
}

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const fetchStats = async (key: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/stats', {
        headers: { 'x-admin-key': key },
      });
      if (!res.ok) {
        setError('密码错误');
        setLoading(false);
        return;
      }
      const data = await res.json();
      setStats(data);
      setAuthenticated(true);
    } catch {
      setError('查询失败');
    }
    setLoading(false);
  };

  const handleLogin = () => {
    fetchStats(password);
  };

  const refresh = () => {
    if (authenticated) fetchStats(password);
  };

  // Auto refresh every 30s
  useEffect(() => {
    if (!authenticated) return;
    const interval = setInterval(refresh, 30000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center">
        <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-8 w-full max-w-sm">
          <h1 className="text-lg font-semibold text-[#e8e6e3] mb-6 text-center">管理后台</h1>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
            placeholder="输入管理密码"
            className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded-lg px-4 py-3 text-[#e8e6e3] text-sm focus:outline-none focus:border-[#f5a623] mb-4"
          />
          {error && <p className="text-red-400 text-xs mb-3">{error}</p>}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full bg-[#f5a623] text-[#0f0f11] font-semibold py-3 rounded-lg text-sm hover:bg-[#e8927c] transition-colors disabled:opacity-50"
          >
            {loading ? '验证中...' : '进入'}
          </button>
          <button
            onClick={() => router.push('/')}
            className="w-full mt-3 text-[#8a8690] text-xs hover:text-[#e8e6e3] transition-colors"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  const statCard = (label: string, value: string | number, color = '#f5a623') => (
    <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
      <div className="text-[#8a8690] text-xs mb-1">{label}</div>
      <div className="text-2xl font-semibold" style={{ color }}>{value}</div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0f0f11] p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold text-[#e8e6e3]">舔狗辅助器 · 运营数据</h1>
        <div className="flex gap-3">
          <button
            onClick={refresh}
            className="text-[#8a8690] text-xs hover:text-[#f5a623] transition-colors"
          >
            刷新
          </button>
          <button
            onClick={() => router.push('/')}
            className="text-[#8a8690] text-xs hover:text-[#e8e6e3] transition-colors"
          >
            返回首页
          </button>
        </div>
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {statCard('总访问量', stats!.total_views)}
        {statCard('独立访客', stats!.unique_visitors, '#4ecdc4')}
        {statCard('今日访问', stats!.today_views, '#e8927c')}
        {statCard('今日访客', stats!.today_unique_visitors, '#e8927c')}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {statCard('注册用户', stats!.registered_users, '#4ecdc4')}
        {statCard('登录访问次数', stats!.logged_in_visits, '#4ecdc4')}
        {statCard('目标总数', stats!.total_characters)}
        {statCard('注册转化率', stats!.unique_visitors > 0 ? `${((stats!.registered_users / stats!.unique_visitors) * 100).toFixed(1)}%` : '-')}
      </div>

      {/* Daily breakdown */}
      <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-6 mb-8">
        <h2 className="text-sm font-semibold text-[#e8e6e3] mb-4">近7天趋势</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[#8a8690] text-xs border-b border-[#2a2a30]">
                <th className="text-left py-2 font-normal">日期</th>
                <th className="text-right py-2 font-normal">访问量</th>
                <th className="text-right py-2 font-normal">独立访客</th>
              </tr>
            </thead>
            <tbody>
              {stats!.daily_breakdown.map((day) => (
                <tr key={day.date} className="border-b border-[#2a2a30]/50">
                  <td className="py-2 text-[#e8e6e3]">{day.date}</td>
                  <td className="py-2 text-right text-[#f5a623]">{day.views}</td>
                  <td className="py-2 text-right text-[#4ecdc4]">{day.unique_visitors}</td>
                </tr>
              ))}
              {stats!.daily_breakdown.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-[#8a8690]">暂无数据</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Page breakdown */}
      <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-6 mb-8">
        <h2 className="text-sm font-semibold text-[#e8e6e3] mb-4">页面分布</h2>
        <div className="space-y-3">
          {Object.entries(stats!.page_breakdown)
            .sort(([, a], [, b]) => b - a)
            .map(([page, count]) => {
              const maxCount = Math.max(...Object.values(stats!.page_breakdown));
              const width = maxCount > 0 ? (count / maxCount) * 100 : 0;
              return (
                <div key={page} className="flex items-center gap-3">
                  <span className="text-[#8a8690] text-xs w-24 truncate">{page}</span>
                  <div className="flex-1 h-6 bg-[#0f0f11] rounded overflow-hidden">
                    <div
                      className="h-full bg-[#f5a623]/30 rounded"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className="text-[#e8e6e3] text-xs w-10 text-right">{count}</span>
                </div>
              );
            })}
          {Object.keys(stats!.page_breakdown).length === 0 && (
            <p className="text-[#8a8690] text-xs text-center py-4">暂无数据</p>
          )}
        </div>
      </div>

      <p className="text-[#8a8690] text-xs text-center">数据每30秒自动刷新 · 管理密码请勿泄露</p>
    </div>
  );
}
