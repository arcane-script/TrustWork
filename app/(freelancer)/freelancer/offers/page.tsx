"use client";

import type { Variants } from "framer-motion";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, ShieldAlert, ShieldCheck, AlertTriangle, Clock, Inbox } from "lucide-react";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";

export default function ContractOffersPage() {
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    fetchOffers();
  }, [supabase]);

  const fetchOffers = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
      // We join the users table via client_id to get client details
      const { data, error } = await supabase
        .from('contracts')
        .select(`
          *,
          client:users!client_id(name, email)
        `)
        .eq('freelancer_id', user.id)
        .eq('status', 'pending_accept');
        
      if (data) {
        setOffers(data);
      }
    }
    setLoading(false);
  };

  const handleAccept = async (id: string) => {
    const { error } = await supabase
      .from('contracts')
      .update({ status: 'active' })
      .eq('id', id);
      
    if (!error) {
      fetchOffers();
    }
  };

  const handleDecline = async (id: string) => {
    const { error } = await supabase
      .from('contracts')
      .update({ status: 'declined' })
      .eq('id', id);
      
    if (!error) {
      fetchOffers();
    }
  };

  const containerVars = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  } satisfies Variants;

  const itemVars = {
    hidden: { opacity: 0, y: 20 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" as const },
    },
  } satisfies Variants;

  if (loading) {
    return (
      <div className="w-full flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-[#00d4aa] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-8 pb-10">
      
      {/* Header Area */}
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-[700] text-white font-headline tracking-tight">Contract Offers</h1>
        <p className="text-[#8b949e] text-[14px]">Review and accept incoming project offers. Our AI analyzes client history to provide a risk assessment.</p>
      </div>

      {offers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-[#8b949e]">
          <Inbox size={48} className="opacity-50" />
          <p className="text-[15px] font-medium">No contract offers yet.</p>
        </div>
      ) : (
        <motion.div 
          variants={containerVars} initial="hidden" animate="show"
          className="flex flex-col gap-4"
        >
          {offers.map((offer) => {
            // Basic mock risk logic based on amount
            let risk = "LOW";
            let riskColor = "text-[#00d4aa] bg-[#00d4aa]/10 border-[#00d4aa]/30";
            let RiskIcon = ShieldCheck;

            if (offer.amount > 100000) {
              risk = "LOW";
            } else if (offer.amount > 50000) {
              risk = "MEDIUM";
              riskColor = "text-[#f0b429] bg-[#f0b429]/10 border-[#f0b429]/30";
              RiskIcon = AlertTriangle;
            } else {
              risk = "HIGH";
              riskColor = "text-[#ef4444] bg-[#ef4444]/10 border-[#ef4444]/30";
              RiskIcon = ShieldAlert;
            }

            return (
              <motion.div 
                key={offer.id} variants={itemVars}
                className="bg-[#161b22] border border-[#30363d] rounded-[8px] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:border-[#30363d]/80 transition-colors"
              >
                {/* Left Info */}
                <div className="flex flex-col gap-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="text-[#8b949e] text-[12px] font-bold tracking-widest uppercase font-label">
                      {offer.client?.name || offer.client?.email || "Unknown Client"}
                    </span>
                    <span className="w-1 h-1 rounded-full bg-[#30363d]"></span>
                    <div className="flex items-center gap-1.5 text-[#8b949e]">
                      <Clock size={12} />
                      <span className="text-[12px]">{new Date(offer.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <h2 className="text-white text-[18px] font-[600]">{offer.title}</h2>
                  <div className="flex items-center gap-4 text-[#8b949e] text-[13px] mt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium">ID:</span> #{offer.id.substring(0,8)}
                    </div>
                  </div>
                </div>

                {/* Middle: Risk Badge */}
                <div className="flex flex-col items-start lg:items-center justify-center lg:w-48 gap-2 shrink-0">
                  <span className="text-[#8b949e] text-[11px] font-bold uppercase tracking-wider font-label">Client Risk</span>
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${riskColor}`}>
                    <RiskIcon size={14} />
                    <span className="text-[12px] font-bold tracking-widest uppercase font-label">{risk}</span>
                  </div>
                </div>

                {/* Right Actions */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between lg:justify-end gap-6 lg:w-64 shrink-0">
                  <div className="flex flex-col">
                    <span className="text-[#8b949e] text-[11px] font-bold uppercase tracking-wider font-label mb-1">Amount</span>
                    <span className="text-white text-[20px] font-[700]">₹{Number(offer.amount).toLocaleString()}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button 
                      onClick={() => handleAccept(offer.id)}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-[#00d4aa] text-[#0d1117] px-4 py-2 rounded-[4px] text-[14px] font-[700] hover:brightness-110 active:scale-95 transition-all"
                    >
                      <CheckCircle2 size={16} />
                      Accept
                    </button>
                    <button 
                      onClick={() => handleDecline(offer.id)}
                      className="flex-1 sm:flex-none flex items-center justify-center p-2 border border-[#30363d] text-[#8b949e] hover:text-white hover:border-[#8b949e] rounded-[4px] transition-colors"
                    >
                      <XCircle size={18} />
                    </button>
                  </div>
                </div>
                
              </motion.div>
            );
          })}
        </motion.div>
      )}
      
    </div>
  );
}
