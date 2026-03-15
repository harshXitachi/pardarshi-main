'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';

export default function WelcomePopup() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setIsOpen(true), 300);
        return () => clearTimeout(timer);
    }, []);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8"
                style={{ background: 'rgba(10,10,10,0.6)' }}
                onClick={() => setIsOpen(false)}
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[900px] overflow-hidden rounded-2xl"
                >
                    {/* Top — dark dramatic header */}
                    <div className="bg-[#1A1A1A] px-10 py-10 md:py-12 relative overflow-hidden">
                        {/* Decorative grid */}
                        <div className="absolute inset-0 opacity-[0.04]" style={{
                            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                            backgroundSize: '24px 24px',
                        }} />
                        <div className="relative z-10">
                            <div className="flex items-center gap-2 mb-6">
                                <div className="w-2 h-2 rounded-full bg-[#0D7C66]" />
                                <span className="text-[11px] font-medium text-white/30 uppercase tracking-[0.15em]">Project Pardarshi — Phase 1 Prototype</span>
                            </div>
                            <h2 className="text-[clamp(1.8rem,4vw,2.8rem)] font-bold tracking-[-0.03em] text-white leading-[1.1]">
                                Welcome, Evaluators.
                            </h2>
                            <p className="text-[15px] text-white/40 mt-3 max-w-lg leading-relaxed">
                                This live deployment showcases the complete UI/UX, user journey, and frontend architecture of our anonymous RTI filing system.
                            </p>
                        </div>
                    </div>

                    {/* Bottom — light content */}
                    <div className="bg-[#FAFAF8]">
                        <div className="px-10 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Live */}
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-xl bg-[#0D7C66]/[0.08] flex items-center justify-center shrink-0 mt-0.5">
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#0D7C66]" />
                                </div>
                                <div>
                                    <h3 className="text-[14px] font-bold text-[#1A1A1A] mb-1">What is Live</h3>
                                    <p className="text-[13px] text-[#888] leading-[1.6]">
                                        The entire frontend flow — responsive design, user dashboard, ghost mode, step-by-step RTI drafting interface, AI analysis UI, emergency transparency mode, and public hub.
                                    </p>
                                </div>
                            </div>

                            {/* Simulated */}
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0 mt-0.5">
                                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                                </div>
                                <div>
                                    <h3 className="text-[14px] font-bold text-[#1A1A1A] mb-1">What is Simulated</h3>
                                    <p className="text-[13px] text-[#888] leading-[1.6]">
                                        The Python AI backend (LLM drafting) and Node.js headless bots (auto-filing) run locally. For this demo, responses are hardcoded for a stable experience.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Divider + CTA */}
                        <div className="px-10 pb-8 pt-2">
                            <p className="text-[13px] text-[#BBB] mb-5">
                                Click through the Ghost Mode filing process to see how civic transparency is made frictionless and 100% anonymous.
                            </p>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="group flex items-center gap-3 px-8 py-3.5 bg-[#1A1A1A] text-white rounded-full font-medium text-[14px] hover:bg-[#333] transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.12)]"
                            >
                                Acknowledge & Enter Prototype
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
