"use client";

import { useState, useEffect } from "react";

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
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchStats = async () => {
    const res = await fetch("/api/admin/stats", { headers: { "x-admin-key": password } });
    if (res.ok) { const d = await res.json(); setStats(d); }
  };

  const handleLogin = () => {
    if (password === "wingman2026") {
      setAuthenticated(true);
      localStorage.setItem("en_admin_key", password);
    }
  };

  useEffect(() => {
    const savedKey = localStorage.getItem("en_admin_key");
    if (savedKey) { setPassword(savedKey); setAuthenticated(true); }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <h2 className="text-[#e8e6e3] text-lg font-medium text-center mb-4">Admin Dashboard</h2>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" className="w-full bg-[#1a1a1f] border border-[#2a2a30] rounded-lg px-4 py-3 text-[#e8e6e3] text-sm mb-3 focus:border-[#f5a623] focus:outline-none" onKeyDown={(e) => e.key === "Enter" && handleLogin()} />
          <button onClick={handleLogin} className="w-full bg-[#f5a623] text-[#0f0f11] py-3 rounded-lg text-sm font-medium">Enter</button>
        </div>
      </div>
    );
  }

  if (!stats) return <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center text-[#8a8690]">Loading...</div>;

  const convRate = stats.total_views > 0 ? ((stats.registered_users / stats.unique_visitors) * 100).toFixed(1) : "0";

  return (
    <div className="min-h-screen bg-[#0f0f11] p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-[#e8e6e3] text-xl font-semibold mb-6">Roster Tracker — Analytics</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Views", value: stats.total_views },
            { label: "Unique Visitors", value: stats.unique_visitors },
            { label: "Today Views", value: stats.today_views },
            { label: "Today Visitors", value: stats.today_unique_visitors },
            { label: "Signed-in Visits", value: stats.logged_in_visits },
            { label: "Registered Users", value: stats.registered_users },
            { label: "Targets Created", value: stats.total_characters },
            { label: "Signup Rate", value: `${convRate}%` },
          ].map((item) => (
            <div key={item.label} className="bg-[#1a1a1f] border border-[#2a2a30] rounded-lg p-4">
              <div className="text-[#8a8690] text-xs mb-1">{item.label}</div>
              <div className="text-[#e8e6e3] text-xl font-semibold">{item.value}</div>
            </div>
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-[#e8e6e3] text-sm font-medium mb-3">Last 7 Days</h3>
            <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[#2a2a30]"><th className="text-left text-[#8a8690] text-xs p-3">Date</th><th className="text-right text-[#8a8690] text-xs p-3">Views</th><th className="text-right text-[#8a8690] text-xs p-3">Visitors</th></tr></thead>
                <tbody>
                  {stats.daily_breakdown.map((d) => (
                    <tr key={d.date} className="border-b border-[#2a2a30]/50"><td className="text-[#e8e6e3] p-3">{d.date}</td><td className="text-[#e8e6e3] p-3 text-right">{d.views}</td><td className="text-[#e8e6e3] p-3 text-right">{d.unique_visitors}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3 className="text-[#e8e6e3] text-sm font-medium mb-3">Page Distribution</h3>
            <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-[#2a2a30]"><th className="text-left text-[#8a8690] text-xs p-3">Page</th><th className="text-right text-[#8a8690] text-xs p-3">Views</th></tr></thead>
                <tbody>
                  {Object.entries(stats.page_breakdown).map(([page, count]) => (
                    <tr key={page} className="border-b border-[#2a2a30]/50"><td className="text-[#e8e6e3] p-3">{page}</td><td className="text-[#e8e6e3] p-3 text-right">{count as number}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <p className="text-[#8a8690]/40 text-xs mt-6 text-center">Auto-refreshes every 30 seconds</p>
      </div>
    </div>
  );
}
