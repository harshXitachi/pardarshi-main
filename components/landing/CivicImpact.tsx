'use client';

export default function CivicImpact() {
    return (
        <section id="scale" className="py-32 lg:py-64 bg-[#EBE8E2] text-[#0A0A0A] border-t border-[#0A0A0A]/10">

            <div className="container mx-auto px-6 relative z-10">

                {/* Massive Scale Element */}
                <div className="border-b border-[#0A0A0A]/10 pb-12 mb-20">
                    <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#0A0A0A]/40 mb-6">
                        The Scale
                    </div>
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
                        <h2 className="text-[clamp(6rem,12vw,14rem)] font-bold tracking-tighter leading-[0.8] selection:bg-[#0A0A0A] selection:text-[#EBE8E2]">
                            12.4k<span className="font-[var(--font-serif)] text-[#0A0A0A]/20 italic">+</span>
                        </h2>
                        <p className="text-[clamp(1.5rem,2.5vw,2.5rem)] font-[var(--font-serif)] italic text-[#0A0A0A]/60 max-w-md leading-[1.1] pb-4">
                            Citizens chose to remain invisible.
                        </p>
                    </div>
                </div>

                {/* Brutalist Data Grid - NO animations, strict structure */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-y border-[#0A0A0A]/10">
                    {[
                        { num: "340", label: "Govt. Departments Reached" },
                        { num: "98k", label: "Documents Parsed by Engine" },
                        { num: "Zero", label: "Identity Leaks" },
                    ].map((stat, i) => (
                        <div key={i} className={`p-10 lg:p-16 flex flex-col justify-between aspect-square group ${i !== 2 ? 'md:border-r border-b md:border-b-0 border-[#0A0A0A]/10' : ''}`}>
                            <div className="text-[11px] uppercase tracking-widest text-[#0A0A0A]/40 font-medium w-3/4">
                                {stat.label}
                            </div>
                            <div className="text-[clamp(3.5rem,6vw,5rem)] font-bold tracking-[-0.03em] leading-none group-hover:text-[#0D7C66] transition-colors duration-500">
                                {stat.num}
                            </div>
                        </div>
                    ))}
                </div>

            </div>
        </section>
    );
}
