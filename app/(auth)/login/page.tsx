"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(signInError.message);
      setLoading(false);
      return;
    }

    // Fetch user role from public.users table as user_metadata may be stale
    let role = "client"; // default fallback
    
    if (data.user) {
      const { data: userData } = await supabase
        .from("users")
        .select("role")
        .eq("id", data.user.id)
        .single();
        
      if (userData?.role) {
        role = userData.role;
      }
    }

    if (role === "admin") {
      router.push("/admin/dashboard");
    } else if (role === "freelancer") {
      router.push("/freelancer/dashboard");
    } else {
      router.push("/client/dashboard");
    }
  };

  const handleGoogleLogin = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  };

  return (
    <div className="bg-[#10141a] min-h-screen flex flex-col font-body text-[#dfe2eb] selection:bg-[#46f1c5] selection:text-[#002118]">
      <header className="w-full flex items-center justify-center pt-12 pb-8">
        <div className="text-[#46f1c5] font-headline tracking-[0.15em] font-extrabold uppercase text-lg">
          TRUSTWORK
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center px-4 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-[420px] bg-[#181c22] shadow-[0_0_80px_rgba(0,212,170,0.05)] border border-[#3b4a44]/20 rounded-xl p-10 relative z-10"
        >
          <div className="mb-8">
            <h1 className="text-white text-2xl font-bold tracking-[-0.02em] leading-tight font-headline">Welcome back.</h1>
            <p className="text-[#bacac2] text-sm mt-2">Sign in to your TrustWork account.</p>
          </div>

          <div className="space-y-6">
            <button 
              onClick={handleGoogleLogin}
              className="w-full h-11 bg-[#1c2026] border border-[#3b4a44]/30 rounded-lg flex items-center justify-center gap-3 text-sm font-medium text-white hover:bg-[#262a31] transition-colors active:scale-[0.98]"
            >
              <svg height="18" viewBox="0 0 18 18" width="18" xmlns="http://www.w3.org/2000/svg">
                <path d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z" fill="#4285F4"></path>
                <path d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z" fill="#34A853"></path>
                <path d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29V4.95818H0.957275C0.347727 6.17318 0 7.54773 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z" fill="#FBBC05"></path>
                <path d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z" fill="#EA4335"></path>
              </svg>
              Continue with Google
            </button>

            <div className="flex items-center gap-4">
              <div className="h-[1px] flex-grow bg-[#3b4a44]/20"></div>
              <span className="text-[#42474f] text-[11px] uppercase tracking-widest font-bold">or</span>
              <div className="h-[1px] flex-grow bg-[#3b4a44]/20"></div>
            </div>

            <form className="space-y-5" onSubmit={handleLogin}>
              <div className="space-y-2">
                <label className="block text-[#bacac2] text-[13px] font-medium ml-1">Email</label>
                <input 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 bg-[#0a0e14] border border-[#3b4a44]/30 rounded-lg px-4 text-white placeholder:text-[#42474f] focus:outline-none focus:border-[#46f1c5] focus:ring-1 focus:ring-[#46f1c5] transition-all text-sm" 
                  placeholder="name@company.com" 
                  type="email"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-[#bacac2] text-[13px] font-medium">Password</label>
                  <Link className="text-[#46f1c5] text-[13px] font-medium hover:underline" href="/forgot-password">
                    Forgot password?
                  </Link>
                </div>
                <input 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 bg-[#0a0e14] border border-[#3b4a44]/30 rounded-lg px-4 text-white placeholder:text-[#42474f] focus:outline-none focus:border-[#46f1c5] focus:ring-1 focus:ring-[#46f1c5] transition-all text-sm" 
                  placeholder="••••••••" 
                  type="password"
                />
              </div>

              {error && <p className="text-[#ffb4ab] text-xs font-medium">{error}</p>}

              <button 
                disabled={loading}
                className="w-full h-12 bg-gradient-to-br from-[#46f1c5] to-[#00d4aa] text-[#002118] font-semibold rounded-lg mt-4 shadow-lg shadow-[#46f1c5]/10 hover:brightness-110 transition-all active:scale-[0.98] disabled:opacity-50" 
                type="submit"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div className="pt-4 text-center">
              <p className="text-[#bacac2] text-sm">
                Don't have an account? 
                <Link className="text-[#46f1c5] font-semibold hover:underline ml-1" href="/signup">
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="flex flex-col justify-center items-center w-full px-4 fixed bottom-8">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck size={14} className="text-[#bacac2]" />
          <span className="text-[0.75rem] uppercase tracking-[0.05em] font-medium text-[#42474f]">
            Every rupee. Delivered safely.
          </span>
        </div>
      </footer>
    </div>
  );
}
