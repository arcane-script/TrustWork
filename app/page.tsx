import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import MarqueeSection from "@/components/Marquee";
import HowItWorks from "@/components/HowItWorks";
import Features from "@/components/Features";
import Comparison from "@/components/Comparison";
import Testimonial from "@/components/Testimonial";
import CTA from "@/components/CTA";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="trust-glow">
      <Navbar />
      <Hero />
      <MarqueeSection />
      <HowItWorks />
      <Features />
      <Comparison />
      <Testimonial />
      <CTA />
      <Footer />
    </main>
  );
}
