'use client';

export default function Features() {
  return (
    <section id="architecture" className="pt-32 pb-40 lg:pt-56 lg:pb-64 bg-[#0A0A0A] text-[#EBE8E2] border-t border-[#EBE8E2]/5">
      <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">

        <div className="max-w-[1000px] mb-32 lg:mb-48">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#EBE8E2]/40 mb-8">
            The Architecture
          </p>
          <h2 className="text-[clamp(3.5rem,7vw,7rem)] font-bold tracking-[-0.04em] leading-[0.95] text-[#EBE8E2]">
            Built like a <span className="font-[var(--font-serif)] italic font-light ml-4">weapon.</span><br />
            Designed like a tool.
          </h2>
        </div>

        {/* Massive Overlapping Editorial Cards - Stripped entry animations for a grounded, structural feel */}
        <div className="space-y-32 md:space-y-48 lg:space-y-64 relative">

          {/* Card 1 */}
          <div className="grid md:grid-cols-2 gap-12 lg:gap-24 items-center">
            <div className="relative">
              <div className="aspect-square bg-[#111] p-8 lg:p-12 font-mono text-[11px] lg:text-[13px] leading-[1.9] text-[#EBE8E2]/50 shadow-2xl relative z-10 hidden md:block border border-[#EBE8E2]/5">
                <div className="text-[#EBE8E2] mb-6">■ pardarshi compile --target="BMC"</div>
                <div><span className="opacity-40">→</span> Analyzing question...</div>
                <div><span className="opacity-40">→</span> Identified dept: <span className="text-[#EBE8E2]">Municipal Corporation</span></div>
                <div><span className="opacity-40">→</span> PIO found: <span className="text-[#EBE8E2]">Ward 42</span></div>
                <div><span className="opacity-40">→</span> Mapping to Section 6(1)...</div>
                <div><span className="opacity-40">→</span> Injecting safe-harbors...</div>
                <div className="mt-8 pt-8 border-t border-[#EBE8E2]/10 text-white italic font-[var(--font-serif)] text-[16px]">Ready for dispatch.</div>
              </div>
            </div>
            <div>
              <div className="text-[100px] font-[var(--font-serif)] italic leading-none text-[#EBE8E2]/10 mb-[-40px]">01</div>
              <h3 className="text-[clamp(2.5rem,4vw,3.5rem)] font-bold tracking-tight text-[#EBE8E2] leading-tight mb-6">
                AI trained on RTI law.
              </h3>
              <p className="text-[16px] text-[#EBE8E2]/60 leading-[1.8] max-w-md font-light">
                Not a generic wrapper. Our engine understands Section 6 protocols and precise departmental hierarchies across 300+ government bodies.
              </p>
            </div>
          </div>

          {/* Card 2 (Reversed) */}
          <div className="grid md:grid-cols-2 gap-12 lg:gap-24 items-center">
            <div className="order-2 md:order-1 flex justify-end">
              <div className="text-right">
                <div className="text-[100px] font-[var(--font-serif)] italic leading-none text-[#EBE8E2]/10 mb-[-40px]">02</div>
                <h3 className="text-[clamp(2.5rem,4vw,3.5rem)] font-bold tracking-tight text-[#EBE8E2] leading-tight mb-6">
                  Ghost Mode.
                </h3>
                <p className="text-[16px] text-[#EBE8E2]/60 leading-[1.8] max-w-md font-light ml-auto">
                  Your identity is never stored. A registered legal proxy signs the document. The government only sees our proxy.
                </p>
              </div>
            </div>
            <div className="order-1 md:order-2 relative h-full flex items-center justify-center">
              <div className="w-[1px] h-full absolute left-1/2 -translate-x-1/2 bg-[#EBE8E2]/10" />
              <div className="w-full h-[1px] absolute top-1/2 -translate-y-1/2 bg-[#EBE8E2]/10" />
              <div className="relative z-10 aspect-[4/3] w-full max-w-[400px] bg-[#EBE8E2] text-[#0A0A0A] p-10 flex flex-col justify-center">
                <div className="text-[4rem] font-bold tracking-tighter leading-none mb-6">100%</div>
                <div className="text-[13px] font-[var(--font-serif)] italic hover:opacity-50 transition-opacity cursor-default">Identity Encrypted.</div>
                <div className="text-[13px] font-[var(--font-serif)] italic hover:opacity-50 transition-opacity cursor-default">Proxy Dispatched.</div>
                <div className="text-[13px] font-[var(--font-serif)] italic hover:opacity-50 transition-opacity cursor-default">IP Scrubbed.</div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
