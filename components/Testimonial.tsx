"use client";

import { motion } from "framer-motion";
import { Quote } from "lucide-react";

export default function Testimonial() {
  return (
    <section className="px-6 py-24 lg:px-12 bg-surface max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <Quote size={64} className="text-primary opacity-30 mb-8" />
        <blockquote className="text-2xl md:text-4xl font-medium italic text-on-surface mb-12 leading-snug">
          "TrustWork solved the biggest pain point in my career. I no longer chase clients for payments. The platform is sharp, professional, and dead-on accurate."
        </blockquote>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-surface-container-high border-2 border-primary/20 flex items-center justify-center font-label font-bold text-xl text-primary">
            AM
          </div>
          <div>
            <div className="font-headline font-bold text-lg text-on-surface">Arjun M.</div>
            <div className="font-label text-xs text-on-surface-variant uppercase tracking-widest">Freelance Architect</div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
