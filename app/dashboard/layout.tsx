'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ArrowUpRight, Search, Menu, X, CheckCircle2 } from 'lucide-react';
import { ThemeProvider } from '../components/ThemeProvider';
import SunMoonToggle from '../components/SunMoonToggle';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user } = useAuth();

  // Close menu on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const navLinks = [
    { name: 'Overview', href: '/dashboard' },
    { name: 'File a Request', href: '/dashboard/file-rti' },
    { name: 'Auto-File Bot', href: '/dashboard/auto-file' },
    { name: 'Archives', href: '/dashboard/my-requests' },
    { name: 'AI Engine', href: '/dashboard/ai-analysis' },
  ];

  const insightLinks = [
    { name: 'Public Hub', href: '/dashboard/public-hub' },
    { name: 'Transparency', href: '/dashboard/transparency' },
    { name: 'Leaderboard', href: '/dashboard/leaderboard' },
    { name: 'Appeals', href: '/dashboard/appeals' },
    { name: 'Settings', href: '/dashboard/settings' },
  ];

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-[#EBE8E2] dark:bg-[#09090B] text-[#0A0A0A] dark:text-[#FAFAFA] font-sans selection:bg-[#0A0A0A] dark:selection:bg-[#FAFAFA] selection:text-[#EBE8E2] dark:selection:text-[#09090B] relative transition-colors duration-700">

        {/* Cinematic Noise Overlay for 'Human Crafted' Typography feel */}
        <div className="fixed inset-0 opacity-[0.04] mix-blend-screen pointer-events-none z-0" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.65\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")' }}></div>

        {/* Unique Floating Header (No Sidebar ever) */}
        <header className="fixed top-6 left-6 right-6 lg:left-12 lg:right-12 z-50 pointer-events-none transition-colors duration-700">
          <div className="flex items-center justify-between">
            <Link href="/" className="text-[24px] font-[var(--font-hindi)] font-bold pointer-events-auto text-[#0A0A0A] dark:text-[#FAFAFA] transition-colors duration-700">
              पारदर्शी.
            </Link>

            <div className="flex items-center gap-6 pointer-events-auto">
              <div className="scale-[0.8]">
                <SunMoonToggle />
              </div>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="text-[14px] font-medium tracking-[0.25em] uppercase hover:opacity-50 transition-all duration-700 text-[#0A0A0A] dark:text-[#FAFAFA]"
              >
                {menuOpen ? 'Close Menu' : 'Menu'}
              </button>
            </div>
          </div>
        </header>

        {/* Full Screen Cinematic Menu (Light Mode for high contrast UX) */}
        <div className={`fixed inset-0 bg-[#FAFAFA] text-[#09090B] z-40 transition-transform duration-700 ease-[0.16,1,0.3,1] ${menuOpen ? 'translate-y-0' : '-translate-y-full'} overflow-y-auto hidden-scrollbar`}>
          <div className="min-h-full flex flex-col justify-center px-6 py-24 lg:px-24">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 lg:gap-32 w-full max-w-[1400px] mx-auto">

              <div className="flex flex-col gap-16">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#09090B]/40 mb-8">Navigation</p>
                  <ul className="space-y-4 lg:space-y-6">
                    {navLinks.map((link) => (
                      <li key={link.name}>
                        <Link
                          href={link.href}
                          className={`text-[clamp(2rem,4vw,3.5rem)] font-bold tracking-[-0.05em] leading-[1.1] transition-all duration-500 ease-out hover:text-[#0D7C66] group-hover:translate-x-3 flex items-center gap-6 group ${pathname === link.href ? 'text-[#0D7C66]' : 'text-[#09090B]'}`}
                        >
                          {link.name}
                          <ArrowUpRight className="w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -translate-x-4 group-hover:translate-x-0 hidden sm:block" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#09090B]/40 mb-8">Insights & Escalation</p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                    {insightLinks.map((link) => (
                      <li key={link.name}>
                        <Link
                          href={link.href}
                          className={`text-[clamp(1.25rem,2vw,1.5rem)] font-[var(--font-serif)] italic leading-none transition-all duration-500 ease-out hover:text-[#0D7C66] group flex items-center gap-3 ${pathname === link.href ? 'text-[#0D7C66]' : 'text-[#09090B]/80'}`}
                        >
                          {link.name}
                          <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex-shrink-0" />
                        </Link>
                      </li>
                    ))}
                    <li className="col-span-1 sm:col-span-2 mt-4 pt-6 border-t border-[#09090B]/10">
                      <Link
                        href="/dashboard/emergency"
                        className="text-[clamp(1.25rem,2vw,1.5rem)] font-[var(--font-serif)] italic leading-none text-rose-500 hover:text-rose-400 transition-all duration-500 ease-out flex items-center gap-3 group"
                      >
                        Emergency Mode
                        <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex-shrink-0" />
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="hidden md:flex flex-col justify-end pb-12">
                <div className="mb-20">
                  <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#09090B]/40 mb-12">Network Status</p>
                  <div className="flex items-center gap-4 text-[14px] font-mono mb-6">
                    <span className="w-2 h-2 bg-[#0D7C66] rounded-full animate-pulse shadow-[0_0_8px_#0D7C66]" />
                    Section 6(1) Protocol Active
                  </div>
                  <div className="flex items-center gap-4 text-[14px] font-mono text-[#09090B]/60 border border-[#09090B]/10 px-4 py-2 rounded-full inline-flex">
                    <CheckCircle2 className="w-4 h-4" />
                    Ghost Mode Encrypted
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#09090B]/40 mb-6">User Context</p>
                  <div className="text-[28px] font-bold text-[#09090B] tracking-tight">{user ? user.name : 'Unknown Agent'}</div>
                  <div className="font-[var(--font-serif)] italic text-[#09090B]/40 mt-1">ID: {user ? user.id.slice(0, 12).toUpperCase() : 'NO-SESSION'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area - Safe from noise interference */}
        <main className="min-h-screen pt-32 pb-24 relative z-10 transition-colors duration-700">
          {children}
        </main>

      </div>
    </ThemeProvider>
  );
}
