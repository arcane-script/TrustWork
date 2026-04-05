"use client";

import { motion } from "framer-motion";
import { Lock } from "lucide-react";
import CountUp from "react-countup";

export default function Hero() {
  return (
    <section className="px-6 py-12 lg:py-24 lg:px-12 overflow-hidden relative flex flex-col lg:flex-row items-center justify-between gap-12 max-w-7xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full lg:w-1/2 flex flex-col items-start"
      >
        <div className="mb-6 inline-flex items-center gap-2 border border-primary/20 bg-primary/5 px-3 py-1">
          <div className="w-1.5 h-1.5 bg-primary animate-pulse"></div>
          <span className="font-label text-[10px] uppercase tracking-widest text-primary">India's #1 Freelance Escrow</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[1.1] mb-6 font-headline">
          Every rupee.<br />Delivered safely.
        </h1>
        <p className="text-lg text-on-surface-variant max-w-md mb-8 leading-relaxed">
          TrustWork holds client funds in escrow until work is approved. No more payment anxiety.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 mb-16 w-full sm:w-auto">
          <button className="bg-primary text-on-primary font-bold py-4 px-8 text-lg hover:shadow-[0_0_20px_rgba(70,241,197,0.3)] transition-all active:scale-[0.98]">
            Start for Free &rarr;
          </button>
          <button className="border border-primary/20 text-primary font-bold py-4 px-8 text-lg hover:bg-primary/10 transition-all">
            See how it works
          </button>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
        className="w-full lg:w-1/2 relative max-w-sm lg:max-w-md mx-auto"
      >
        <motion.div 
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          className="bg-surface-container-high border-l-4 border-primary p-6 shadow-2xl relative z-10"
        >
          <div className="flex justify-between items-start mb-6">
            <div>
              <div className="font-label text-[10px] text-primary uppercase mb-1">Contract Status</div>
              <div className="flex items-center gap-2">
                <Lock size={20} className="text-secondary fill-secondary/20" />
                <span className="font-headline font-bold text-on-surface tracking-wide">LOCKED</span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-label text-[10px] text-on-surface-variant uppercase mb-1">Milestone 1</div>
              <div className="font-headline text-2xl font-black text-on-surface tracking-tighter">
                &#8377;<CountUp end={185000} duration={2.5} separator="," />
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-outline-variant/20">
            <div className="flex -space-x-3">
              <div className="w-10 h-10 rounded-full border-2 border-surface-container-high bg-primary/20 flex items-center justify-center text-primary font-bold text-xs uppercase z-20">
                JD
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-surface-container-high bg-secondary/20 flex items-center justify-center text-secondary font-bold text-xs uppercase z-10">
                SW
              </div>
            </div>
            <div className="font-label text-[10px] uppercase text-on-surface-variant">Sovereign Ledger ID: #TW-9921</div>
          </div>
        </motion.div>
        {/* Background decorative element */}
        <div className="absolute -top-4 -right-4 w-full h-full border border-primary/10 z-0"></div>
      </motion.div>
    </section>
  );
}
