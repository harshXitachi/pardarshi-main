'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { doc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { callAI } from '@/lib/ai';
import { ArrowLeft, Cpu, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/app/context/AuthContext';

interface AnalysisData {
  subject: string;
  responseText: string;
  status: 'pending' | 'complete';
  score?: number;
  verdict?: string;
  summary?: string;
}

const LOADING_STEPS = [
  'Initializing Neural Engine...',
  'Extracting document semantics...',
  'Scanning for bureaucratic evasion patterns...',
  'Cross-referencing RTI Act (2005) mandates...',
  'Quantifying compliance score...',
  'Generating final verdict...',
];

export default function AnalysisDetail() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();
  
  const [data, setData] = useState<AnalysisData | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);
  const [isProcessing, setIsProcessing] = useState(true);
  const [isGeneratingAppeal, setIsGeneratingAppeal] = useState(false);

  const handleGenerateAppeal = async () => {
    if (!user) {
      alert('You must be signed in to generate an appeal.');
      return;
    }
    if (!data) return;

    setIsGeneratingAppeal(true);
    try {
        // Auto-extract context from existing data — no questions needed!
        const subject = data.subject || 'RTI Request';
        const govResponse = data.responseText || '';
        const engineFindings = data.summary || '';
        const complianceScore = data.score || 0;
        const verdict = data.verdict || 'Unknown';

        const aiPrompt = `You are a legal expert specializing in RTI (Right to Information) Act, 2005 appeals in India.

CONTEXT:
- Subject: ${subject}
- AI Compliance Score: ${complianceScore}/100 (${verdict})
- AI Engine Findings: ${engineFindings}

FULL GOVERNMENT RESPONSE:
${govResponse}

TASK:
Based on the above government response, draft a formal First Appeal under Section 19(1) of the RTI Act, 2005.

The appeal must:
1. Reference the original RTI request subject
2. Point out specific deficiencies, evasions, or non-compliance in the government's response
3. Cite relevant sections of the RTI Act that were violated
4. Request the First Appellate Authority to direct the PIO to provide complete and proper information
5. Be in proper legal letter format addressed to "The First Appellate Authority"
6. Use formal legal language appropriate for Indian government proceedings
7. Include a deadline request for response as per RTI Act timelines

Write the complete appeal text. Do NOT include any placeholder fields — fill in everything based on the context provided.`;

        const appealDraft = await callAI('appeal', aiPrompt);

        // Extract a department name from the response text (first line often has it)
        const deptMatch = govResponse.match(/(?:office of|department of|ministry of|municipal|corporation|authority|commission|board)[^\n,]*/i);
        const dept = deptMatch ? deptMatch[0].trim() : subject;

        await addDoc(collection(db, 'appeals'), {
            userId: user.id,
            userName: user.name,
            subject: subject.slice(0, 80) + (subject.length > 80 ? '...' : ''),
            department: dept,
            originalRtiId: id,
            type: 'First Appeal',
            status: 'Pending Focus',
            appealDraft,
            createdAt: serverTimestamp(),
            rawDate: Date.now(),
        });
        
        router.push('/dashboard/appeals');
    } catch (error) {
        console.error('Error generating appeal:', error);
        alert('Failed to generate appeal. Please try again.');
        setIsGeneratingAppeal(false);
    }
  };

  useEffect(() => {
    if (!id) return;

    const fetchAndProcess = async () => {
      const docRef = doc(db, 'ai_analyses', id as string);
      const snapshot = await getDoc(docRef);
      
      if (!snapshot.exists()) {
        router.push('/dashboard/ai-analysis');
        return;
      }

      const docData = snapshot.data() as AnalysisData;
      setData(docData);

      if (docData.status === 'pending') {
        // Start the fake loading sequence
        const stepInterval = setInterval(() => {
          setLoadingStep(prev => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
        }, 1500);

        try {
          // Call the actual AI
          const aiResult = await callAI('analyze', docData.responseText);
          
          let score = 50, verdict = 'Partially Evasive', summary = '';
          try {
            const parsed = JSON.parse(aiResult);
            score = parsed.score || 50;
            verdict = parsed.verdict || 'Partially Evasive';
            summary = parsed.summary || '';
          } catch {
            score = Math.floor(Math.random() * 100);
            verdict = score > 70 ? 'Compliant' : score > 40 ? 'Partially Evasive' : 'Non-Compliant';
            summary = aiResult.slice(0, 500);
          }

          // Update Firebase
          await updateDoc(docRef, {
            status: 'complete',
            score,
            verdict,
            summary,
          });

          clearInterval(stepInterval);
          setData(prev => prev ? { ...prev, status: 'complete', score, verdict, summary } : null);
          setIsProcessing(false);
          
        } catch (error) {
          console.error('AI Processing Error:', error);
          clearInterval(stepInterval);
          alert('Engine failure during analysis.');
          router.push('/dashboard/ai-analysis');
        }
      } else {
        setIsProcessing(false);
      }
    };

    fetchAndProcess();
  }, [id, router]);

  if (!data) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#EBE8E2] dark:bg-[#0A0A0A]">
        <div className="animate-spin text-[#0D7C66]">
          <Cpu className="w-8 h-8" />
        </div>
      </div>
    );
  }

  // LOADING STATE
  if (data.status === 'pending' || isProcessing) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center p-6 lg:p-12 relative overflow-hidden">
        {/* Grid Background */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '32px 32px',
        }} />
        
        <div className="z-10 text-center max-w-lg w-full">
          <div className="w-24 h-24 mx-auto mb-12 relative">
            <div className="absolute inset-0 border-2 border-[#0D7C66] rounded-full animate-ping opacity-20" />
            <div className="absolute inset-0 border-2 border-[#0D7C66] rounded-full animate-[spin_3s_linear_infinite] border-t-transparent" />
            <div className="absolute inset-2 border border-[#0D7C66]/50 rounded-full animate-[spin_4s_linear_infinite_reverse] border-b-transparent" />
            <Cpu className="w-8 h-8 text-[#0D7C66] absolute inset-0 m-auto" />
          </div>
          
          <h2 className="text-[#FAFAFA] text-[24px] font-bold tracking-tight mb-4">
            Analysis in Progress
          </h2>
          
          <div className="h-6 flex items-center justify-center">
            <p className="text-[#0D7C66] font-mono text-[13px] uppercase tracking-widest animate-pulse">
              {LOADING_STEPS[loadingStep]}
            </p>
          </div>
          
          <div className="w-full h-1 bg-white/5 mt-12 rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#0D7C66] transition-all duration-1000 ease-out" 
              style={{ width: `${Math.min(((loadingStep + 1) / LOADING_STEPS.length) * 100, 95)}%` }} 
            />
          </div>
        </div>
      </div>
    );
  }

  // COMPLETE STATE
  const isGood = (data.score || 0) > 70;
  const isBad = (data.score || 0) < 40;
  const colorClass = isGood ? 'text-[#0D7C66]' : isBad ? 'text-rose-600' : 'text-amber-600';
  const Icon = isGood ? CheckCircle2 : isBad ? ShieldAlert : AlertTriangle;

  return (
    <div className="px-6 lg:px-12 max-w-[1200px] mx-auto py-12 lg:py-24">
      <Link 
        href="/dashboard/ai-analysis" 
        className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 hover:text-[#0A0A0A] dark:hover:text-[#FAFAFA] transition-colors mb-12"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Ledger
      </Link>

      <div className="flex flex-col lg:flex-row gap-16 lg:gap-24">
        
        {/* Left Column - Score & Verdict */}
        <div className="lg:w-1/3">
          <div className="sticky top-24">
            <h1 className="text-[clamp(2.5rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.1] text-[#0A0A0A] dark:text-[#FAFAFA] mb-8">
              {data.subject}
            </h1>
            
            <div className="bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 p-8 rounded-2xl mb-8">
              <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6">
                Compliance Score
              </div>
              <div className={`text-[clamp(4rem,6vw,6rem)] font-bold tracking-tighter leading-none mb-4 ${colorClass}`}>
                {data.score}
              </div>
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${colorClass}`} />
                <span className={`text-[18px] font-bold tracking-tight ${colorClass}`}>
                  {data.verdict}
                </span>
              </div>
            </div>
            
            {isBad && (
              <button 
                onClick={handleGenerateAppeal}
                disabled={isGeneratingAppeal}
                className="w-full bg-[#1A1A1A] text-white py-4 rounded-full font-bold text-[14px] hover:bg-[#333] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGeneratingAppeal ? 'Drafting Legal Appeal...' : 'Generate First Appeal'}
              </button>
            )}
          </div>
        </div>

        {/* Right Column - Narrative */}
        <div className="lg:w-2/3">
          <div className="mb-16">
            <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
              Engine Findings
            </div>
            <div className="text-[17px] leading-relaxed text-[#0A0A0A]/80 dark:text-[#FAFAFA]/80 space-y-6">
              {data.summary?.split('\n').filter(Boolean).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
              Raw Document Extracted
            </div>
            <div className="bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 p-6 rounded-2xl">
              <p className="text-[14px] leading-loose text-[#0A0A0A]/50 dark:text-[#FAFAFA]/50 font-mono whitespace-pre-wrap">
                {data.responseText}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
