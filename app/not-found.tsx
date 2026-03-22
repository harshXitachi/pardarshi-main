'use client';

import { motion } from 'motion/react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function NotFound() {
    return (
        <div className="relative min-h-screen bg-[#EBE8E2] dark:bg-[#09090B] text-[#0A0A0A] dark:text-[#FAFAFA] overflow-hidden flex flex-col items-center justify-center selection:bg-[#0A0A0A] selection:text-[#EBE8E2] dark:selection:bg-[#FAFAFA] dark:selection:text-[#09090B]">

            {/* Background Noise/Scanline Effect */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05] z-0"
                style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")' }}>
            </div>

            {/* Grid Pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(10,10,10,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(10,10,10,0.02)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(250,250,250,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(250,250,250,0.02)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none z-0" />

            {/* Header/Nav overlay */}
            <nav className="absolute top-0 left-0 right-0 p-6 md:p-12 z-50 flex justify-between items-center pointer-events-none">
                <div className="text-xl font-bold tracking-tight flex items-center gap-1.5 opacity-50">
                    <span className="font-[var(--font-hindi)] text-[24px]">पारदर्शी</span><span>.</span>
                </div>
                <div className="text-[11px] font-mono tracking-widest uppercase opacity-40">
                    System Error / Code 404
                </div>
            </nav>

            {/* Main Content */}
            <div className="relative z-10 container mx-auto px-6 text-center flex flex-col items-center justify-center h-full">

                {/* Animated 404 Typography */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                    className="relative"
                >
                    {/* Subtle glitch layer */}
                    <motion.h1
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 0.1, x: [-5, 5, -3, 3, 0] }}
                        transition={{ duration: 0.4, delay: 1, times: [0, 0.2, 0.4, 0.6, 1], repeat: Infinity, repeatDelay: 4 }}
                        className="absolute inset-0 text-[clamp(8rem,25vw,25rem)] font-bold tracking-tighter leading-none text-rose-600 blur-[2px]"
                    >
                        404
                    </motion.h1>

                    <h1 className="text-[clamp(8rem,25vw,25rem)] font-bold tracking-tighter leading-none text-[#0A0A0A] dark:text-[#FAFAFA] flex items-center justify-center relative">
                        <span className="relative z-10">4</span>
                        <span className="font-[var(--font-serif)] italic font-light tracking-[-0.05em] mx-[-2vw] relative z-20">0</span>
                        <span className="relative z-10">4</span>
                    </h1>
                </motion.div>

                {/* Badge & Text */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                    className="flex flex-col items-center mt-4 md:mt-8"
                >
                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-rose-500/30 bg-rose-500/5 text-rose-600 dark:text-rose-400 text-[11px] font-mono tracking-widest uppercase mb-6">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Classified Record Missing
                    </div>

                    <p className="max-w-md text-[16px] md:text-[20px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 leading-relaxed">
                        The information you are seeking appears to have been redacted, moved, or never existed in the public domain.
                    </p>
                </motion.div>

                {/* Interactive CTA */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 1, delay: 0.8 }}
                    className="mt-16"
                >
                    <Link href="/"
                        className="group flex items-center gap-3 px-8 py-4 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-105 transition-all duration-500 shadow-2xl relative overflow-hidden"
                    >
                        <span className="absolute inset-0 bg-white/20 dark:bg-black/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500 rounded-full" />
                        <ArrowLeft className="w-4 h-4 relative z-10 group-hover:-translate-x-1 transition-transform duration-300" />
                        <span className="relative z-10">Return to Operations</span>
                    </Link>
                </motion.div>

                {/* Bottom Coordinates/Details */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.3 }}
                    transition={{ duration: 2, delay: 1.5 }}
                    className="absolute bottom-8 left-0 right-0 flex justify-between px-6 md:px-12 text-[10px] font-mono uppercase tracking-[0.3em] pointer-events-none"
                >
                    <span>Pardarshi // RTI</span>
                    <span className="hidden md:inline-block">Status: Redacted</span>
                    <span>Access Denied</span>
                </motion.div>
            </div>

        </div>
    );
}
