"use client";

import { motion } from "framer-motion";
import { Wallet, Menu } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [initials, setInitials] = useState("U");
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);
      
      // Update initials if user exists
      if (data.user) {
        const { data: userData } = await supabase
          .from("users")
          .select("name")
          .eq("id", data.user.id)
          .single();
          
        const name = userData?.name || data.user.user_metadata?.name;
        if (name) {
          const nameParts = name.split(" ");
          if (nameParts.length > 1) {
            setInitials((nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase());
          } else {
            setInitials(name.substring(0, 2).toUpperCase());
          }
        }
      }
    };
    fetchUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        fetchUser(); // Refetch initials on login
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [supabase]);

  const handleDashboardClick = async () => {
    if (!user) return;
    const { data: userData } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = userData?.role || "client";
    if (role === "freelancer") {
      router.push("/freelancer/dashboard");
    } else {
      router.push("/client/dashboard");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="flex justify-between items-center w-full px-6 py-4 lg:px-12 sticky top-0 z-50 bg-[#10141a] bg-opacity-90 backdrop-blur-md"
    >
      <div className="text-xl font-black tracking-tighter text-primary font-headline uppercase">
        TRUSTWORK
      </div>
      <div className="flex items-center gap-4">
        <button className="text-slate-400 hover:text-primary transition-colors active:scale-95 duration-100 p-2">
          <Wallet size={24} />
        </button>
        <button className="text-slate-400 hover:text-primary transition-colors active:scale-95 duration-100 p-2 lg:hidden">
          <Menu size={24} />
        </button>
        <div className="hidden lg:flex items-center gap-6">
          <Link href="#how-it-works" className="font-label text-xs uppercase tracking-widest text-slate-400 hover:text-primary transition-all">How It Works</Link>
          <Link href="/pricing" className="font-label text-xs uppercase tracking-widest text-slate-400 hover:text-primary transition-all">Pricing</Link>
          <Link href="#features" className="font-label text-xs uppercase tracking-widest text-slate-400 hover:text-primary transition-all">For Freelancers</Link>
          <div className="min-w-px h-6 bg-outline-variant/30 hidden lg:block mx-1"></div>
          {user ? (
            <div className="flex items-center gap-4 ml-2">
              <div className="w-[40px] h-[40px] rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center font-bold text-[14px] tracking-wide">
                {initials}
              </div>
              <button 
                onClick={handleDashboardClick}
                className="bg-[#00d4aa] text-[#0d1117] font-[600] text-sm tracking-widest px-6 py-2.5 rounded-[4px] hover:bg-[#00d4aa]/90 transition-all flex items-center justify-center font-label"
              >
                Dashboard →
              </button>
              <button 
                onClick={handleLogout}
                className="text-[#8b949e] text-[13px] hover:text-white transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <>
              <Link href="/login" className="text-white bg-transparent font-label text-sm font-semibold tracking-widest uppercase hover:text-[#00d4aa] transition-colors">
                LOGIN
              </Link>
              <Link href="/signup" className="bg-[#00d4aa] text-[#0d1117] font-semibold text-sm font-label tracking-widest uppercase px-6 py-2.5 rounded-[4px] hover:bg-[#00d4aa]/90 transition-all flex items-center justify-center">
                GET STARTED FREE
              </Link>
            </>
          )}
        </div>
      </div>
    </motion.header>
  );
}
