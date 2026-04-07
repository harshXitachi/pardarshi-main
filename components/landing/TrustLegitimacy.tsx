"use client";

import { motion } from "motion/react";
import { ShieldCheck, LockKeyhole, Building2, CheckCircle2, ArrowDown } from "lucide-react";

export default function TrustLegitimacy() {
    const guarantees = [
        "Your IP, name, and identity are never stored or shared",
        "RTI filed through a legal proxy under Section 6(2)",
        "End-to-end encrypted communication channel",
        "Compliant with RTI Act 2005 and IT Act provisions",
    ];

    return (
        <section className="py-28 lg:py-36 bg-[#FAFAF8]">
            <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

                    {/* Left: Text — 5 columns */}
                    <div className="lg:col-span-5">
                        <motion.p
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5 }}
                            className="text-[13px] font-semibold uppercase tracking-[0.15em] text-[#0D7C66] mb-4"
                        >
                            Trust & Privacy
                        </motion.p>
                        <motion.h2
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-80px" }}
                            transition={{ duration: 0.8 }}
                            className="text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.025em] text-[#1A1A1A] leading-[1.15] mb-5"
                        >
                            Your identity is never exposed.
                        </motion.h2>
                        <motion.p
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7, delay: 0.1 }}
                            className="text-[15px] text-[#6B6B6B] leading-[1.7] mb-8"
                        >
                            Pardarshi uses a legal proxy architecture so your name never appears on any government document. Ever.
                        </motion.p>

                        <motion.ul
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.7, delay: 0.2 }}
                            className="space-y-3"
                        >
                            {guarantees.map((item) => (
                                <li key={item} className="flex items-start gap-3">
                                    <CheckCircle2 className="w-[18px] h-[18px] text-[#0D7C66] shrink-0 mt-0.5" />
                                    <span className="text-[14px] text-[#6B6B6B] leading-[1.6]">{item}</span>
                                </li>
                            ))}
                        </motion.ul>
                    </div>

                    {/* Right: Diagram — 7 columns */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.15 }}
                        className="lg:col-span-7"
                    >
                        <div className="rounded-[28px] bg-white border border-black/[0.06] shadow-[0_12px_50px_-10px_rgba(0,0,0,0.06)] p-8 md:p-10">
                            <div className="flex flex-col items-center gap-0">
                                {/* Citizen */}
                                <div className="flex items-center gap-4 rounded-2xl border border-black/[0.06] bg-[#FAFAF8] px-6 py-4 w-full max-w-sm">
                                    <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                                        <LockKeyhole className="w-5 h-5 text-amber-600" />
                                    </div>
                                    <div>
                                        <div className="text-[15px] font-semibold text-[#1A1A1A]">Citizen (You)</div>
                                        <div className="text-[12px] text-[#999]">Identity encrypted & anonymized</div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center py-2">
                                    <ArrowDown className="w-4 h-4 text-[#CCC]" />
                                </div>

                                {/* Pardarshi Shield — the standout card */}
                                <div className="flex items-center gap-4 rounded-2xl bg-[#0D7C66] px-6 py-5 w-full max-w-sm shadow-[0_8px_30px_-6px_rgba(13,124,102,0.3)]">
                                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                                        <ShieldCheck className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                        <div className="text-[15px] font-semibold text-white">Pardarshi Proxy Shield</div>
                                        <div className="text-[12px] text-white/60">Sec. 6(2), RTI Act 2005</div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-center py-2">
                                    <ArrowDown className="w-4 h-4 text-[#CCC]" />
                                </div>

                                {/* Government */}
                                <div className="flex items-center gap-4 rounded-2xl border border-black/[0.06] bg-[#FAFAF8] px-6 py-4 w-full max-w-sm">
                                    <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center">
                                        <Building2 className="w-5 h-5 text-zinc-500" />
                                    </div>
                                    <div>
                                        <div className="text-[15px] font-semibold text-[#1A1A1A]">Government Office</div>
                                        <div className="text-[12px] text-[#999]">Receives legal draft only</div>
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
