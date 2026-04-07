import Hero from '@/components/landing/Hero';
import Problem from '@/components/landing/Problem';
import Features from '@/components/landing/Features';
import CivicImpact from '@/components/landing/CivicImpact';
import HowItWorks from '@/components/landing/HowItWorks';
import FinalCTA from '@/components/landing/FinalCTA';
import Footer from '@/components/landing/Footer';

export default function Home() {
  return (
    <main className="min-h-screen text-[#0A0A0A] overflow-hidden font-sans">
      <Hero />
      <Problem />
      <HowItWorks />
      <Features />
      <CivicImpact />
      <FinalCTA />
      <Footer />
    </main>
  );
}
