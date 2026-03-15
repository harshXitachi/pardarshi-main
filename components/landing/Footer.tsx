'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

export default function Footer() {
  const router = useRouter();
  const { isLoggedIn } = useAuth();
  return (
    <footer className="bg-[#EBE8E2] text-[#0A0A0A] pt-32 pb-12 border-t border-[#0A0A0A]/10">
      <div className="container mx-auto px-6 md:px-12 lg:px-20 xl:px-28">

        <div className="flex flex-col md:flex-row justify-between items-start gap-16 mb-32">

          <div className="max-w-sm">
            <Link href="/" className="text-xl font-bold tracking-tight text-[#0A0A0A] flex items-center gap-1.5 mb-6">
              <span className="font-[var(--font-hindi)] text-[24px]">पारदर्शी</span><span className="opacity-50">.</span>
            </Link>
            <p className="text-[13px] text-[#0A0A0A]/60 leading-relaxed font-medium">
              A high-friction environment for bureaucracy.<br />A zero-friction environment for citizens.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-12 sm:gap-24">
            <div className="flex flex-col gap-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#0A0A0A]/40 mb-2">Platform</span>
              <button
                onClick={() => {
                  if (isLoggedIn) router.push('/dashboard/file-rti');
                  else router.push('/login');
                }}
                className="text-[14px] hover:opacity-50 transition-opacity font-medium text-left"
              >
                Initialize Ghost Mode
              </button>
              <Link href="#architecture" className="text-[14px] hover:opacity-50 transition-opacity font-medium">Architecture</Link>
              <Link href="#scale" className="text-[14px] hover:opacity-50 transition-opacity font-medium">Live Scale</Link>
            </div>

            <div className="flex flex-col gap-4">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#0A0A0A]/40 mb-2">Legal Base</span>
              <a href="#" className="group flex items-center gap-1 text-[14px] hover:opacity-50 transition-opacity font-medium">
                Section 6(1) Protocol <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <a href="#" className="group flex items-center gap-1 text-[14px] hover:opacity-50 transition-opacity font-medium">
                Proxy Framework <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <a href="#" className="group flex items-center gap-1 text-[14px] hover:opacity-50 transition-opacity font-medium">
                Transparency Report <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between pt-8 border-t border-[#0A0A0A]/10 gap-6">
          <p className="text-[12px] text-[#0A0A0A]/40 font-medium tracking-wide">
            © {new Date().getFullYear()} Pardarshi. Built for India.
          </p>

          <div className="flex gap-6">
            <a href="#" className="text-[12px] text-[#0A0A0A]/40 hover:text-[#0A0A0A] font-medium transition-colors">Privacy</a>
            <a href="#" className="text-[12px] text-[#0A0A0A]/40 hover:text-[#0A0A0A] font-medium transition-colors">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
