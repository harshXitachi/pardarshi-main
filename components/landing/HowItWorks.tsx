'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

const steps = [
    {
        num: "01.",
        title: "Ask in plain language.",
        desc: "No need to quote sections or know the PIO. Type your question like you're asking a human.",
    },
    {
        num: "02.",
        title: "AI drafts the exact legal application.",
        desc: "Our engine maps your query to the precise department and drafts a compliant Section 6(1) document.",
    },
    {
        num: "03.",
        title: "Filed autonomously via proxy.",
        desc: "A registered legal proxy submits the application. Your identity never touches a government portal.",
    },
    {
        num: "04.",
        title: "Answers extracted & structured.",
        desc: "When they respond with scanned PDFs, our OCR engine extracts the data instantly.",
    },
];

const NativeStep = ({ step, index }: { step: any, index: number }) => {
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ["start 80%", "center 40%"]
    });

    const opacity = useTransform(scrollYProgress, [0, 1], [0.2, 1]);

    return (
        <motion.div
            ref={ref}
            style={{ opacity }}
            className="pb-32 last:pb-0"
        >
            <div className="text-[14px] font-[var(--font-mono)] tracking-widest text-[#0A0A0A]/40 mb-6 w-full">
                {step.num}
            </div>
            <h3 className="text-[clamp(2.5rem,4vw,3.5rem)] font-bold tracking-[-0.04em] text-[#0A0A0A] leading-[1.05] mb-6">
                {step.title}
            </h3>
            <p className="text-[18px] md:text-[22px] text-[#0A0A0A]/60 leading-[1.5] max-w-lg font-light font-[var(--font-serif)] italic">
                {step.desc}
            </p>
        </motion.div>
    );
};

export default function HowItWorks() {
    return (
        <section id="process" className="py-32 lg:py-64 bg-[#EBE8E2] text-[#0A0A0A] border-t border-[#0A0A0A]/10">

            <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24 relative">

                    {/* Sticky Left Intro */}
                    <div className="lg:col-span-5 relative">
                        <div className="lg:sticky lg:top-40">
                            <p className="text-[11px] font-medium tracking-[0.2em] uppercase mb-8 text-[#0A0A0A]/40">
                                The Process
                            </p>
                            <h2 className="text-[clamp(3rem,5vw,4.5rem)] font-bold tracking-[-0.04em] leading-[1.05] mb-8">
                                Frictionless.<br />
                                Invisible.<br />
                                <span className="font-[var(--font-serif)] italic font-light">Relentless.</span>
                            </h2>
                            <p className="text-[14px] text-[#0A0A0A]/60 leading-relaxed max-w-sm">
                                We abstracted away the bureaucracy. The platform handles drafting, proxy filing, and parsing. You just ask the questions.
                            </p>
                        </div>
                    </div>

                    {/* Scrolling Right List (Replacing glitchy horizontal scroll) */}
                    <div className="lg:col-span-7 pt-12 lg:pt-0">
                        {steps.map((step, idx) => (
                            <NativeStep key={step.num} step={step} index={idx} />
                        ))}
                    </div>

                </div>
            </div>
        </section>
    );
}
