'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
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
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  const [lastUpdate, setLastUpdate] = useState<string>('');
  const router = useRouter();
  const fetchingRef = useRef(false);

  const fetchStats = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) {
        setError('查询失败');
        return;
      }
      const data = await res.json();
      setStats(data);
      setLastUpdate(new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setError('');
    } catch {
      setError('查询失败');
    } finally {
      fetchingRef.current = false;
    }
  }, []);

  // Initial fetch
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Auto refresh every 30s
  useEffect(() => {
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  if (!stats) {
    return (
      <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center">
        <div className="text-[#8a8690]">加载中...</div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center">
        <div className="text-red-400">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f11] p-4 sm:p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-semibold text-[#e8e6e3]">舔狗辅助器 · 运营数据</h1>
          <div className="flex items-center gap-3">
            <span className="text-[#8a8690]/40 text-xs">最后更新 {lastUpdate}</span>
            <button
              onClick={fetchStats}
              className="text-[#8a8690] text-xs hover:text-[#e8e6e3] transition-colors"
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

        {/* Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">总访问量</div>
            <div className="text-2xl font-semibold text-[#f5a623]">{stats.total_views}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">独立访客</div>
            <div className="text-2xl font-semibold text-[#4ecdc4]">{stats.unique_visitors}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">今日访问</div>
            <div className="text-2xl font-semibold text-[#e8927c]">{stats.today_views}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">今日访客</div>
            <div className="text-2xl font-semibold text-[#e8927c]">{stats.today_unique_visitors}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">注册用户</div>
            <div className="text-2xl font-semibold text-[#4ecdc4]">{stats.registered_users}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">登录访问次数</div>
            <div className="text-2xl font-semibold text-[#4ecdc4]">{stats.logged_in_visits}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">目标总数</div>
            <div className="text-2xl font-semibold text-[#f5a623]">{stats.total_characters}</div>
          </div>
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5">
            <div className="text-[#8a8690] text-xs mb-1">注册转化率</div>
            <div className="text-2xl font-semibold text-[#f5a623]">{stats.unique_visitors > 0 ? ((stats.registered_users / stats.unique_visitors) * 100).toFixed(1) + '%' : '0.0%'}</div>
          </div>
        </div>

        {/* 7-Day Trend */}
        <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5 mb-6">
          <h2 className="text-sm font-medium text-[#e8e6e3] mb-4">近7天趋势</h2>
          <div className="space-y-2">
            <div className="grid grid-cols-3 text-xs text-[#8a8690] pb-2 border-b border-[#2a2a30]">
              <span>日期</span>
              <span className="text-center">访问量</span>
              <span className="text-right">独立访客</span>
            </div>
            {stats.daily_breakdown.map((day) => (
              <div key={day.date} className="grid grid-cols-3 text-sm py-1">
                <span className="text-[#8a8690]">{day.date}</span>
                <span className="text-center text-[#f5a623] font-medium">{day.views}</span>
                <span className="text-right text-[#4ecdc4] font-medium">{day.unique_visitors}</span>
              </div>
            ))}
            {stats.daily_breakdown.length === 0 && (
              <div className="text-center text-[#8a8690] text-xs py-4">暂无数据</div>
            )}
          </div>
        </div>

        {/* Page Breakdown */}
        <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5 mb-6">
          <h2 className="text-sm font-medium text-[#e8e6e3] mb-4">页面分布</h2>
          <div className="space-y-3">
            {Object.entries(stats.page_breakdown)
              .sort(([, a], [, b]) => b - a)
              .map(([page, count]) => {
                const maxCount = Math.max(...Object.values(stats.page_breakdown));
                const width = maxCount > 0 ? (count / maxCount) * 100 : 0;
                return (
                  <div key={page} className="flex items-center gap-3">
                    <span className="text-xs text-[#8a8690] w-16 shrink-0">{page}</span>
                    <div className="flex-1 bg-[#0f0f11] rounded-full h-4 overflow-hidden">
                      <div
                        className="h-full bg-[#f5a623]/30 rounded-full"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                    <span className="text-xs text-[#e8e6e3] font-medium w-8 text-right">{count}</span>
                  </div>
                );
              })}
          </div>
        </div>

        <p className="text-center text-[#8a8690]/50 text-xs">数据每30秒自动刷新</p>
      </div>
    </div>
  );
}
