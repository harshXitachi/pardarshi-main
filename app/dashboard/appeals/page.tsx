'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, getDocs, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';
import { callAI } from '@/lib/ai';

interface Appeal {
    id: string;
    docId: string;
    originalRtiId: string;
    subject: string;
    dept: string;
    type: string;
    status: string;
    createdAt: string;
    rawDate: number;
}

const DEMO_DATA: Appeal[] = [
    { id: 'APL-201', docId: 'demo-1', originalRtiId: 'RTI-892', subject: 'Police recruitment transparency report', dept: 'Police Department', type: 'First Appeal', status: 'Pending Focus', createdAt: 'Mar 14, 2026', rawDate: Date.now() },
    { id: 'APL-198', docId: 'demo-2', originalRtiId: 'RTI-856', subject: 'Road repair fund allocation Ward 42', dept: 'Municipal Corporation', type: 'First Appeal', status: 'Yield Executed', createdAt: 'Mar 10, 2026', rawDate: Date.now() - 400000000 },
    { id: 'APL-185', docId: 'demo-3', originalRtiId: 'RTI-801', subject: 'Water supply contract details', dept: 'Jal Board', type: 'Second Appeal (CIC)', status: 'Appeal Dead', createdAt: 'Mar 01, 2026', rawDate: Date.now() - 1000000000 },
];

export default function AppealsPage() {
    const { user, isDemo } = useAuth();
    const router = useRouter();
    const [appeals, setAppeals] = useState<Appeal[]>([]);
    const [loading, setLoading] = useState(true);
    const [filing, setFiling] = useState(false);

    useEffect(() => {
        const fetchAppeals = async () => {
            if (isDemo) {
                setAppeals(DEMO_DATA);
                setLoading(false);
                return;
            }
            if (!user) { setLoading(false); return; }
            try {
                const q = query(
                    collection(db, 'appeals'),
                    where('userId', '==', user.id)
                );
                const snapshot = await getDocs(q);
                const data: Appeal[] = snapshot.docs.map(doc => {
                    const d = doc.data();
                    const ts = d.createdAt as Timestamp;
                    return {
                        id: doc.id.slice(0, 8).toUpperCase(),
                        docId: doc.id,
                        originalRtiId: d.originalRtiId || 'N/A',
                        subject: d.subject || '',
                        dept: d.department || 'Unknown',
                        type: d.type || 'First Appeal',
                        status: d.status || 'Pending Focus',
                        createdAt: ts ? ts.toDate().toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent',
                        rawDate: ts ? ts.toMillis() : Date.now(),
                    };
                });
                data.sort((a, b) => b.rawDate - a.rawDate);
                setAppeals(data);
            } catch (error) {
                console.error('Error fetching appeals:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAppeals();
    }, [user, isDemo]);

    const handleNewAppeal = async () => {
        if (isDemo) {
            alert('Sign in with Google to file real appeals.');
            return;
        }
        if (!user) return;

        const originalQuery = window.prompt('Paste your original RTI question/query:');
        if (!originalQuery) return;
        const response = window.prompt('Paste the unsatisfactory government response:');
        if (!response) return;
        const dept = window.prompt('Enter the department name:');
        if (!dept) return;

        setFiling(true);
        try {
            const aiPrompt = `Department: ${dept}\n\nOriginal RTI Request:\n${originalQuery}\n\nGovernment Response Received:\n${response}`;
            const appealDraft = await callAI('appeal', aiPrompt);

            await addDoc(collection(db, 'appeals'), {
                userId: user.id,
                userName: user.name,
                subject: originalQuery.slice(0, 80) + (originalQuery.length > 80 ? '...' : ''),
                department: dept,
                originalRtiId: 'MANUAL',
                type: 'First Appeal',
                status: 'Pending Focus',
                appealDraft,
                createdAt: serverTimestamp(),
            });
            window.location.reload();
        } catch (error) {
            console.error('Error creating appeal:', error);
            alert('Failed to generate appeal. Please try again.');
        } finally {
            setFiling(false);
        }
    };

    const pending = appeals.filter(a => a.status === 'Pending Focus').length;
    const yielded = appeals.filter(a => a.status === 'Yield Executed').length;
    const dead = appeals.filter(a => a.status === 'Appeal Dead').length;

    return (
        <div className="px-6 lg:px-12 max-w-[1400px] mx-auto py-24">

            {/* Magazine Header */}
            <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-16 mb-16 flex flex-col md:flex-row md:items-end justify-between gap-12">
                <div>
                    <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8">
                        Legal Escalation
                    </p>
                    <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-[var(--font-serif)] italic leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-8">
                        The Appeals.
                    </h1>
                </div>

                <button onClick={handleNewAppeal} className="text-[12px] font-bold uppercase tracking-widest border-b border-[#0A0A0A] dark:border-[#FAFAFA] pb-1 hover:opacity-50 transition-opacity text-[#0A0A0A] dark:text-[#FAFAFA]">
                    Trigger New Appeal +
                </button>
            </div>

            {/* Live Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-24">
                {[
                    { label: 'Total Escalations', value: appeals.length },
                    { label: 'Pending Judgment', value: pending },
                    { label: 'Yield Executed', value: yielded },
                    { label: 'Appeal Dead', value: dead },
                ].map(s => (
                    <div key={s.label}>
                        <div className="text-[clamp(2.5rem,4vw,3.5rem)] font-bold tracking-tighter leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-2">{loading ? '—' : s.value}</div>
                        <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Ledger */}
            <div>
                <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
                    Escalation Ledger
                </div>

                {loading ? (
                    <div className="space-y-8">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="animate-pulse py-12 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
                                <div className="h-3 w-24 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10 mb-4"></div>
                                <div className="h-7 w-2/3 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10"></div>
                            </div>
                        ))}
                    </div>
                ) : appeals.length === 0 ? (
                    <div className="py-32 text-center">
                        <p className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20">
                            No escalations on record.
                        </p>
                        <p className="text-[14px] text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mt-4 font-[var(--font-serif)] italic">
                            Trigger an appeal when an RTI response is unsatisfactory.
                        </p>
                    </div>
                ) : (
                    <div>
                        {appeals.map((appeal) => (
                            <div key={appeal.id} onClick={() => router.push(`/dashboard/appeals/${appeal.docId}`)} className="py-12 group cursor-pointer hover:bg-[#0A0A0A]/[0.02] dark:hover:bg-[#FAFAFA]/5 -mx-6 px-6 transition-all duration-500 ease-out flex flex-col lg:flex-row lg:items-baseline justify-between gap-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 last:border-0">

                                <div className="lg:w-2/3">
                                    <div className="flex flex-wrap items-center gap-4 md:gap-8 mb-4">
                                        <span className="text-[11px] font-mono tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{appeal.id}</span>
                                        <span className="text-[11px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">from {appeal.originalRtiId}</span>
                                        <span className={`text-[11px] font-mono tracking-widest px-4 py-1.5 border rounded-full ${appeal.status === 'Yield Executed' ? 'border-[#0D7C66] text-[#0D7C66]' :
                                            appeal.status === 'Appeal Dead' ? 'border-rose-500 text-rose-500' :
                                                'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A] dark:text-[#FAFAFA]'
                                            }`}>
                                            {appeal.status.toUpperCase()}
                                        </span>
                                    </div>
                                    <h3 className="text-[20px] lg:text-[28px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] group-hover:text-[#0D7C66] transition-all duration-500 ease-out leading-[1.2]">
                                        {appeal.subject}
                                    </h3>
                                </div>

                                <div className="lg:w-1/3 flex flex-col lg:items-end justify-start gap-2 text-left lg:text-right mt-4 lg:mt-0">
                                    <div className="text-[14px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA]">{appeal.dept}</div>
                                    <div className="text-[14px] text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 font-[var(--font-serif)] italic">{appeal.type}</div>
                                    <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mt-2">{appeal.createdAt}</div>
                                </div>

                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
}
