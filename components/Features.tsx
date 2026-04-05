"use client";

import { motion, type Variants } from "framer-motion";
import { Sparkles, Route, Scale } from "lucide-react";

const container: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12
    }
  }
};

const item: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
};

export default function Features() {
  const cards = [
    {
      icon: <Sparkles size={24} className="text-primary mb-4" />,
      title: "AI Contract Generator",
      desc: "Legal-grade contracts drafted in 30 seconds based on your specific requirements."
    },
    {
      icon: <Route size={24} className="text-primary mb-4" />,
      title: "Milestone Payments",
      desc: "Break down large projects into manageable secure payment chunks."
    },
    {
      icon: <Scale size={24} className="text-primary mb-4" />,
      title: "Dispute Protection",
      desc: "Human-reviewed arbitration ensures fairness if things don't go as planned."
    }
  ];

  return (
    <section className="px-6 py-24 lg:px-12 bg-surface-container-lowest border-y border-outline-variant/10">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="lg:w-1/3 mb-12 lg:mb-0"
        >
          <span className="font-label text-[10px] text-primary uppercase tracking-[0.2em] mb-4 block">
            BUILT DIFFERENT
          </span>
          <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tighter">
            Infrastructure<br className="hidden lg:block"/> for the elite.
          </h2>
        </motion.div>
        
        <motion.div 
          variants={container}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="lg:w-2/3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {cards.map((card, idx) => (
            <motion.div 
              key={idx}
              variants={item}
              whileHover={{ y: -3 }}
              transition={{ ease: "easeOut", duration: 0.2 }}
              className="p-8 bg-surface border-l-2 border-primary relative overflow-hidden h-full shadow-lg"
            >
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-primary/5"></div>
              <div className="relative z-10">
                {card.icon}
                <h4 className="font-bold text-lg mb-2 font-headline">{card.title}</h4>
                <p className="text-sm text-on-surface-variant leading-relaxed">{card.desc}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
