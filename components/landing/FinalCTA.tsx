'use client';

import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

export default function FinalCTA() {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  return (
    <section className="h-[90vh] bg-[#0A0A0A] text-[#EBE8E2] relative flex flex-col items-center justify-center overflow-hidden">

      {/* Absolute dark geometry */}
      <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#EBE8E2]/20 to-transparent" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-[#EBE8E2]/5 rounded-full pointer-events-none" />

      <div className="container mx-auto px-6 relative z-10 text-center">
        <div className="max-w-[1000px] mx-auto">

          <motion.h2
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-[clamp(4rem,10vw,12rem)] font-bold tracking-[-0.05em] leading-[0.8] mb-16"
          >
            The truth <span className="font-[var(--font-serif)] italic font-light">is</span><br />
            <span className="font-[var(--font-serif)] italic font-light">waiting.</span>
          </motion.h2>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-6"
          >
            <button
              onClick={() => {
                if (isLoggedIn) {
                  router.push('/dashboard/file-rti');
                } else {
                  router.push('/login');
                }
              }}
              className="group inline-flex items-center gap-6 px-12 py-6 border border-[#EBE8E2]/20 text-[#EBE8E2] rounded-full font-sans text-[14px] uppercase tracking-widest hover:bg-[#EBE8E2] hover:text-[#0A0A0A] hover:scale-[1.02] transition-all duration-700 ease-[0.16,1,0.3,1]"
            >
              Initialize Ghost Mode
            </button>
            <div className="w-px h-16 bg-[#EBE8E2]/20" />
            <span className="text-[11px] font-[var(--font-serif)] italic text-[#EBE8E2]/50">
              100% Anonymous. Legally binding.
            </span>
          </motion.div>

        </div>
      </div>
    </section>
  );
}
