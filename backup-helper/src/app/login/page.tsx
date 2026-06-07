"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabaseConfigReady, isUserLoggedIn } from "@/lib/auth-helpers";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    isUserLoggedIn().then((loggedIn) => { if (loggedIn) router.push("/"); });
  }, [router]);

  const handleAuth = async () => {
    setLoading(true);
    setError("");
    try {
      await supabaseConfigReady();
      const { getSupabaseBrowser } = await import("@/lib/supabase-browser");
      const supabase = getSupabaseBrowser();
      const { error: authError } = isSignUp
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (authError) { setError(authError.message); return; }
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Auth failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f0f11] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="text-[#e8e6e3] text-xl font-semibold text-center mb-2">Roster Tracker</h1>
        <p className="text-[#8a8690] text-sm text-center mb-8">{isSignUp ? "Create your account" : "Sign in to your account"}</p>
        {error && <p className="text-red-400 text-xs mb-3 text-center">{error}</p>}
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full bg-[#1a1a1f] border border-[#2a2a30] rounded-lg px-4 py-3 text-[#e8e6e3] text-sm mb-3 focus:border-[#f5a623] focus:outline-none" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" className="w-full bg-[#1a1a1f] border border-[#2a2a30] rounded-lg px-4 py-3 text-[#e8e6e3] text-sm mb-4 focus:border-[#f5a623] focus:outline-none" onKeyDown={(e) => e.key === "Enter" && handleAuth()} />
        <button onClick={handleAuth} disabled={loading} className="w-full bg-[#f5a623] hover:bg-[#e09510] disabled:opacity-50 text-[#0f0f11] py-3 rounded-lg text-sm font-medium transition-colors mb-4">
          {loading ? "..." : isSignUp ? "Create Account" : "Sign In"}
        </button>
        <p className="text-[#8a8690] text-xs text-center">
          {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
          <button onClick={() => { setIsSignUp(!isSignUp); setError(""); }} className="text-[#f5a623] hover:underline">{isSignUp ? "Sign In" : "Sign Up"}</button>
        </p>
      </div>
    </div>
  );
}
