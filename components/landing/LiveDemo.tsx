"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Sparkles, Send, FileText } from "lucide-react";

const userQuestion = "Where was the road construction budget spent in Ward 42?";

export default function LiveDemo() {
    const [typedText, setTypedText] = useState("");
    const [showAI, setShowAI] = useState(false);

    useEffect(() => {
        let i = 0;
        const timer = setInterval(() => {
            if (i < userQuestion.length) {
                setTypedText(userQuestion.slice(0, i + 1));
                i++;
            } else {
                clearInterval(timer);
                setTimeout(() => setShowAI(true), 600);
            }
        }, 50);
        return () => clearInterval(timer);
    }, []);

    return (
        <section className="py-28 lg:py-36 bg-white">
            <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">

                <div className="max-w-2xl mx-auto text-center mb-14">
                    <motion.p
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                        className="text-[13px] font-semibold uppercase tracking-[0.15em] text-[#0D7C66] mb-4"
                    >
                        Live Preview
                    </motion.p>
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, margin: "-80px" }}
                        transition={{ duration: 0.8 }}
                        className="text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.025em] text-[#1A1A1A] leading-[1.15]"
                    >
                        See it in action.
                    </motion.h2>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9 }}
                    className="max-w-3xl mx-auto"
                >
                    <div className="rounded-[28px] bg-[#FAFAF8] border border-black/[0.06] shadow-[0_24px_80px_-12px_rgba(0,0,0,0.06)] overflow-hidden">
                        {/* Window chrome */}
                        <div className="h-11 bg-white border-b border-black/[0.04] flex items-center px-5 gap-2">
                            <div className="flex gap-2">
                                <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                                <div className="w-3 h-3 rounded-full bg-[#FDBC40]" />
                                <div className="w-3 h-3 rounded-full bg-[#28C840]" />
                            </div>
                            <div className="mx-auto text-[11px] text-[#999] font-mono">pardarshi.app/demo</div>
                        </div>

                        <div className="p-6 md:p-8 space-y-6">
                            {/* User input */}
                            <div className="flex items-start gap-3">
                                <div className="w-8 h-8 rounded-xl bg-zinc-100 flex items-center justify-center shrink-0 mt-0.5">
                                    <Send className="w-4 h-4 text-[#999]" />
                                </div>
                                <div className="rounded-2xl rounded-tl-md bg-white border border-black/[0.06] px-5 py-3.5 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                                    <p className="text-[14px] text-[#1A1A1A] leading-relaxed">
                                        {typedText}
                                        <span className="inline-block w-[2px] h-[16px] bg-[#0D7C66] ml-0.5 animate-pulse align-middle" />
                                    </p>
                                </div>
                            </div>

                            {/* AI response */}
                            {showAI && (
                                <motion.div
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.5 }}
                                    className="flex items-start gap-3"
                                >
                                    <div className="w-8 h-8 rounded-xl bg-[#0D7C66] flex items-center justify-center shrink-0 mt-0.5">
                                        <Sparkles className="w-4 h-4 text-white" />
                                    </div>
                                    <div className="flex-1 rounded-2xl rounded-tl-md bg-white border border-black/[0.06] px-5 py-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                                        <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#0D7C66] font-medium mb-3">RTI Draft Generated</div>
                                        <p className="text-[13px] text-[#6B6B6B] font-mono leading-[1.8]">
                                            To the Public Information Officer,<br />
                                            Municipal Corporation, Ward 42<br /><br />
                                            Subject: Request under RTI Act, 2005<br /><br />
                                            Kindly provide details of all budget allocated and expenditure on road construction in Ward 42 for FY 2024-25...
                                        </p>
                                        <div className="mt-5 flex flex-wrap items-center gap-3">
                                            <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1A1A1A] text-white rounded-xl text-[13px] font-medium hover:bg-[#333] transition-colors shadow-[0_2px_8px_rgba(0,0,0,0.1)]">
                                                <FileText className="w-3.5 h-3.5" />
                                                Submit Anonymously
                                            </button>
                                            <span className="text-[12px] text-[#BBB]">Takes ~30 seconds</span>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    );
}
