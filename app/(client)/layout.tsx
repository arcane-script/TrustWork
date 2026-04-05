"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FileText, Plus, User, Bell, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase";
import { useState, useEffect } from "react";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [initials, setInitials] = useState("U");
  const [userName, setUserName] = useState("User");
  const [userRole, setUserRole] = useState("Client");

  const supabase = createClient();

  useEffect(() => {
    let active = true;

    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && active) {
        const { data: userData } = await supabase
          .from("users")
          .select("name, role")
          .eq("id", user.id)
          .single();
        
        if (userData && active) {
          setUserName(userData.name || "User");
          setUserRole(userData.role || "Client");
          if (userData.name) {
            const nameParts = userData.name.split(" ");
            if (nameParts.length > 1) {
              setInitials((nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase());
            } else {
              setInitials(userData.name.substring(0, 2).toUpperCase());
            }
          }
        }
      }
    };

    fetchUser();

    // Listen for custom event from Profile page
    const handleProfileUpdate = () => {
      fetchUser();
    };
    
    window.addEventListener("profileUpdated", handleProfileUpdate);

    return () => {
      active = false;
      window.removeEventListener("profileUpdated", handleProfileUpdate);
    };
  }, [supabase]);

  const navItems = [
    { name: "Dashboard", href: "/client/dashboard", icon: LayoutDashboard },
    { name: "My Contracts", href: "/client/contracts", icon: FileText },
    { name: "Create Contract", href: "/client/contracts/new", icon: Plus },
    { name: "Profile", href: "/client/profile", icon: User },
  ];

  // Helper to map pathname cleanly to absolute layout strings.
  const getPageTitle = () => {
    if (pathname.includes("new")) return "Create Contract";
    if (pathname.includes("[id]") || (pathname.split("/").length > 3 && pathname.includes("contracts"))) return "Contract Details";
    if (pathname.includes("contracts")) return "My Contracts";
    if (pathname.includes("profile")) return "Profile";
    return "Dashboard";
  };

  return (
    <div className="flex h-screen bg-[#10141a] text-[#dfe2eb] font-body overflow-hidden">
      {/* Desktop Sidebar (hidden on mobile) */}
      <aside className="hidden md:flex flex-col w-[240px] h-full bg-[#161b22] border-r border-[#30363d] shrink-0">
        <div className="p-6">
          <div className="text-[#00d4aa] font-[800] text-[16px] tracking-[0.1em] uppercase font-headline">
            TRUSTWORK
          </div>
        </div>

        <nav className="flex-1 px-4 mt-2 mb-4 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 h-[44px] px-4 rounded-[4px] font-label text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "bg-[#0f2620] border-l-2 border-[#00d4aa] text-white"
                    : "text-[#8b949e] border-l-2 border-transparent hover:text-white hover:bg-[#0d1117]"
                }`}
              >
                <item.icon size={18} className={isActive ? "text-[#00d4aa]" : "opacity-80"} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#30363d]">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center font-bold text-sm shrink-0">
              {initials}
            </div>
            <div className="flex-1 overflow-hidden">
              <div className="text-white text-[13px] font-semibold truncate leading-tight">{userName}</div>
              <div className="text-[#00d4aa] text-[11px] font-bold uppercase tracking-wider font-label">{userRole.charAt(0).toUpperCase() + userRole.slice(1)}</div>
            </div>
            <button className="text-[#8b949e] hover:text-white transition-colors">
              <Settings size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Top Bar */}
        <header className="h-[64px] shrink-0 border-b border-[#30363d] bg-[#10141a]/90 backdrop-blur flex items-center justify-between px-6 z-10 w-full">
          <h1 className="text-white text-[18px] font-[600] tracking-tight">{getPageTitle()}</h1>
          
          <div className="flex items-center gap-4">
            <button className="relative text-[#8b949e] hover:text-white transition-colors">
              <Bell size={20} />
              <span className="absolute top-0 right-0 w-2 h-2 bg-[#00d4aa] rounded-full border-2 border-[#10141a]"></span>
            </button>
            <div className="w-8 h-8 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center font-bold text-xs md:hidden">
              {initials}
            </div>
          </div>
        </header>

        {/* Scrollable Main Area */}
        <main className="flex-1 overflow-y-auto w-full">
          <div className="max-w-[1240px] mx-auto p-4 md:p-8 pb-24 md:pb-8">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 w-full h-[64px] bg-[#161b22] border-t border-[#30363d] flex items-center justify-around px-2 z-50">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${
                isActive ? "text-[#00d4aa]" : "text-[#8b949e]"
              }`}
            >
              <item.icon size={20} className={isActive ? "" : "opacity-80"} />
              <span className="font-label text-[10px] font-semibold tracking-wider uppercase">
                {item.name.split(" ")[0]}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
