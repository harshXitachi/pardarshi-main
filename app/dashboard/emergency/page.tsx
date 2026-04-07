'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';

export default function EmergencyMode() {
    const [statement, setStatement] = useState('');
    const [mounted, setMounted] = useState(false);
    const [activating, setActivating] = useState(false);
    const [activated, setActivated] = useState(false);
    const { user, isDemo } = useAuth();

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    const handleActivate = async () => {
        if (isDemo) {
            alert('Sign in with Google to activate the real Emergency Protocol.');
            return;
        }
        if (!user) return;

        const confirmed = window.confirm('IRREVERSIBLE ACTION: Are you absolutely sure you want to declassify all records?');
        if (!confirmed) return;

        setActivating(true);
        try {
            // 1. Log the emergency activation
            await addDoc(collection(db, 'emergency_activations'), {
                userId: user.id,
                userName: user.name,
                statement: statement || 'No statement provided.',
                createdAt: serverTimestamp(),
            });

            // 2. Bulk-update all user's RTIs to isPublic: true
            const q = query(collection(db, 'rti_requests'), where('userId', '==', user.id));
            const snapshot = await getDocs(q);
            const batch = writeBatch(db);
            snapshot.docs.forEach(d => {
                batch.update(doc(db, 'rti_requests', d.id), { isPublic: true, status: 'Declassified' });
            });
            await batch.commit();

            setActivated(true);
        } catch (error) {
            console.error('Error activating emergency protocol:', error);
            alert('Failed to activate protocol. Please try again.');
        } finally {
            setActivating(false);
        }
    };

    if (activated) {
        return (
            <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 lg:px-12 max-w-[800px] mx-auto text-center gap-12 animate-in fade-in zoom-in-95 duration-700">
                <div className="w-20 h-20 rounded-full bg-rose-600 flex items-center justify-center animate-pulse">
                    <span className="text-white text-3xl font-bold">!</span>
                </div>
                <div>
                    <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-rose-600 mb-6">Protocol Activated</p>
                    <h1 className="text-[clamp(3rem,6vw,5rem)] font-bold tracking-tight leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-6">
                        All records are now public.
                    </h1>
                    <p className="text-[18px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 max-w-md mx-auto">
                        Your emergency activation has been permanently logged. All your RTI records have been declassified and are now visible on the Public Hub.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[80vh] flex flex-col justify-center px-6 lg:px-12 max-w-[1200px] mx-auto py-24 selection:bg-rose-600 selection:text-[#09090B]">

            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-rose-600 mb-12 flex items-center gap-4">
                    <span className="w-2 h-2 bg-rose-600 rounded-full animate-pulse shadow-[0_0_12px_#E11D48]" />
                    Emergency Transparency Protocol
                </p>

                <h1 className="text-[clamp(3rem,8vw,7rem)] font-bold tracking-tighter leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-12 max-w-4xl">
                    Protect yourself through <span className="font-[var(--font-serif)] italic font-light text-rose-600">Public Visibility.</span>
                </h1>

                <p className="text-[18px] lg:text-[24px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 max-w-2xl leading-relaxed mb-24">
                    If you believe your safety has been compromised, or you are facing intimidation, activate this protocol to instantly and permanently make all your closed RTI records fully public to the media and network.
                </p>

                <div className="flex flex-col lg:flex-row gap-16 lg:gap-24 mb-24">
                    {/* Legal Declaration */}
                    <div className="lg:w-1/2">
                        <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
                            The Mechanism
                        </div>
                        <ul className="space-y-8">
                            {[
                                { title: 'Total Declassification', desc: 'All documents, responses, and filings become publicly visible immediately.' },
                                { title: 'Identity Scrubbing', desc: 'Personal identifiers are algorithmically scrubbed unless you explicitly choose to reveal them.' },
                                { title: 'Immutable Audit Trail', desc: 'A permanent, timestamped transparency record is etched into the public ledger.' },
                            ].map((item, i) => (
                                <li key={i}>
                                    <h4 className="text-[18px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] mb-2">0{i + 1}. {item.title}</h4>
                                    <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">{item.desc}</p>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Statement Input */}
                    <div className="lg:w-1/2">
                        <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
                            Public Statement (Optional)
                        </div>
                        <textarea
                            value={statement}
                            onChange={(e) => setStatement(e.target.value)}
                            placeholder="State your reason for activation. E.g., receiving threats from local officials regarding RTI filings..."
                            className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-8 min-h-[150px] text-[20px] lg:text-[28px] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-rose-600 transition-all duration-500 ease-out resize-none placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20 leading-relaxed"
                        />
                    </div>
                </div>

                <div className="pt-12 border-t border-rose-600/20 flex flex-col md:flex-row items-baseline justify-between gap-8">
                    <p className="text-[13px] font-bold text-rose-600 uppercase tracking-widest max-w-sm">
                        Warning: This action is irreversible.
                    </p>

                    <button
                        onClick={handleActivate}
                        disabled={activating}
                        className="inline-flex items-center justify-center px-12 py-6 bg-rose-600 text-white text-[14px] font-bold uppercase tracking-widest hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] hover:text-rose-600 dark:hover:text-[#0A0A0A] transition-all duration-500 ease-out rounded-full shadow-[0_0_100px_rgba(225,29,72,0.4)] disabled:opacity-50"
                    >
                        {activating ? 'Activating...' : 'Activate Protocol'}
                    </button>
                </div>
            </div>
        </div>
    );
}
