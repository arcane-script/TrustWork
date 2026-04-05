"use client";

import { motion } from "framer-motion";
import { CheckCircle2, XCircle } from "lucide-react";

export default function Comparison() {
  return (
    <section className="px-6 py-24 lg:px-12 bg-surface-container-lowest max-w-7xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="mb-12 text-center"
      >
        <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tighter">Choose the Ledger.</h2>
      </motion.div>
      
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-px bg-outline-variant/10 max-w-4xl mx-auto rounded-sm overflow-hidden"
      >
        {/* Left Column: TrustWork */}
        <div className="bg-surface relative overflow-hidden p-8 md:p-12 border border-primary/30 shadow-[0_0_40px_rgba(70,241,197,0.1)] z-10">
          <div className="font-label text-[10px] text-primary uppercase mb-6 tracking-widest">TRUSTWORK</div>
          <div className="text-5xl font-black font-headline mb-2 text-primary">4%</div>
          <div className="text-xs text-on-surface-variant uppercase font-label">Service Fee</div>
          <div className="mt-8 space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={16} className="text-primary fill-primary/10" />
              <span className="text-xs uppercase font-label">Instant Payouts</span>
            </div>
            <div className="flex items-center gap-3">
              <CheckCircle2 size={16} className="text-primary fill-primary/10" />
              <span className="text-xs uppercase font-label">Escrow Lock</span>
            </div>
          </div>
        </div>
        
        {/* Right Column: Others */}
        <div className="bg-surface p-8 md:p-12 opacity-60">
          <div className="font-label text-[10px] text-on-surface-variant uppercase mb-6 tracking-widest">OTHERS</div>
          <div className="text-5xl font-black font-headline mb-2">20%</div>
          <div className="text-xs text-on-surface-variant uppercase font-label">Service Fee</div>
          <div className="mt-8 space-y-4">
            <div className="flex items-center gap-3">
              <XCircle size={16} className="text-error" />
              <span className="text-xs uppercase font-label">7-Day Holds</span>
            </div>
            <div className="flex items-center gap-3">
              <XCircle size={16} className="text-error" />
              <span className="text-xs uppercase font-label">Manual Billing</span>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
