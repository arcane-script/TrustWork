"use client";

import { motion } from "framer-motion";
import Marquee from "react-fast-marquee";
import { Diamond } from "lucide-react";

export default function MarqueeSection() {
  const words = [
    "INSTANT ESCROW",
    "AI CONTRACTS",
    "DISPUTE PROTECTION",
    "4% FLAT FEE"
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="bg-[#0a2e24] py-4 border-y border-primary/10"
    >
      <Marquee speed={40} gradient={false} className="overflow-hidden">
        {words.map((word, i) => (
          <div key={`word-${i}`} className="flex items-center gap-8 mr-8">
            <span className="font-label text-sm font-bold text-white tracking-widest uppercase">{word}</span>
            <Diamond size={12} className="text-primary fill-primary/20" />
          </div>
        ))}
        {/* Duplicate content to ensure seamless loop fill if screen is large */}
        {words.map((word, i) => (
          <div key={`word-dup-${i}`} className="flex items-center gap-8 mr-8">
            <span className="font-label text-sm font-bold text-white tracking-widest uppercase">{word}</span>
            <Diamond size={12} className="text-primary fill-primary/20" />
          </div>
        ))}
      </Marquee>
    </motion.div>
  );
}
