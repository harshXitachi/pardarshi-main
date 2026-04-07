'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, UploadCloud, FileText } from 'lucide-react';
import Link from 'next/link';

export default function NewAnalysis() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !text.trim() || !user) return;
    
    setIsSubmitting(true);
    try {
      // Create a pending analysis document
      const docRef = await addDoc(collection(db, 'ai_analyses'), {
        userId: user.id,
        userName: user.name,
        subject,
        responseText: text,
        status: 'pending', // Special status to trigger analysis on the next page
        createdAt: serverTimestamp(),
      });
      
      // Redirect to the analysis viewer which will act as the loading screen
      router.push(`/dashboard/ai-analysis/${docRef.id}`);
    } catch (error) {
      console.error('Error creating analysis:', error);
      alert('Failed to start analysis. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="px-6 lg:px-12 max-w-[1000px] mx-auto py-12 lg:py-24">
      <Link 
        href="/dashboard/ai-analysis" 
        className="inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.1em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 hover:text-[#0A0A0A] dark:hover:text-[#FAFAFA] transition-colors mb-12"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Engine
      </Link>

      <div className="mb-12">
        <h1 className="text-[clamp(2.5rem,5vw,4rem)] font-bold tracking-tight leading-[1.1] text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">
          New Analysis
        </h1>
        <p className="text-[16px] text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 font-[var(--font-serif)] italic">
          Paste the government response below to scan for evasion, score compliance, and extract insights.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Subject/Title */}
        <div>
          <label className="block text-[11px] font-medium tracking-[0.15em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-3">
            Analysis Title
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Roads Dept RTI Reply - Ward 42"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-transparent border-b border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 py-4 text-[18px] lg:text-[24px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0D7C66] transition-colors placeholder:font-normal placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20"
          />
        </div>

        {/* Document Text */}
        <div>
          <label className="block text-[11px] font-medium tracking-[0.15em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-3">
            Government Response Text
          </label>
          <div className="relative">
            <textarea
              required
              placeholder="Paste the raw text of the RTI response here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full h-[400px] bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 rounded-2xl p-6 text-[15px] leading-relaxed text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0D7C66] focus:bg-[#0A0A0A]/[0.04] dark:focus:bg-[#FAFAFA]/[0.04] transition-all resize-none placeholder:text-[#0A0A0A]/30 dark:placeholder:text-[#FAFAFA]/30"
            />
            {!text && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center opacity-40">
                <FileText className="w-12 h-12 mb-4" />
                <span className="font-[var(--font-serif)] italic">Drop document text here</span>
              </div>
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="pt-8 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !subject.trim() || !text.trim()}
            className="group flex items-center gap-3 bg-[#0D7C66] text-white px-8 py-4 rounded-full font-bold text-[15px] hover:bg-[#0A6351] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>Initializing Engine...</>
            ) : (
              <>
                <UploadCloud className="w-5 h-5" /> Execute Analysis
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
