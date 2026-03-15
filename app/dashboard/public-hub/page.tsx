'use client';

import { useState, useEffect } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';

interface PublicRTI {
    id: string;
    title: string;
    dept: string;
    date: string;
    status: string;
    userName: string;
}

const DEMO_DATA: PublicRTI[] = [
    { id: 'PUB-4821', title: 'National Highway 48 expansion budget allocation', dept: 'Ministry of Highways', date: 'March 08, 2026', status: 'Active', userName: 'Anonymous' },
    { id: 'PUB-4790', title: 'Delhi Police recruitment drive expenditure 2025', dept: 'Delhi Police', date: 'March 05, 2026', status: 'Active', userName: 'Anonymous' },
    { id: 'PUB-4756', title: 'Municipal Ward 17 sewage project contractor details', dept: 'BMC', date: 'March 01, 2026', status: 'Yield', userName: 'Anonymous' },
    { id: 'PUB-4701', title: 'School mid-day meal scheme fund utilization', dept: 'Education Ministry', date: 'Feb 25, 2026', status: 'Active', userName: 'Anonymous' },
];

export default function PublicHub() {
    const [searchQuery, setSearchQuery] = useState('');
    const [rtis, setRtis] = useState<PublicRTI[]>([]);
    const [loading, setLoading] = useState(true);
    const { isDemo } = useAuth();

    useEffect(() => {
        const fetchPublic = async () => {
            if (isDemo) {
                setRtis(DEMO_DATA);
                setLoading(false);
                return;
            }
            try {
                // Read ALL RTIs (public feed shows all community filings)
                const q = query(
                    collection(db, 'rti_requests'),
                    orderBy('createdAt', 'desc')
                );
                const snapshot = await getDocs(q);
                const data: PublicRTI[] = snapshot.docs.map(doc => {
                    const d = doc.data();
                    const ts = d.createdAt as Timestamp;
                    return {
                        id: doc.id.slice(0, 8).toUpperCase(),
                        title: (d.query || '').slice(0, 100) + ((d.query || '').length > 100 ? '...' : ''),
                        dept: d.department || 'Unknown',
                        date: ts ? ts.toDate().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Recent',
                        status: d.status || 'Active',
                        userName: d.userName || 'Anonymous',
                    };
                });
                setRtis(data);
            } catch (error) {
                console.error('Error fetching public RTIs:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchPublic();
    }, [isDemo]);

    const deptSet = new Set(rtis.map(r => r.dept));
    const stateCount = rtis.length > 0 ? Math.min(28, Math.ceil(rtis.length / 2)) : 0;

    const filtered = rtis.filter(r =>
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.dept.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="px-6 lg:px-12 max-w-[1400px] mx-auto py-24">

            {/* Magazine Header */}
            <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-16 mb-16">
                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8">
                    Open Intelligence
                </p>
                <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-[var(--font-serif)] italic leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-12">
                    Public Hub.
                </h1>

                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
                    <div className="relative w-full lg:w-96 group">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search global filings..."
                            className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-3 text-[14px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/30 dark:placeholder:text-[#FAFAFA]/30"
                        />
                        <Search className="w-4 h-4 text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 absolute right-0 top-3" />
                    </div>
                </div>
            </div>

            {/* Live Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-24">
                {[
                    { label: 'Public RTIs', value: rtis.length.toLocaleString() },
                    { label: 'Filed By Users', value: new Set(rtis.map(r => r.userName)).size.toString() },
                    { label: 'Depts Covered', value: deptSet.size.toString() },
                    { label: 'States Active', value: stateCount.toString() },
                ].map(s => (
                    <div key={s.label}>
                        <div className="text-[clamp(2.5rem,4vw,3.5rem)] font-bold tracking-tighter leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-2">{loading ? '—' : s.value}</div>
                        <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{s.label}</div>
                    </div>
                ))}
            </div>

            {/* Feed */}
            <div>
                <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
                    Global Feed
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
                ) : filtered.length === 0 ? (
                    <div className="py-32 text-center">
                        <p className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20">
                            No public filings yet.
                        </p>
                    </div>
                ) : (
                    <div>
                        {filtered.map((rti) => (
                            <div key={rti.id} className="py-12 group cursor-pointer hover:bg-[#0A0A0A]/[0.02] dark:hover:bg-[#FAFAFA]/5 -mx-6 px-6 transition-all duration-500 ease-out flex flex-col lg:flex-row lg:items-baseline justify-between gap-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 last:border-0">

                                <div className="lg:w-2/3">
                                    <div className="flex flex-wrap items-center gap-4 md:gap-8 mb-4">
                                        <span className="text-[11px] font-mono tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{rti.id}</span>
                                        <span className={`text-[11px] font-[var(--font-serif)] italic px-4 py-1.5 border rounded-full ${rti.status === 'Yield' ? 'border-[#0D7C66] text-[#0D7C66]' :
                                                rti.status === 'SLA Risk' ? 'border-rose-500 text-rose-500' :
                                                    'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A] dark:text-[#FAFAFA]'
                                            }`}>{rti.status}</span>
                                    </div>
                                    <h3 className="text-[20px] lg:text-[28px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] group-hover:text-[#0D7C66] transition-all duration-500 ease-out leading-[1.2]">
                                        {rti.title}
                                    </h3>
                                </div>

                                <div className="lg:w-1/3 flex flex-col lg:items-end justify-start gap-1 text-left lg:text-right">
                                    <div className="text-[14px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA]">{rti.dept}</div>
                                    <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mt-2">{rti.date}</div>
                                    <div className="flex items-center gap-4 mt-4">
                                        <span className="text-[11px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">by {rti.userName}</span>
                                        <ArrowUpRight className="w-5 h-5 text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20 group-hover:text-[#0A0A0A] dark:group-hover:text-[#FAFAFA] transition-all duration-500 ease-out" />
                                    </div>
                                </div>

                            </div>
                        ))}
                    </div>
                )}
            </div>

        </div>
    );
}
