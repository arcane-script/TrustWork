"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { motion } from "framer-motion";
import { Briefcase, User, CheckCircle2 } from "lucide-react";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"client" | "freelancer">("freelancer");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    if (role === "client") {
      router.push("/client/dashboard");
    } else {
      router.push("/freelancer/dashboard");
    }
  };

  return (
    <div className="bg-[#10141a] text-[#dfe2eb] min-h-screen flex flex-col items-center justify-center p-6 selection:bg-[#46f1c5] selection:text-[#002118] font-body relative overflow-hidden">
      <main className="w-full flex flex-col items-center relative z-10">
        <motion.div
           initial={{ opacity: 0, y: 20 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.6 }}
           className="bg-[#181c22] shadow-[0_0_80px_rgba(0,212,170,0.05)] w-full max-w-[420px] p-10 border border-[#3b4a44]/20 rounded-xl"
        >
          <div className="flex justify-center mb-8">
            <span className="text-[#46f1c5] font-black tracking-[0.15em] text-[18px] uppercase font-headline">TRUSTWORK</span>
          </div>

          <div className="mb-8 space-y-2">
            <h1 className="text-2xl font-bold text-white tracking-[-0.02em] font-headline">Create your account.</h1>
            <p className="text-[#bacac2] text-sm">Join thousands of top-tier professionals.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8">
            {/* Client Role */}
            <button 
              type="button"
              onClick={() => setRole("client")}
              className={`flex flex-col items-start p-4 border rounded-lg transition-colors relative group ${role === "client" ? "bg-[#0f2620] border-[#46f1c5]" : "bg-[#0a0e14] border-[#3b4a44]/30 hover:border-[#46f1c5]/50"}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${role === "client" ? "bg-[#46f1c5]/10" : "bg-[#0f2620]"}`}>
                <Briefcase size={20} className="text-[#46f1c5]" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-white mb-1 font-label">I'm a Client</span>
              <span className="text-[10px] text-[#bacac2] font-label">I hire freelancers</span>
              {role === "client" && (
                <div className="absolute top-2 right-2">
                  <CheckCircle2 size={16} className="text-[#46f1c5] fill-[#46f1c5]/20" />
                </div>
              )}
            </button>

            {/* Freelancer Role */}
            <button 
              type="button"
              onClick={() => setRole("freelancer")}
              className={`flex flex-col items-start p-4 border rounded-lg transition-colors relative group ${role === "freelancer" ? "bg-[#0f2620] border-[#46f1c5] border-2" : "bg-[#0a0e14] border-[#3b4a44]/30 hover:border-[#46f1c5]/50"}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${role === "freelancer" ? "bg-[#46f1c5]/10" : "bg-[#0f2620]"}`}>
                <User size={20} className="text-[#46f1c5]" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-white mb-1 font-label">I'm a Freelancer</span>
              <span className="text-[10px] text-[#bacac2] font-label">I deliver work</span>
              {role === "freelancer" && (
                <div className="absolute top-2 right-2">
                  <CheckCircle2 size={16} className="text-[#46f1c5] fill-[#46f1c5]/20" />
                </div>
              )}
            </button>
          </div>

          <form className="space-y-6" onSubmit={handleSignup}>
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#bacac2] ml-1 font-label">Full Name</label>
              <input 
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#0a0e14] border border-[#3b4a44]/40 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#46f1c5] focus:ring-1 focus:ring-[#46f1c5]/50 transition-all placeholder:text-[#42474f]" 
                placeholder="Arjun Mehta" 
                type="text"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#bacac2] ml-1 font-label">Email</label>
              <input 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0a0e14] border border-[#3b4a44]/40 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#46f1c5] focus:ring-1 focus:ring-[#46f1c5]/50 transition-all placeholder:text-[#42474f]" 
                placeholder="arjun@example.com" 
                type="email"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-widest text-[#bacac2] ml-1 font-label">Password</label>
              <div className="relative">
                <input 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0a0e14] border border-[#3b4a44]/40 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-[#46f1c5] focus:ring-1 focus:ring-[#46f1c5]/50 transition-all placeholder:text-[#42474f]" 
                  placeholder="••••••••••••" 
                  type="password"
                />
              </div>
              {password.length > 0 && (
                <>
                  <div className="flex gap-1 h-1 w-full mt-2">
                    <div className={`flex-1 rounded-full ${password.length > 2 ? 'bg-[#46f1c5]' : 'bg-[#31353c]'}`}></div>
                    <div className={`flex-1 rounded-full ${password.length > 5 ? 'bg-[#46f1c5]' : 'bg-[#31353c]'}`}></div>
                    <div className={`flex-1 rounded-full ${password.length > 8 ? 'bg-[#46f1c5]' : 'bg-[#31353c]'}`}></div>
                    <div className={`flex-1 rounded-full ${password.length > 11 ? 'bg-[#46f1c5]' : 'bg-[#31353c]'}`}></div>
                  </div>
                  <p className="text-[10px] text-[#46f1c5]/80 font-medium font-label">Password check</p>
                </>
              )}
            </div>

            {error && <p className="text-[#ffb4ab] text-xs font-medium">{error}</p>}

            <button 
              disabled={loading}
              className="w-full h-12 bg-gradient-to-br from-[#46f1c5] to-[#00d4aa] text-[#002118] font-bold rounded-lg hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center disabled:opacity-50" 
              type="submit"
            >
              {loading ? "Creating..." : "Create Account"}
            </button>

            <p className="text-[11px] leading-relaxed text-[#42474f] text-center px-4 font-label">
              By signing up you agree to our <a className="underline hover:text-[#46f1c5] transition-colors" href="#">Terms</a> and <a className="underline hover:text-[#46f1c5] transition-colors" href="#">Privacy Policy</a>
            </p>
          </form>

          <div className="mt-8 pt-6 border-t border-[#3b4a44]/10 text-center">
            <p className="text-sm text-[#bacac2]">
              Already have an account? 
              <Link className="text-[#46f1c5] font-bold ml-1 hover:underline" href="/login">Sign in</Link>
            </p>
          </div>
        </motion.div>

        <footer className="mt-6">
          <span className="text-[0.75rem] uppercase tracking-[0.1em] font-medium text-[#42474f] font-label">Every rupee. Delivered safely.</span>
        </footer>
      </main>

      <div className="fixed top-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#46f1c5]/5 blur-[120px] rounded-full pointer-events-none z-0"></div>
      <div className="fixed bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#46f1c5]/5 blur-[120px] rounded-full pointer-events-none z-0"></div>
    </div>
  );
}
