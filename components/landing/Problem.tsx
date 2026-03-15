'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

export default function Problem() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const yText = useTransform(scrollYProgress, [0, 1], [150, -150]);

  return (
    <section ref={containerRef} className="py-32 lg:py-64 bg-[#0A0A0A] text-[#EBE8E2] relative overflow-hidden">

      <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">

        <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24">

          {/* Massive Number Left */}
          <div className="lg:col-span-4 flex items-start">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="text-[clamp(6rem,15vw,12rem)] font-bold tracking-tighter leading-none text-[#EBE8E2] mb-4">
                12<span className="text-[#EBE8E2]/30">m</span>
              </div>
              <div className="text-[13px] font-medium tracking-[0.2em] uppercase text-[#EBE8E2]/50">
                RTIs filed in India every year.
              </div>
            </motion.div>
          </div>

          {/* Sweeping Text Right */}
          <div className="lg:col-span-8 lg:col-start-5">
            <motion.div style={{ y: yText }} className="pt-20 lg:pt-40">
              <h2 className="text-[clamp(2.5rem,5vw,5.5rem)] font-bold tracking-[-0.04em] leading-[1.05] mb-16">
                <span className="text-[#EBE8E2]/30">Yet less than 40% get a meaningful response. </span>
                <span className="font-[var(--font-serif)] italic font-light tracking-normal">And 78% of citizens </span>
                <span className="text-[#EBE8E2]">are afraid to ask under their own name.</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 border-t border-[#EBE8E2]/10 pt-12">
                <div className="flex flex-col">
                  <span className="text-[11px] text-[#EBE8E2]/50 uppercase tracking-[0.2em] mb-3">System Backlog</span>
                  <span className="font-[var(--font-serif)] text-[3rem] italic leading-none mb-1">34 Days</span>
                  <span className="text-[14px] text-[#EBE8E2]/70">Average delay past legimit limit</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] text-[#EBE8E2]/50 uppercase tracking-[0.2em] mb-3">Bureaucratic Friction</span>
                  <span className="font-[var(--font-serif)] text-[3rem] italic leading-none mb-1">62%</span>
                  <span className="text-[14px] text-[#EBE8E2]/70">Of requests rejected on technicalities</span>
                </div>
              </div>
            </motion.div>
          </div>

        </div>

      </div>
    </section>
  );
}
