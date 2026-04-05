"use client";

import { motion } from "framer-motion";

export default function CTA() {
  return (
    <section className="bg-[#00d4aa] px-6 py-[80px]">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        whileInView={{ opacity: 1, scale: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8"
      >
        <h2 className="text-[48px] font-[800] font-headline text-[#0d1117] tracking-tight leading-tight m-0 text-left">
          Your next payment is waiting.
        </h2>
        <button className="bg-[#0d1117] text-[#ffffff] px-[32px] py-[16px] rounded-[4px] w-auto font-label text-base font-bold hover:bg-black active:scale-95 transition-all">
          Join the Ledger Today
        </button>
      </motion.div>
    </section>
  );
}
