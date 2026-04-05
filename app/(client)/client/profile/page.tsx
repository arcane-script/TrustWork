"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { motion } from "framer-motion";
import { StatusBadge } from "@/components/ui/StatusBadge";

export default function ProfilePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("client");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [initials, setInitials] = useState("U");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState("");
  
  const [success, setSuccess] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        setEmail(user.email || "");
        
        const { data } = await supabase
          .from("users")
          .select("*")
          .eq("id", user.id)
          .single();
          
        if (data) {
          setName(data.name || "");
          setRole(data.role || "client");
          if (data.bio) setBio(data.bio);
          if (data.skills) setSkills(data.skills);
          
          if (data.name) {
            const nameParts = data.name.split(" ");
            if (nameParts.length > 1) {
              setInitials((nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase());
            } else {
              setInitials(data.name.substring(0, 2).toUpperCase());
            }
          }
        }
      }
      setLoading(false);
    };
    loadProfile();
  }, [supabase]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await supabase.from("users").update({ name, bio, skills }).eq("id", userId);
    } catch(e) {
      await supabase.from("users").update({ name }).eq("id", userId);
    }
    
    if (name) {
      const nameParts = name.split(" ");
      if (nameParts.length > 1) {
        setInitials((nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase());
      } else {
        setInitials(name.substring(0, 2).toUpperCase());
      }
    }

    setSaving(false);
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
    window.dispatchEvent(new Event("profileUpdated"));
  };

  if (loading) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
      className="w-full max-w-2xl"
    >
      <div className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-8">
        
        <div className="flex items-center gap-6 mb-8 pb-8 border-b border-[#30363d]">
          <div className="w-16 h-16 rounded-full bg-[#0f2620] text-[#00d4aa] flex items-center justify-center font-bold text-[24px] uppercase tracking-wide shrink-0">
            {initials}
          </div>
          <div className="flex flex-col gap-2 items-start">
            <h2 className="text-white text-[20px] font-[600]">{name || "User"}</h2>
            <div className="bg-[#0f2620] text-[#00d4aa] border border-[#00d4aa]/30 inline-flex items-center justify-center px-3 py-1 text-[11px] font-bold uppercase tracking-wider rounded-[4px]">
              {role.charAt(0).toUpperCase() + role.slice(1)}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Full Name</label>
            <input 
              value={name} onChange={e => setName(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Email Address</label>
            <input 
              readOnly value={email}
              className="w-full bg-[#0a0e14] border border-[#30363d]/50 rounded-[4px] h-[44px] px-4 text-[#8b949e] text-sm cursor-not-allowed"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Bio</label>
            <textarea 
              value={bio} onChange={e => setBio(e.target.value)} rows={4}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] p-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors resize-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[#8b949e] text-[12px] font-bold tracking-[0.05em] uppercase font-label ml-1">Skills (comma separated)</label>
            <input 
              value={skills} onChange={e => setSkills(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#30363d] rounded-[4px] h-[44px] px-4 text-white text-sm focus:outline-none focus:border-[#00d4aa] transition-colors"
            />
          </div>

          <div className="pt-4 mt-4 border-t border-[#30363d] flex items-center gap-4">
            <button 
              onClick={handleSave} disabled={saving}
              className="h-[44px] px-6 bg-[#00d4aa] text-[#0d1117] font-[700] rounded-[4px] text-[14px] hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            {success && (
              <span className="text-[#00d4aa] text-[13px] font-semibold animate-pulse">
                Profile updated!
              </span>
            )}
          </div>
        </div>

      </div>
    </motion.div>
  );
}
