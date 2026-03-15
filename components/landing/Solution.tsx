"use client";

import { motion } from "motion/react";

export default function Solution() {
  return (
    <section className="py-32 lg:py-44 bg-white relative overflow-hidden">
      <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">

        {/* Full-width stacked layout — NOT centered heading + mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          {/* Left side — 5 cols, sticky  */}
          <div className="lg:col-span-5">
            <motion.p
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-[13px] font-medium tracking-[0.2em] uppercase text-[#0D7C66] mb-6"
            >
              The Solution
            </motion.p>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8 }}
              className="text-[clamp(2rem,4vw,3.5rem)] font-bold tracking-[-0.03em] text-[#1A1A1A] leading-[1.1] mb-6"
            >
              Meet Pardarshi.
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-[16px] text-[#888] leading-[1.7] mb-10"
            >
              An end-to-end RTI intelligence system that handles drafting, filing, tracking, and analyzing government responses — so you don&apos;t have to.
            </motion.p>

            {/* Inline capabilities — NOT cards, just a clean list */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="space-y-5"
            >
              {[
                { label: "AI Drafting", detail: "Plain language → Legal RTI application" },
                { label: "Anonymous Filing", detail: "Legal proxy system, your name stays hidden" },
                { label: "Response Analysis", detail: "OCR + AI reads government PDFs for you" },
                { label: "Smart Appeals", detail: "Automated first & second appeal generation" },
              ].map((item, i) => (
                <div key={item.label} className="flex items-start gap-4 group">
                  <div className="text-[13px] font-bold text-[#DDD] group-hover:text-[#0D7C66] transition-colors mt-0.5 shrink-0 w-6">{String(i + 1).padStart(2, '0')}</div>
                  <div>
                    <div className="text-[15px] font-semibold text-[#1A1A1A]">{item.label}</div>
                    <div className="text-[13px] text-[#999] mt-0.5">{item.detail}</div>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right side — 7 cols, testimonial-style card */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 1, delay: 0.2 }}
            className="lg:col-span-7"
          >
            <div className="rounded-[24px] bg-[#111] p-8 md:p-12 text-white relative overflow-hidden">
              {/* Decorative grid dots */}
              <div className="absolute inset-0 opacity-[0.03]" style={{
                backgroundImage: `radial-gradient(circle, white 1px, transparent 1px)`,
                backgroundSize: "24px 24px",
              }} />

              <div className="relative z-10">
                <p className="text-[clamp(1.2rem,2.5vw,1.75rem)] font-medium leading-[1.5] mb-8 text-white/90">
                  &ldquo;I filed an RTI about my ward&apos;s road budget in 2 minutes. Got a structured response back in 18 days.
                  Didn&apos;t have to reveal my name.&rdquo;
                </p>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-[13px] font-bold">
                    AK
                  </div>
                  <div>
                    <div className="text-[14px] font-medium">Anonymous Citizen</div>
                    <div className="text-[12px] text-white/40">Mumbai, Maharashtra</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
