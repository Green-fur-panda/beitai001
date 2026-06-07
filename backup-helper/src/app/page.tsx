"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { authFetch, getAuthMode, supabaseConfigReady, isUserLoggedIn } from "@/lib/auth-helpers";
import {
  loadCharacters,
  createCharacter as localCreateCharacter,
  deleteCharacter as localDeleteCharacter,
  calcScore,
  type LocalCharacter,
} from "@/lib/local-store";
import {
  BASIC_INFO_FIELDS,
  TOPIC_LIST,
  EMOTIONAL_STATES,
  SCORE_TIERS,
  QUOTES,
} from "@/lib/constants";

interface ServerCharacter {
  id: number;
  nickname: string;
  basic_info: Record<string, string>;
  topics: Record<string, string>;
  created_at: string;
  updated_at: string;
  score?: number;
}

type Character = ServerCharacter | LocalCharacter;

function getScore(c: Character): number {
  if ("score" in c && typeof c.score === "number") return c.score;
  return calcScore(c as LocalCharacter);
}

function getNickname(c: Character): string {
  return c.nickname;
}

function getBasicInfo(c: Character): Record<string, string> {
  return c.basic_info || {};
}

function getUpdatedAt(c: Character): string {
  return c.updated_at || c.created_at || new Date().toISOString();
}

function getTierLabel(score: number) {
  for (const tier of SCORE_TIERS) {
    if (score >= tier.min) return tier;
  }
  return SCORE_TIERS[SCORE_TIERS.length - 1];
}

export default function Home() {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [authMode, setAuthMode] = useState<"checking" | "anonymous" | "logged_in">("checking");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [showSignupPrompt, setShowSignupPrompt] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [randomQuote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);

  const loadData = useCallback(async () => {
    const mode = await getAuthMode();
    setAuthMode(mode);
    if (mode === "logged_in") {
      const res = await authFetch("/api/targets");
      if (res.ok) {
        const data = await res.json();
        setCharacters(data.data || []);
      }
    } else {
      setCharacters(loadCharacters());
      const firstVisit = localStorage.getItem("en_first_visit");
      if (!firstVisit) {
        localStorage.setItem("en_first_visit", Date.now().toString());
      } else {
        const elapsed = Date.now() - parseInt(firstVisit);
        if (elapsed > 5 * 60 * 1000) {
          const dismissed = localStorage.getItem("en_signup_dismissed");
          if (!dismissed || Date.now() - parseInt(dismissed) > 24 * 60 * 60 * 1000) {
            setShowSignupPrompt(true);
          }
        }
      }
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Track page view
  useEffect(() => {
    if (authMode === "checking") return;
    let visitorId = localStorage.getItem("en_visitor_id");
    if (!visitorId) {
      visitorId = "v_" + Math.random().toString(36).slice(2, 11);
      localStorage.setItem("en_visitor_id", visitorId);
    }
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitor_id: visitorId,
        page: "home",
        referrer: document.referrer || null,
        is_logged_in: authMode === "logged_in",
      }),
    }).catch(() => {});
  }, [authMode]);

  const handleAuth = async () => {
    setLoginLoading(true);
    setLoginError("");
    try {
      await supabaseConfigReady();
      const { getSupabaseBrowser } = await import("@/lib/supabase-browser");
      const supabase = getSupabaseBrowser();
      const { error } = isSignUp
        ? await supabase.auth.signUp({ email: loginEmail, password: loginPassword })
        : await supabase.auth.signInWithPassword({ email: loginEmail, password: loginPassword });
      if (error) { setLoginError(error.message); return; }

      if (isSignUp) {
        const localChars = loadCharacters();
        if (localChars.length > 0) {
          for (const c of localChars) {
            await authFetch("/api/targets", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ nickname: c.nickname, basic_info: c.basic_info, topics: c.topics }),
            });
          }
          localStorage.removeItem("en_characters");
        }
      }
      setShowLoginModal(false);
      setShowSignupPrompt(false);
      setAuthMode("logged_in");
      const res = await authFetch("/api/targets");
      if (res.ok) { const data = await res.json(); setCharacters(data.data || []); }
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "Auth failed");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabaseConfigReady();
      const { getSupabaseBrowser } = await import("@/lib/supabase-browser");
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
      setAuthMode("anonymous");
      setCharacters(loadCharacters());
    } catch {}
  };

  const addCharacter = async () => {
    if (!newName.trim()) return;
    if (characters.length >= 50) return;
    if (authMode === "logged_in") {
      const res = await authFetch("/api/targets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: newName.trim() }),
      });
      if (res.ok) { const data = await res.json(); setCharacters((prev) => [data.data, ...prev]); }
    } else {
      const c = localCreateCharacter(newName.trim());
      setCharacters((prev) => [c, ...prev]);
    }
    setNewName("");
    setShowAdd(false);
  };

  const removeCharacter = async (id: number) => {
    if (authMode === "logged_in") {
      await authFetch(`/api/targets/${id}`, { method: "DELETE" });
    } else {
      localDeleteCharacter(id);
    }
    setCharacters((prev) => prev.filter((c) => c.id !== id));
    setDeleteConfirm(null);
  };

  if (authMode === "checking") {
    return (
      <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center">
        <div className="text-[#8a8690] text-sm">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f11]">
      {/* Hero */}
      <div className="relative overflow-hidden border-b border-[#2a2a30]">
        <div className="absolute inset-0 opacity-[0.04] flex items-center justify-end pointer-events-none">
          <Image src="/cupid-1.png" alt="" width={320} height={320} className="rotate-12" />
        </div>
        <div className="max-w-5xl mx-auto px-4 py-10 md:py-14 relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <Image src="/cupid-2.png" alt="Cupid" width={36} height={36} />
            <h1 className="text-2xl md:text-3xl font-semibold text-[#e8e6e3] tracking-tight">
              Roster Tracker
            </h1>
          </div>
          <p className="text-[#8a8690] text-sm md:text-base max-w-lg">
            Your dating intelligence dashboard. Track conversations, never mix up details, know when to make your move.
          </p>
          <p className="text-[#f5a623]/70 text-xs mt-3 italic max-w-md">
            &ldquo;{randomQuote.text}&rdquo; — {randomQuote.author}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between">
        <div className="text-[#8a8690] text-sm">
          {characters.length}/50 targets
        </div>
        <div className="flex items-center gap-3">
          {authMode === "logged_in" && (
            <button onClick={handleLogout} className="text-xs text-[#8a8690] hover:text-[#e8927c] transition-colors">
              Sign Out
            </button>
          )}
          <button
            onClick={() => setShowAdd(true)}
            disabled={characters.length >= 50}
            className="bg-[#f5a623] hover:bg-[#e09510] disabled:opacity-40 text-[#0f0f11] px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            + Add Target
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="max-w-5xl mx-auto px-4 pb-16">
        {characters.length === 0 ? (
          <div className="text-center py-20">
            <Image src="/cupid-2.png" alt="Cupid" width={80} height={80} className="mx-auto mb-6 opacity-60" />
            <p className="text-[#8a8690] text-lg mb-2">No targets yet</p>
            <p className="text-[#8a8690]/60 text-sm mb-6">
              Start adding people you&apos;re talking to. Track everything, miss nothing.
            </p>
            <button
              onClick={() => setShowAdd(true)}
              className="bg-[#f5a623] hover:bg-[#e09510] text-[#0f0f11] px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              + Add Your First Target
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {characters.map((c) => {
              const score = getScore(c);
              const tier = getTierLabel(score);
              const info = getBasicInfo(c);
              const filledInfo = Object.values(info).filter((v) => v && v.trim()).length;
              return (
                <div key={c.id} className="relative group">
                  <Link href={`/targets/${c.id}`}>
                    <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-5 hover:border-[#f5a623]/50 hover:-translate-y-0.5 transition-all duration-200">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-[#f5a623]/20 text-[#f5a623] flex items-center justify-center font-semibold text-lg flex-shrink-0">
                          {getNickname(c).charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-[#e8e6e3] font-medium truncate">{getNickname(c)}</h3>
                          <p className="text-[#8a8690] text-xs">
                            {filledInfo}/{BASIC_INFO_FIELDS.length} info filled
                          </p>
                        </div>
                      </div>
                      {/* Info progress bar */}
                      <div className="mb-3">
                        <div className="h-1.5 bg-[#2a2a30] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#f5a623] rounded-full transition-all"
                            style={{ width: `${(filledInfo / BASIC_INFO_FIELDS.length) * 100}%` }}
                          />
                        </div>
                      </div>
                      {/* Score + Tier */}
                      <div className="flex items-center justify-between">
                        <div className="text-2xl font-semibold text-[#e8e6e3]">{score}</div>
                        <span
                          className="text-xs font-medium px-2.5 py-1 rounded-full border"
                          style={{
                            color: tier.color,
                            borderColor: tier.color + "44",
                            backgroundColor: tier.color + "15",
                          }}
                        >
                          {tier.label}
                        </span>
                      </div>
                    </div>
                  </Link>
                  {/* Delete button */}
                  {deleteConfirm === c.id ? (
                    <div className="absolute top-2 right-2 flex gap-1 z-10">
                      <button
                        onClick={(e) => { e.preventDefault(); removeCharacter(c.id); }}
                        className="text-xs bg-red-600 text-white px-2 py-1 rounded"
                      >Delete</button>
                      <button
                        onClick={(e) => { e.preventDefault(); setDeleteConfirm(null); }}
                        className="text-xs bg-[#2a2a30] text-[#8a8690] px-2 py-1 rounded"
                      >Cancel</button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => { e.preventDefault(); setDeleteConfirm(c.id); }}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-[#8a8690] hover:text-red-400 transition-all text-xs z-10"
                    >✕</button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer quote */}
      <div className="border-t border-[#2a2a30] py-6 text-center">
        <p className="text-[#8a8690]/50 text-xs italic max-w-md mx-auto">
          &ldquo;Simping for one makes you a backup. Simping for twenty makes them all the backup.&rdquo;
        </p>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-6 w-full max-w-sm">
            <h3 className="text-[#e8e6e3] font-medium mb-4">Add New Target</h3>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCharacter()}
              placeholder="Nickname or codename..."
              className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded-lg px-4 py-2.5 text-[#e8e6e3] placeholder-[#8a8690]/50 text-sm focus:border-[#f5a623] focus:outline-none transition-colors"
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setShowAdd(false); setNewName(""); }} className="flex-1 py-2.5 rounded-lg border border-[#2a2a30] text-[#8a8690] text-sm hover:border-[#8a8690] transition-colors">Cancel</button>
              <button onClick={addCharacter} className="flex-1 py-2.5 rounded-lg bg-[#f5a623] text-[#0f0f11] text-sm font-medium hover:bg-[#e09510] transition-colors">Add</button>
            </div>
          </div>
        </div>
      )}

      {/* Signup Prompt */}
      {showSignupPrompt && !showLoginModal && authMode === "anonymous" && (
        <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1f] border border-[#f5a623]/30 rounded-xl p-6 w-full max-w-sm">
            <h3 className="text-[#e8e6e3] font-medium mb-2">Sync Your Data</h3>
            <p className="text-[#8a8690] text-sm mb-4">
              Create an account to sync your data across devices. Never lose your intel.
            </p>
            <div className="flex gap-3">
              <button onClick={() => { setShowSignupPrompt(false); localStorage.setItem("en_signup_dismissed", Date.now().toString()); }} className="flex-1 py-2.5 rounded-lg border border-[#2a2a30] text-[#8a8690] text-sm hover:border-[#8a8690] transition-colors">Later</button>
              <button onClick={() => { setShowSignupPrompt(false); setShowLoginModal(true); setIsSignUp(true); }} className="flex-1 py-2.5 rounded-lg bg-[#f5a623] text-[#0f0f11] text-sm font-medium hover:bg-[#e09510] transition-colors">Sign Up</button>
            </div>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[#1a1a1f] border border-[#2a2a30] rounded-xl p-6 w-full max-w-sm">
            <h3 className="text-[#e8e6e3] font-medium mb-4">{isSignUp ? "Create Account" : "Sign In"}</h3>
            {loginError && <p className="text-red-400 text-xs mb-3">{loginError}</p>}
            <input
              type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="Email" className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded-lg px-4 py-2.5 text-[#e8e6e3] text-sm mb-3 focus:border-[#f5a623] focus:outline-none"
            />
            <input
              type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Password (min 6 chars)" className="w-full bg-[#0f0f11] border border-[#2a2a30] rounded-lg px-4 py-2.5 text-[#e8e6e3] text-sm mb-3 focus:border-[#f5a623] focus:outline-none"
              onKeyDown={(e) => e.key === "Enter" && handleAuth()}
            />
            <button onClick={handleAuth} disabled={loginLoading} className="w-full py-2.5 rounded-lg bg-[#f5a623] text-[#0f0f11] text-sm font-medium hover:bg-[#e09510] disabled:opacity-50 transition-colors mb-3">
              {loginLoading ? "..." : isSignUp ? "Create Account" : "Sign In"}
            </button>
            <p className="text-[#8a8690] text-xs text-center">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
              <button onClick={() => { setIsSignUp(!isSignUp); setLoginError(""); }} className="text-[#f5a623] hover:underline">{isSignUp ? "Sign In" : "Sign Up"}</button>
            </p>
            <button onClick={() => setShowLoginModal(false)} className="mt-2 w-full py-2 text-[#8a8690] text-xs hover:text-[#e8e6e3] transition-colors">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
