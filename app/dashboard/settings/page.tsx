'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
  const [ghostMode, setGhostMode] = useState(true);
  const { user, logout } = useAuth();

  return (
    <div className="max-w-[1400px] mx-auto px-6 lg:px-12">

      {/* Editorial Header */}
      <div className="mb-32">
        <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
          Control Panel
        </p>
        <h1 className="text-[clamp(4rem,8vw,7rem)] font-[var(--font-serif)] italic leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] tracking-[-0.02em]">
          Configuration.
        </h1>
      </div>

      <div className="flex flex-col gap-32">

        {/* Section: Identity */}
        <section className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-32">
            <div className="lg:w-1/3">
              <h2 className="text-[32px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">Identity</h2>
              <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 leading-relaxed max-w-sm">
                How you are perceived on the public ledger when Ghost Mode is deactivated.
              </p>
            </div>

            <div className="lg:w-2/3 space-y-12 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pt-12">

              <div className="flex items-end gap-12 border-b border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5 pb-12">
                {user?.avatar ? (
                  <img src={user.avatar} alt="Profile" className="w-24 h-24 rounded-full border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 shrink-0" />
                ) : (
                  <div className="w-24 h-24 rounded-full bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#0A0A0A] flex items-center justify-center text-[32px] font-[var(--font-serif)] italic shrink-0">
                    {user?.name.charAt(0) || 'U'}
                  </div>
                )}
                <div className="flex-1 w-full min-w-0">
                  <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2">Primary Alias</div>
                  <input type="text" defaultValue={user?.name || "Unknown Agent"} className="bg-transparent text-[32px] md:text-[48px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] tracking-tight focus:outline-none placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20 w-full truncate" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div>
                  <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-4">Transmission Address</div>
                  <input type="email" defaultValue={user?.email || "No Email Provided"} className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-4 text-[20px] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out" />
                </div>
                <div>
                  <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-4">Network ID</div>
                  <div className="w-full py-4 text-[20px] font-[var(--font-mono)] text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 cursor-not-allowed">
                    {user ? user.id.toUpperCase() : 'NO-SESSION'}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>


        {/* Section: Ghost Mode (Advanced Features) */}
        <section className="animate-in fade-in slide-in-from-bottom-8 duration-700 delay-100">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-32">
            <div className="lg:w-1/3">
              <h2 className="text-[32px] font-bold tracking-tight text-[#0D7C66] mb-4">Ghost Mode</h2>
              <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 leading-relaxed max-w-sm">
                Cryptographically separate your biological identity from your legal footprint on the network.
              </p>
            </div>

            <div className="lg:w-2/3 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pt-12">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8 mb-16">
                <div>
                  <h3 className="text-[24px] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] mb-2">Legal Proxy Matrix</h3>
                  <div className="text-[13px] font-mono text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 uppercase tracking-widest flex items-center gap-3">
                    Status: {ghostMode ? <span className="text-[#0D7C66]">Encrypted</span> : <span className="text-[#0A0A0A] dark:text-[#FAFAFA]">Exposed</span>}
                  </div>
                </div>

                {/* Premium Typographic Toggle */}
                <button
                  onClick={() => setGhostMode(!ghostMode)}
                  className={`group relative flex items-center justify-between w-48 h-16 rounded-full px-2 transition-all duration-700 ease-[0.16,1,0.3,1] ${ghostMode ? 'bg-[#0A0A0A] dark:bg-[#FAFAFA]' : 'bg-[#0A0A0A]/5 dark:bg-[#FAFAFA]/5 border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10'}`}
                >
                  <span className={`text-[10px] font-bold uppercase tracking-widest z-10 w-1/2 text-center transition-colors duration-500 ${!ghostMode ? 'text-[#0A0A0A] dark:text-[#FAFAFA]' : 'text-transparent'}`}>OFF</span>
                  <span className={`text-[10px] font-bold uppercase tracking-widest z-10 w-1/2 text-center transition-colors duration-500 ${ghostMode ? 'text-[#EBE8E2] dark:text-[#09090B]' : 'text-transparent'}`}>ON</span>

                  <div className={`absolute top-2 w-[84px] h-12 rounded-full transition-transform duration-700 ease-[0.16,1,0.3,1] flex items-center justify-center ${ghostMode ? 'translate-x-[92px] bg-[#EBE8E2] dark:bg-[#09090B]' : 'translate-x-0 bg-[#0A0A0A] dark:bg-[#FAFAFA] shadow-sm'}`}>
                    {ghostMode && <Check className="w-5 h-5 text-[#0A0A0A] dark:text-[#FAFAFA]" />}
                  </div>
                </button>
              </div>

              <div className="space-y-6">
                {[
                  { label: 'Identity Scrubbing', desc: 'AES-256 encryption strips biological identifiers from public payloads.' },
                  { label: 'Proxy Delegation', desc: 'Automated legal proxies absorb risk on Section 6(1) queries.' },
                ].map((layer, i) => (
                  <div key={i} className={`flex items-start gap-6 pb-6 border-b border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5 transition-opacity duration-500 ${ghostMode ? 'opacity-100' : 'opacity-30 grayscale'}`}>
                    <div className="text-[11px] font-mono mt-1 text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30">0{i + 1}</div>
                    <div>
                      <h4 className="text-[18px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] mb-1">{layer.label}</h4>
                      <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">{layer.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </section>


        {/* Section: Security */}
        <section className="animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
          <div className="flex flex-col lg:flex-row gap-12 lg:gap-32">
            <div className="lg:w-1/3">
              <h2 className="text-[32px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">Security</h2>
              <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 leading-relaxed max-w-sm">
                Manage your credentials and active sessions on the Pardarshi network.
              </p>
            </div>

            <div className="lg:w-2/3 space-y-16 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pt-12">

              <div>
                <h3 className="text-[20px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] mb-8">Change Password</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <input type="password" placeholder="Current Authentication Matrix" className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-4 text-[16px] font-mono text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20" />
                  <input type="password" placeholder="New Authentication Matrix" className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-4 text-[16px] font-mono text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20" />
                </div>
                <button className="mt-8 text-[11px] font-bold uppercase tracking-[0.2em] border-b border-[#0A0A0A] dark:border-[#FAFAFA] pb-1 hover:opacity-50 transition-opacity">
                  Cycle Credentials
                </button>
              </div>

              <div>
                <h3 className="text-[20px] font-[var(--font-serif)] italic text-rose-600 mb-8">Danger Zone</h3>
                <p className="text-[14px] font-medium text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 mb-8 max-w-md leading-relaxed">
                  Scrub your entire history from the network. This irreversible action deletes all records permanently from the Vercel architecture.
                </p>
                <button onClick={() => logout()} className="inline-flex items-center gap-3 px-8 py-4 bg-transparent border border-rose-600 text-rose-600 rounded-full text-[12px] font-bold uppercase tracking-widest hover:bg-rose-600 hover:text-white transition-all duration-500 ease-out">
                  Terminate Session <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          </div>
        </section>

      </div>
    </div>
  );
}
