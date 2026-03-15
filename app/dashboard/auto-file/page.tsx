'use client';

import { useState, useEffect } from 'react';
import { Bot, Loader2, CheckCircle2, AlertTriangle, ArrowRight, Clock, FileText } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, getDocs, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';
import { callAI } from '@/lib/ai';

type Phase = 'input' | 'structuring' | 'review' | 'filing' | 'success' | 'error';

interface StructuredRTI {
    authority: string;
    state: string;
    department: string;
    subject: string;
    rti_text: string;
    documents_requested: string[];
    location_description: string;
    time_period: string;
}

interface Filing {
    id: string;
    subject: string;
    authority: string;
    status: string;
    regNumber: string;
    date: string;
}

export default function AutoFilePage() {
    const { user, isDemo } = useAuth();
    const [phase, setPhase] = useState<Phase>('input');
    const [complaint, setComplaint] = useState('');
    const [structured, setStructured] = useState<StructuredRTI | null>(null);
    const [botStatus, setBotStatus] = useState('');
    const [regNumber, setRegNumber] = useState('');
    const [error, setError] = useState('');
    const [filings, setFilings] = useState<Filing[]>([]);
    const [loadingFilings, setLoadingFilings] = useState(true);

    // Load previous filings
    useEffect(() => {
        const fetchFilings = async () => {
            if (isDemo || !user) { setLoadingFilings(false); return; }
            try {
                const q = query(
                    collection(db, 'auto_filings'),
                    where('userId', '==', user.id),
                    orderBy('createdAt', 'desc')
                );
                const snap = await getDocs(q);
                setFilings(snap.docs.map(doc => {
                    const d = doc.data();
                    const ts = d.createdAt as Timestamp;
                    return {
                        id: doc.id.slice(0, 8).toUpperCase(),
                        subject: d.subject || '',
                        authority: d.authority || '',
                        status: d.status || 'Pending',
                        regNumber: d.registrationNumber || 'PENDING',
                        date: ts ? ts.toDate().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : '',
                    };
                }));
            } catch (err) {
                console.error('Error fetching filings:', err);
            } finally {
                setLoadingFilings(false);
            }
        };
        fetchFilings();
    }, [user, isDemo]);

    // ── Phase 1 → 2: AI Structuring ──────────────────────────
    const handleStructure = async () => {
        if (!complaint.trim()) return;
        setPhase('structuring');
        try {
            const result = await callAI('structure', complaint);
            const parsed: StructuredRTI = JSON.parse(result);
            setStructured(parsed);
            setPhase('review');
        } catch (err) {
            console.error('AI structuring failed:', err);
            setError('Failed to analyze your complaint. Please try again.');
            setPhase('error');
        }
    };

    // ── Phase 3 → 4: Bot Filing ─────────────────────────────
    const handleFile = async () => {
        if (!structured || !user) return;
        setPhase('filing');
        setBotStatus('Launching browser automation...');

        try {
            setBotStatus('Connecting to RTI portal...');
            const res = await fetch('/api/bot/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ formData: structured }),
            });

            const result = await res.json();

            if (result.success) {
                setRegNumber(result.registrationNumber || 'PENDING');
                setBotStatus('RTI successfully submitted!');

                // Save to Firestore
                const deadline = new Date();
                deadline.setDate(deadline.getDate() + 30);

                await addDoc(collection(db, 'auto_filings'), {
                    userId: user.id,
                    userName: user.name,
                    complaint,
                    authority: structured.authority,
                    department: structured.department,
                    subject: structured.subject,
                    rtiText: structured.rti_text,
                    documentsRequested: structured.documents_requested,
                    location: structured.location_description,
                    timePeriod: structured.time_period,
                    registrationNumber: result.registrationNumber || 'PENDING',
                    expectedDeadline: deadline.toISOString(),
                    status: 'Filed',
                    createdAt: serverTimestamp(),
                });

                setPhase('success');
            } else {
                setError(result.error || 'Bot submission failed. The form may need manual completion.');
                setPhase('error');
            }
        } catch (err) {
            console.error('Bot filing error:', err);
            setError('Failed to connect to the filing bot. Make sure the server is running locally.');
            setPhase('error');
        }
    };

    const reset = () => {
        setPhase('input');
        setComplaint('');
        setStructured(null);
        setBotStatus('');
        setRegNumber('');
        setError('');
    };

    // Common styles
    const pill = "text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40";
    const heading = "text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA]";

    return (
        <div className="px-6 lg:px-12 max-w-[1400px] mx-auto py-24">

            {/* Magazine Header */}
            <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-16 mb-16">
                <p className={`${pill} mb-8 flex items-center gap-3`}>
                    <Bot className="w-4 h-4" />
                    Automated Filing Engine
                </p>
                <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-bold tracking-[-0.05em] leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-8">
                    Auto-File <span className="font-[var(--font-serif)] italic font-light">Bot.</span>
                </h1>
                <p className="max-w-xl text-[18px] font-[var(--font-serif)] italic leading-relaxed text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
                    Describe your complaint in plain language. The AI will structure it into a legal RTI, and the bot will file it on the government portal automatically.
                </p>
            </div>

            <div className="flex flex-col lg:flex-row gap-16 lg:gap-24">

                {/* ── LEFT: MAIN FLOW ───────────────────────────── */}
                <div className="lg:w-3/5">

                    {/* PHASE: INPUT */}
                    {phase === 'input' && (
                        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <p className={`${pill} mb-8`}>Step 01 / Describe Your Complaint</p>
                            <h2 className={`${heading} mb-12`}>
                                What&apos;s the issue?
                            </h2>

                            <textarea
                                value={complaint}
                                onChange={e => setComplaint(e.target.value)}
                                placeholder="E.g., The road near Mansagar Colony in Jaipur was constructed last month but is already breaking apart. I want to know the budget, contractor details, and quality inspection report for this road."
                                className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-8 min-h-[180px] text-[18px] lg:text-[22px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A]/40 dark:focus:border-[#FAFAFA]/40 transition-all duration-500 ease-out resize-none placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20 leading-relaxed mb-12"
                                autoFocus
                            />

                            <button
                                onClick={handleStructure}
                                disabled={!complaint.trim()}
                                className="flex items-center gap-3 px-10 py-5 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] active:scale-100 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                                <Bot className="w-4 h-4" /> Analyze &amp; Structure <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {/* PHASE: STRUCTURING (loading) */}
                    {phase === 'structuring' && (
                        <div className="animate-in fade-in duration-500 min-h-[40vh] flex flex-col items-center justify-center text-center gap-8">
                            <div className="relative">
                                <div className="w-16 h-16 rounded-full border-2 border-[#0D7C66]/20 flex items-center justify-center">
                                    <Loader2 className="w-8 h-8 text-[#0D7C66] animate-spin" />
                                </div>
                                <div className="absolute inset-0 rounded-full border-2 border-[#0D7C66]/40 animate-ping" />
                            </div>
                            <div>
                                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0D7C66] mb-4">Intelligence Engine Active</p>
                                <h2 className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">
                                    Analyzing your complaint...
                                </h2>
                                <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 max-w-md">
                                    DeepSeek AI is detecting the correct authority, structuring legal questions, and preparing the RTI format.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* PHASE: REVIEW */}
                    {phase === 'review' && structured && (
                        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                            <p className={`${pill} mb-8`}>Step 02 / Review Structured RTI</p>
                            <h2 className={`${heading} mb-12`}>
                                AI-structured application.
                            </h2>

                            <div className="space-y-0 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 mb-12">
                                {[
                                    { label: 'Authority', value: structured.authority },
                                    { label: 'State', value: structured.state },
                                    { label: 'Department', value: structured.department },
                                    { label: 'Subject', value: structured.subject },
                                    { label: 'Location', value: structured.location_description },
                                    { label: 'Time Period', value: structured.time_period },
                                    { label: 'Documents', value: structured.documents_requested.join(' · ') },
                                ].map((item, i) => (
                                    <div key={i} className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-5">
                                        <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-1">{item.label}</p>
                                        <p className="text-[15px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] leading-relaxed">{item.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* RTI Text Preview */}
                            <div className="mb-12">
                                <p className={`${pill} mb-4`}>Generated RTI Text</p>
                                <div className="font-mono text-[13px] text-[#0A0A0A] dark:text-[#FAFAFA] leading-[2] whitespace-pre-wrap bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] rounded-2xl p-6 lg:p-8 border border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5 max-h-[400px] overflow-y-auto">
                                    {structured.rti_text}
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center gap-4">
                                <button
                                    onClick={reset}
                                    className="text-[12px] font-bold uppercase tracking-widest border-b border-[#0A0A0A]/40 dark:border-[#FAFAFA]/40 pb-1 hover:opacity-40 transition-opacity text-[#0A0A0A] dark:text-[#FAFAFA]"
                                >
                                    Edit Complaint
                                </button>
                                <button
                                    onClick={handleFile}
                                    className="flex items-center gap-3 px-10 py-5 bg-[#0D7C66] text-white text-[12px] font-bold uppercase tracking-widest rounded-full hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] dark:hover:text-[#09090B] transition-all duration-300 shadow-[0_0_60px_rgba(13,124,102,0.4)] hover:shadow-none"
                                >
                                    <Bot className="w-4 h-4" /> Launch Filing Bot <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* PHASE: FILING (bot running) */}
                    {phase === 'filing' && (
                        <div className="animate-in fade-in duration-500 min-h-[40vh] flex flex-col items-center justify-center text-center gap-8">
                            <div className="relative">
                                <Bot className="w-16 h-16 text-[#0D7C66] animate-pulse" />
                            </div>
                            <div>
                                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0D7C66] mb-4">Bot Active</p>
                                <h2 className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">
                                    Filing your RTI...
                                </h2>
                                <p className="text-[14px] font-mono text-[#0D7C66] mb-4">
                                    {botStatus}
                                </p>
                                <p className="text-[13px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 max-w-md">
                                    A Chromium browser window will open. The bot fills all fields automatically.
                                    You may need to <strong>solve the CAPTCHA manually</strong> and complete the Rs. 10/- payment.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* PHASE: SUCCESS */}
                    {phase === 'success' && (
                        <div className="animate-in fade-in zoom-in-95 duration-700 min-h-[40vh] flex flex-col items-center justify-center text-center gap-10">
                            <CheckCircle2 className="w-20 h-20 text-[#0D7C66]" />
                            <div>
                                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0D7C66] mb-6">RTI Filed Successfully</p>
                                <h2 className="text-[clamp(2.5rem,5vw,4rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-6">
                                    Your RTI is on record.
                                </h2>
                                <div className="text-[clamp(2rem,4vw,3rem)] font-mono font-bold tracking-tight text-[#0D7C66] mb-4">
                                    {regNumber}
                                </div>
                                <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 max-w-md mx-auto mb-4">
                                    Registration number captured. The authority must respond within 30 days under Section 7(1).
                                </p>
                                <div className="flex items-center justify-center gap-2 text-[13px] text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">
                                    <Clock className="w-4 h-4" />
                                    Deadline: {new Date(Date.now() + 30 * 86400000).toLocaleDateString('en-IN', { month: 'long', day: 'numeric', year: 'numeric' })}
                                </div>
                            </div>
                            <button onClick={reset} className="flex items-center gap-3 px-10 py-5 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] transition-all duration-300">
                                File Another RTI <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                    {/* PHASE: ERROR */}
                    {phase === 'error' && (
                        <div className="animate-in fade-in duration-500 min-h-[40vh] flex flex-col items-center justify-center text-center gap-8">
                            <AlertTriangle className="w-16 h-16 text-rose-600" />
                            <div>
                                <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-rose-600 mb-6">Operation Failed</p>
                                <h2 className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">
                                    Something went wrong.
                                </h2>
                                <p className="text-[14px] font-mono text-rose-600/80 max-w-md mx-auto">{error}</p>
                            </div>
                            <button onClick={reset} className="flex items-center gap-3 px-10 py-5 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] transition-all duration-300">
                                Try Again <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}

                </div>

                {/* ── RIGHT: FILING HISTORY ──────────────────────── */}
                <div className="lg:w-2/5">
                    <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 flex items-center justify-between border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
                        <span className="flex items-center gap-2"><FileText className="w-3.5 h-3.5" /> Filing History</span>
                    </div>

                    {loadingFilings ? (
                        <div className="space-y-6">
                            {[1, 2].map(i => (
                                <div key={i} className="animate-pulse py-6 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
                                    <div className="h-4 w-2/3 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10 mb-3"></div>
                                    <div className="h-3 w-1/3 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10"></div>
                                </div>
                            ))}
                        </div>
                    ) : filings.length === 0 ? (
                        <p className="text-[18px] font-[var(--font-serif)] italic text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20 py-12">
                            No automated filings yet.
                        </p>
                    ) : (
                        <div>
                            {filings.map(f => (
                                <div key={f.id} className="group py-6 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 last:border-0 hover:bg-[#0A0A0A]/[0.02] dark:hover:bg-[#FAFAFA]/5 -mx-4 px-4 transition-all duration-300">
                                    <div className="flex items-center gap-4 mb-2">
                                        <span className="text-[11px] font-mono tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{f.id}</span>
                                        <span className={`text-[11px] font-mono tracking-widest px-3 py-1 border rounded-full ${f.status === 'Filed' ? 'border-[#0D7C66] text-[#0D7C66]' :
                                                f.status === 'Replied' ? 'border-blue-500 text-blue-500' :
                                                    'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A] dark:text-[#FAFAFA]'
                                            }`}>{f.status.toUpperCase()}</span>
                                    </div>
                                    <h4 className="text-[16px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] group-hover:text-[#0D7C66] transition-all duration-300 mb-1 leading-snug">
                                        {f.subject.slice(0, 80)}{f.subject.length > 80 ? '...' : ''}
                                    </h4>
                                    <div className="flex items-center gap-4 text-[12px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">
                                        <span>{f.authority}</span>
                                        <span>·</span>
                                        <span>{f.date}</span>
                                    </div>
                                    {f.regNumber !== 'PENDING' && (
                                        <p className="text-[12px] font-mono text-[#0D7C66] mt-2">Reg: {f.regNumber}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* How it works */}
                    <div className="mt-16 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pt-8">
                        <p className={`${pill} mb-8`}>How It Works</p>
                        <div className="space-y-6">
                            {[
                                { n: '01', title: 'Describe', desc: 'Tell us your complaint in plain language.' },
                                { n: '02', title: 'AI Structures', desc: 'DeepSeek converts it into a legal RTI with numbered questions.' },
                                { n: '03', title: 'Bot Files', desc: 'Playwright opens the RTI portal and fills every field.' },
                                { n: '04', title: 'You Solve CAPTCHA', desc: 'Solve the CAPTCHA in the browser. Complete Rs. 10 payment.' },
                                { n: '05', title: 'Tracking', desc: 'Registration number saved. 30-day deadline auto-tracked.' },
                            ].map(s => (
                                <div key={s.n} className="flex gap-6">
                                    <span className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 w-6 flex-shrink-0">{s.n}</span>
                                    <div>
                                        <h5 className="text-[14px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] mb-1">{s.title}</h5>
                                        <p className="text-[13px] font-[var(--font-serif)] italic text-[#0A0A0A]/50 dark:text-[#FAFAFA]/50">{s.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
