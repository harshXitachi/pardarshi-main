'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/app/context/AuthContext';

export default function Hero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  // Removed expensive blur filters to immediately fix scroll lag.
  // Using pure transform and opacity for hardware-accelerated performance.
  const yText = useTransform(scrollYProgress, [0, 1], [0, 250]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  // CTA appears later
  const ctaY = useTransform(scrollYProgress, [0, 0.2, 0.4], [100, 100, 0]);
  const ctaOpacity = useTransform(scrollYProgress, [0, 0.2, 0.4], [0, 0, 1]);

  return (
    <section ref={containerRef} className="relative h-[110vh] bg-[#EBE8E2] text-[#0A0A0A] overflow-hidden selection:bg-[#0A0A0A] selection:text-[#EBE8E2]">

      {/* Floating Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 md:px-12 py-8 flex items-center justify-between pointer-events-none">
        <Link href="/" className="text-xl font-bold tracking-tight flex items-center gap-1.5 pointer-events-auto">
          <span className="font-[var(--font-hindi)] text-[24px]">पारदर्शी</span><span className="opacity-50">.</span>
        </Link>
        <div className="hidden md:flex items-center gap-10 pointer-events-auto">
          {['Process', 'Architecture', 'Scale'].map((item) => (
            <Link key={item} href={`#${item.toLowerCase()}`} className="text-[12px] font-medium tracking-[0.05em] uppercase hover:opacity-50 transition-opacity">
              {item}
            </Link>
          ))}
        </div>
        <div className="hidden md:block pointer-events-auto">
          <span className="text-[12px] font-mono tracking-widest uppercase opacity-70">v1.0.0</span>
        </div>
      </nav>

      {/* Extreme Cinematic Typography - NO entry animations, pure brutalist presence */}
      <motion.div
        style={{ y: yText, opacity }}
        className="sticky top-0 h-screen w-full flex items-center justify-center pointer-events-none will-change-transform"
      >
        <div className="container mx-auto px-6 text-center">
          <div className="flex flex-col items-center">
            <h1 className="text-[clamp(4.5rem,15vw,17rem)] leading-[0.75] tracking-[-0.05em] text-[#0A0A0A] flex flex-col items-center">
              <span className="font-sans font-bold">The right</span>
              <span className="font-[var(--font-serif)] italic font-light tracking-[-0.02em] ml-[10vw]">to know.</span>
            </h1>
          </div>

          <div className="absolute bottom-12 left-1/2 -translate-x-1/2 text-[11px] font-medium tracking-[0.2em] uppercase text-[#0A0A0A]/40 hidden lg:flex flex-col items-center gap-4">
            <span>Scroll forward</span>
            <div className="w-px h-12 bg-[#0A0A0A]/20" />
          </div>
        </div>
      </motion.div>

      {/* Delayed CTA appearing from bottom */}
      <motion.div
        style={{ y: ctaY, opacity: ctaOpacity }}
        className="fixed bottom-12 left-1/2 -translate-x-1/2 z-40 pointer-events-auto will-change-transform"
      >
        <button
          onClick={() => {
            if (isLoggedIn) {
              router.push('/dashboard/file-rti');
            } else {
              router.push('/login');
            }
          }}
          className="group flex items-center gap-4 bg-[#0A0A0A] text-[#EBE8E2] px-2 py-2 pr-6 rounded-full hover:scale-105 transition-transform duration-500 shadow-[0_20px_40px_rgba(0,0,0,0.15)]"
        >
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
            <ArrowRight className="w-4 h-4 relative z-10 group-hover:rotate-[-45deg] transition-transform duration-500" />
          </div>
          <span className="text-[14px] font-semibold tracking-tight">Enter Ghost Mode</span>
        </button>
      </motion.div>

    </section>
  );
}
