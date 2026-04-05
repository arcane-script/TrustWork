"use client";

import { motion, type Variants } from "framer-motion";
import { Landmark, PenLine, Zap } from "lucide-react";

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

export default function HowItWorks() {
  const steps = [
    {
      num: "01",
      icon: <Landmark size={32} className="text-primary mb-4" />,
      title: "Client deposits funds",
      desc: "Money is safely held in our secure escrow ledger before work begins. No risk of non-payment."
    },
    {
      num: "02",
      icon: <PenLine size={32} className="text-primary mb-4" />,
      title: "Milestone approval",
      desc: "Work is submitted through the portal. Client reviews and approves work with a single tap."
    },
    {
      num: "03",
      icon: <Zap size={32} className="text-primary mb-4" />,
      title: "Funds released instantly",
      desc: "Upon approval, funds are immediately credited to your bank account. Speed and precision."
    }
  ];

  return (
    <section className="px-6 py-24 lg:px-12 bg-surface max-w-7xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="mb-16 text-center lg:text-left"
      >
        <h2 className="text-4xl md:text-5xl font-black tracking-tight font-headline">
          Simple. Secure.<br className="hidden lg:block" />Sovereign.
        </h2>
      </motion.div>
      
      <motion.div 
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-100px" }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {steps.map((step, idx) => (
          <motion.div 
            key={idx} 
            variants={item}
            className="relative bg-surface-container-low p-8 overflow-hidden group h-full"
          >
            <div className="absolute -right-4 -bottom-8 text-[120px] font-black text-primary/5 select-none font-headline leading-none">
              {step.num}
            </div>
            <div className="relative z-10">
              {step.icon}
              <h3 className="text-xl font-bold mb-3 font-headline">{step.title}</h3>
              <p className="text-on-surface-variant leading-relaxed">{step.desc}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
