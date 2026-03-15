'use client';

import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function LoginPage() {
    const { login, loginAsDemo, isLoading } = useAuth();
    const [email, setEmail] = useState('');

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) return;
        await login('email');
        window.location.href = '/dashboard'; // Hard navigate to re-initialize tree
    };

    const handleGoogleAuth = async () => {
        try {
            await login('google');
            window.location.href = '/dashboard';
        } catch (error) {
            console.error("User cancelled or Google Auth failed", error);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#EBE8E2] dark:bg-[#09090B] text-[#0A0A0A] dark:text-[#FAFAFA] transition-colors duration-700 relative overflow-hidden">

            {/* Cinematic Noise Overlay */}
            <div className="fixed inset-0 opacity-[0.04] mix-blend-screen pointer-events-none z-0" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.65\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")' }}></div>

            <div className="absolute top-8 left-8 z-10">
                <Link href="/" className="text-xl font-bold tracking-tight flex items-center gap-1.5 hover:opacity-50 transition-opacity">
                    <ArrowLeft className="w-5 h-5" />
                    <span className="font-[var(--font-hindi)] text-[24px]">पारदर्शी</span><span className="opacity-50">.</span>
                </Link>
            </div>

            <div className="w-full max-w-[500px] z-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
                <div className="text-center mb-16">
                    <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6">Secure Access</p>
                    <h1 className="text-[clamp(3rem,6vw,4.5rem)] font-[var(--font-serif)] italic leading-none mb-6">
                        Identify yourself.
                    </h1>
                    <p className="text-[15px] font-[var(--font-mono)] text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
                        Or remain anonymous. The choice is yours.
                    </p>
                </div>

                <div className="space-y-8">
                    <button
                        onClick={handleGoogleAuth}
                        disabled={isLoading}
                        className="w-full flex items-center justify-center gap-4 bg-white dark:bg-[#FAFAFA]/5 border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-5 rounded-full hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:bg-[#FAFAFA]/10 transition-all duration-500 ease-out group disabled:opacity-50"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                        </svg>
                        <span className="font-semibold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA]">{isLoading ? 'Authenticating...' : 'Continue with Google'}</span>
                    </button>

                    <div className="flex items-center gap-4 text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20 py-4">
                        <div className="flex-1 h-px bg-current"></div>
                        <span className="text-[11px] font-medium tracking-[0.25em] uppercase">or use transmission key</span>
                        <div className="flex-1 h-px bg-current"></div>
                    </div>

                    <form onSubmit={handleEmailAuth} className="space-y-6">
                        <div className="relative group">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter email address..."
                                className="w-full bg-transparent border-b-2 border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 py-4 text-[20px] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/30 dark:placeholder:text-[#FAFAFA]/30"
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading || !email}
                            className="w-full flex items-center justify-between px-8 py-5 bg-[#09090B] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] rounded-full hover:scale-[1.02] transition-all duration-500 ease-out disabled:opacity-50"
                        >
                            <span className="text-[13px] font-bold uppercase tracking-widest">{isLoading ? 'Initializing...' : 'Initialize Session'}</span>
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </form>

                    <div className="flex items-center gap-4 text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20 py-4">
                        <div className="flex-1 h-px bg-current"></div>
                        <span className="text-[11px] font-medium tracking-[0.25em] uppercase">or explore first</span>
                        <div className="flex-1 h-px bg-current"></div>
                    </div>

                    <button
                        onClick={() => { loginAsDemo(); window.location.href = '/dashboard'; }}
                        className="w-full flex items-center justify-center gap-3 py-5 border border-dashed border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 rounded-full text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 hover:border-[#0D7C66] hover:text-[#0D7C66] transition-all duration-500 ease-out group"
                    >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 opacity-40 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        <span className="text-[13px] font-semibold tracking-tight">Explore as Guest</span>
                        <span className="text-[10px] font-medium tracking-widest uppercase opacity-40">(Demo Data)</span>
                    </button>

                </div>
            </div>
        </div>
    );
}
