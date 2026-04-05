"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { motion } from "framer-motion";
import { ArrowLeft, Lock, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSuccess(true);
  };

  return (
    <div className="bg-[#10141a] text-[#dfe2eb] min-h-screen flex flex-col font-body selection:bg-[#46f1c5] selection:text-[#002118]">
      <header className="bg-transparent flex items-center justify-between px-6 py-4 w-full max-w-[420px] mx-auto z-50">
        <Link href="/login" className="flex items-center gap-2">
          <ArrowLeft size={24} className="text-[#46f1c5]" />
        </Link>
        <div className="text-xl font-black tracking-tighter text-[#46f1c5] uppercase font-headline">TRUSTWORK</div>
        <div className="w-6"></div> {/* Spacer for balance */}
      </header>

      <main className="flex-grow flex items-center justify-center px-4 py-12 relative">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.6 }}
           className="w-full max-w-[420px] bg-[#181c22] shadow-[0_0_80px_rgba(0,212,170,0.05)] border border-[#3b4a44]/20 rounded-xl p-10 relative overflow-hidden z-10"
        >
          <Link className="inline-flex items-center gap-2 text-[#bacac2] text-[13px] font-medium hover:text-[#46f1c5] transition-colors group mb-8" href="/login">
            <ArrowLeft size={18} />
            Back to login
          </Link>

          {!success ? (
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-[#0f2620] rounded-full flex items-center justify-center mb-4">
                <Lock size={32} className="text-[#46f1c5]" />
              </div>
              <h1 className="text-white text-2xl font-bold tracking-tight mb-2 font-headline">Reset your password.</h1>
              <p className="text-[#bacac2] text-[14px] leading-relaxed max-w-[280px]">
                Enter your email and we'll send you a reset link.
              </p>

              <div className="h-6 w-full"></div>

              <form className="w-full space-y-6" onSubmit={handleReset}>
                <div className="text-left group space-y-2">
                  <label className="block text-[0.75rem] uppercase tracking-[0.05em] font-bold text-[#bacac2] ml-1 font-label" htmlFor="email">
                    Email
                  </label>
                  <input 
                    required
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0a0e14] border border-[#3b4a44]/30 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-[#46f1c5] focus:ring-1 focus:ring-[#46f1c5]/50 transition-all placeholder:text-[#42474f] text-sm" 
                    placeholder="name@company.com" 
                    type="email"
                  />
                </div>

                {error && <p className="text-[#ffb4ab] text-xs font-medium text-left">{error}</p>}

                <button 
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-br from-[#46f1c5] to-[#00d4aa] text-[#002118] font-bold rounded-[4px] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50" 
                  type="submit"
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center py-6">
              <div className="w-16 h-16 bg-[#0f2620] rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 size={32} className="text-[#46f1c5]" />
              </div>
              <h1 className="text-white text-2xl font-bold tracking-tight mb-2 font-headline">Check your inbox.</h1>
              <p className="text-[#bacac2] text-[14px] leading-relaxed max-w-[280px] mb-8">
                We've sent a password reset link to <span className="text-white font-medium">{email}</span>.
              </p>
              
              <button 
                onClick={handleReset}
                disabled={loading}
                className="text-[#46f1c5] text-sm font-bold hover:underline transition-all font-label disabled:opacity-50"
              >
                {loading ? "Resending..." : "Resend email"}
              </button>
            </div>
          )}

          <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-[#46f1c5]/5 blur-[80px] rounded-full pointer-events-none"></div>
        </motion.div>
      </main>

      <footer className="fixed bottom-8 w-full flex justify-center items-center px-4">
        <p className="text-[0.75rem] uppercase tracking-[0.05em] font-medium text-[#bacac2] font-label">
          Every rupee. Delivered safely.
        </p>
      </footer>
    </div>
  );
}
