'use client';

import { useState } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2, Loader2, MapPin } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';
import { useRouter } from 'next/navigation';
import { callAI } from '@/lib/ai';

const AUTHORITIES = [
  'Municipal Corporation',
  'Public Works Department (PWD)',
  'Police Department',
  'Water / Jal Board',
  'Transport Authority',
  'Education Department',
  'Health Department',
  'State Government Department',
  'Central Government Department',
];

const WORK_TYPES = [
  'Road construction',
  'Road repair',
  'Water pipeline installation',
  'Drainage / sewer work',
  'Street light installation',
  'Public building construction',
  'Park development',
  'Government scheme implementation',
];

const DOC_OPTIONS = [
  'Budget allocation details',
  'Tender documents',
  'Contractor/company name',
  'Work order copy',
  'Project completion report',
  'Quality inspection report',
  'Measurement book (MB)',
  'Project timeline',
];

const TIME_OPTIONS = ['Last 3 months', 'Last 6 months', 'Last 1 year', 'Custom date range'];
const FORMAT_OPTIONS = ['Digital copy (PDF)', 'Physical photocopies', 'Inspection of records'];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

export default function FileRTI() {
  const [step, setStep] = useState(1);

  // Step 1
  const [authority, setAuthority] = useState('');
  const [customAuthority, setCustomAuthority] = useState('');
  // Step 2
  const [locState, setLocState] = useState('');
  const [locCity, setLocCity] = useState('');
  const [locArea, setLocArea] = useState('');
  const [locLandmark, setLocLandmark] = useState('');
  const [locStart, setLocStart] = useState('');
  const [locEnd, setLocEnd] = useState('');
  // Step 3
  const [workType, setWorkType] = useState('');
  const [customWorkType, setCustomWorkType] = useState('');
  // Step 4
  const [query, setQuery] = useState('');
  const [requestedDocs, setRequestedDocs] = useState<string[]>([]);
  // Step 5
  const [timePeriod, setTimePeriod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  // Step 6
  const [format, setFormat] = useState('');
  // Step 7
  const [applicantName, setApplicantName] = useState('');
  const [applicantAddress, setApplicantAddress] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  // Step 9 (draft)
  const [draft, setDraft] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const { user } = useAuth();
  const router = useRouter();

  const finalAuthority = authority === 'Other' ? customAuthority : authority;
  const finalWorkType = workType === 'Other' ? customWorkType : workType;
  const finalTimePeriod = timePeriod === 'Custom date range' ? `${dateFrom} to ${dateTo}` : timePeriod;
  const locationString = [locArea, locLandmark, locCity, locState].filter(Boolean).join(', ');
  const routeString = locStart && locEnd ? `${locStart} → ${locEnd}` : '';

  const toggleDoc = (doc: string) =>
    setRequestedDocs(prev =>
      prev.includes(doc) ? prev.filter(d => d !== doc) : [...prev, doc]
    );

  // ── AI GENERATION ──────────────────────────────────────────
  const handleGenerate = async () => {
    setGenerating(true);
    setStep(9);
    try {
      const aiPrompt = `
Authority: ${finalAuthority}
Location: ${locationString}${routeString ? `\nRoute: ${routeString}` : ''}
Type of Work: ${finalWorkType}
Information Requested: ${query}
Specific Documents Requested: ${requestedDocs.length > 0 ? requestedDocs.join(', ') : 'None specified'}
Time Period: ${finalTimePeriod}
Format Requested: ${format}
Applicant Name: ${applicantName}
Applicant Address: ${applicantAddress}
Applicant Email: ${applicantEmail}
Applicant Phone: ${applicantPhone}
`.trim();
      const result = await callAI('draft', aiPrompt);
      setDraft(result);
    } catch (err) {
      console.error('AI draft failed, using template:', err);
      setDraft(
        `To,\nThe Public Information Officer (PIO)\n${finalAuthority}\n${locationString}\n\nSubject: Request for Information under Section 6(1) of the Right to Information Act, 2005 — ${finalWorkType}\n\nSir/Madam,\n\nI, ${applicantName}, a citizen of India, hereby seek the following information under the RTI Act, 2005:\n\n${query}\n\n${requestedDocs.length > 0 ? `I specifically request the following documents:\n${requestedDocs.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n\n` : ''}The above information is requested for the period: ${finalTimePeriod}.\nPreferred format of information: ${format}.\n\nI am depositing the prescribed application fee of Rs. 10/- as per the provisions of the Act.\n\nNote: As per Section 6(2) of the RTI Act, 2005, the applicant is not required to give any reason for requesting the information.\n\nApplicant Details:\nName: ${applicantName}\nAddress: ${applicantAddress}\nEmail: ${applicantEmail}\nPhone: ${applicantPhone}\n\nYours faithfully,\n${applicantName}\n[Filed via Pardarshi Legal Proxy]`
      );
    } finally {
      setGenerating(false);
    }
  };

  // ── FIRESTORE SUBMIT ──────────────────────────────────────
  const handleSubmit = async () => {
    if (!draft) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'rti_requests'), {
        userId: user?.id || 'anonymous',
        userName: user?.name || applicantName,
        userEmail: user?.email || applicantEmail,
        department: finalAuthority,
        location: locationString,
        route: routeString,
        workType: finalWorkType,
        query,
        requestedDocs,
        timePeriod: finalTimePeriod,
        format,
        applicantName,
        applicantAddress,
        applicantEmail,
        applicantPhone,
        draft,
        status: 'Active',
        stage: 'Under Review',
        isPublic: false,
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Failed to save RTI:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // ── COMMON STYLE HELPERS ──────────────────────────────────
  const label = "text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-3 block";
  const inp = "w-full bg-transparent border-b border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 py-3 text-[18px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20";
  const pill = (active: boolean) =>
    `px-6 py-4 border text-[13px] font-medium transition-all duration-300 ease-out rounded-full cursor-pointer ${active
      ? 'bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] border-transparent'
      : 'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A] dark:text-[#FAFAFA] hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] hover:text-[#EBE8E2] dark:hover:text-[#0A0A0A] hover:border-transparent'
    }`;
  const nextBtn = "flex items-center gap-3 px-10 py-5 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] active:scale-100 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed disabled:scale-100";
  const stepTag = (n: number, title: string) => (
    <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-12">
      Step 0{n} / {title}
    </p>
  );
  const back = (to: number) => (
    <button
      onClick={() => setStep(to)}
      className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 hover:text-[#0A0A0A] dark:hover:text-[#FAFAFA] mb-12 transition-all duration-300 ease-out"
    >
      <ArrowLeft className="w-4 h-4" /> Back
    </button>
  );

  // ── SUCCESS ───────────────────────────────────────────────
  if (submitted) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center px-6 max-w-[800px] mx-auto text-center gap-12 animate-in fade-in zoom-in-95 duration-700">
        <CheckCircle2 className="w-20 h-20 text-[#0D7C66]" />
        <div>
          <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0D7C66] mb-6">Transmission Complete</p>
          <h1 className="text-[clamp(3rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-6">
            Your RTI is on record.
          </h1>
          <p className="text-[18px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 max-w-md mx-auto">
            The Section 6(1) request has been logged and will be dispatched to {finalAuthority}.
          </p>
        </div>
        <button onClick={() => router.push('/dashboard/my-requests')} className={nextBtn}>
          View in Archives <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex flex-col justify-center px-6 lg:px-12 max-w-[1200px] mx-auto py-24">

      {/* ══════════════════════════════════════════
          STEP 1 — AUTHORITY SELECTION
      ══════════════════════════════════════════ */}
      {step === 1 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {stepTag(1, 'Authority Selection')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            Which authority is responsible?
          </h1>

          <div className="flex flex-wrap gap-3 mb-16">
            {AUTHORITIES.map(a => (
              <button key={a} onClick={() => { setAuthority(a); setStep(2); }} className={pill(authority === a)}>
                {a}
              </button>
            ))}
            <button onClick={() => setAuthority('Other')} className={pill(authority === 'Other')}>
              Other Authority
            </button>
          </div>

          {authority === 'Other' && (
            <div className="flex items-center gap-4 animate-in fade-in duration-300">
              <input
                value={customAuthority}
                onChange={e => setCustomAuthority(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && customAuthority) setStep(2); }}
                placeholder="Type the exact department name..."
                className="bg-transparent border-b-2 border-[#0A0A0A] dark:border-[#FAFAFA] py-3 text-[22px] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none w-full max-w-lg placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20"
                autoFocus
              />
              <button
                onClick={() => { if (customAuthority) setStep(2); }}
                className="w-12 h-12 rounded-full bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] flex items-center justify-center hover:bg-[#0D7C66] dark:hover:bg-[#0D7C66] dark:hover:text-white transition-all duration-300"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 2 — LOCATION DETAILS
      ══════════════════════════════════════════ */}
      {step === 2 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(1)}
          {stepTag(2, 'Location Details')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            Where exactly is this issue?
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-10 mb-12">
            <div>
              <label className={label}>State *</label>
              <select value={locState} onChange={e => setLocState(e.target.value)}
                className={`${inp} cursor-pointer`}>
                <option value="">Select state...</option>
                {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>City *</label>
              <input type="text" value={locCity} onChange={e => setLocCity(e.target.value)}
                placeholder="E.g., Jaipur" className={inp} />
            </div>
            <div>
              <label className={label}>Area / Colony</label>
              <input type="text" value={locArea} onChange={e => setLocArea(e.target.value)}
                placeholder="E.g., Mansagar Colony, Sector 12" className={inp} />
            </div>
            <div>
              <label className={label}>Nearby Landmark</label>
              <input type="text" value={locLandmark} onChange={e => setLocLandmark(e.target.value)}
                placeholder="E.g., Near SBI Branch, Main Road" className={inp} />
            </div>
          </div>

          {/* Route section */}
          <div className="border-t border-[#0A0A0A]/8 dark:border-[#FAFAFA]/8 pt-8 mb-12">
            <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5" /> For roads, pipelines &amp; linear works <span className="font-normal normal-case tracking-normal">(Optional)</span>
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-10">
              <div>
                <label className={label}>Start Point</label>
                <input type="text" value={locStart} onChange={e => setLocStart(e.target.value)}
                  placeholder="E.g., Sector 4 Chauraha" className={inp} />
              </div>
              <div>
                <label className={label}>End Point</label>
                <input type="text" value={locEnd} onChange={e => setLocEnd(e.target.value)}
                  placeholder="E.g., Railway Station Gate No. 2" className={inp} />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={() => setStep(3)} disabled={!locState || !locCity} className={nextBtn}>
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 3 — TYPE OF GOVERNMENT WORK
      ══════════════════════════════════════════ */}
      {step === 3 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(2)}
          {stepTag(3, 'Type of Government Work')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            What kind of work did you observe?
          </h1>

          <div className="flex flex-wrap gap-3 mb-12">
            {WORK_TYPES.map(w => (
              <button key={w} onClick={() => { setWorkType(w); setStep(4); }} className={pill(workType === w)}>
                {w}
              </button>
            ))}
            <button onClick={() => setWorkType('Other')} className={pill(workType === 'Other')}>
              Other
            </button>
          </div>

          {workType === 'Other' && (
            <div className="flex items-center gap-4 animate-in fade-in duration-300">
              <input
                value={customWorkType}
                onChange={e => setCustomWorkType(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && customWorkType) setStep(4); }}
                placeholder="Describe the type of work..."
                className="bg-transparent border-b-2 border-[#0A0A0A] dark:border-[#FAFAFA] py-3 text-[22px] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none w-full max-w-lg placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20"
                autoFocus
              />
              <button
                onClick={() => { if (customWorkType) setStep(4); }}
                className="w-12 h-12 rounded-full bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] flex items-center justify-center hover:bg-[#0D7C66] dark:hover:bg-[#0D7C66] dark:hover:text-white transition-all duration-300"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 4 — INFORMATION REQUESTED
      ══════════════════════════════════════════ */}
      {step === 4 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(3)}
          {stepTag(4, 'Information Requested')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-12">
            What exactly do you want to know?
          </h1>

          <textarea
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="I want to know the budget allocated and contractor details for the road constructed near Mansagar Colony last month."
            className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-8 min-h-[140px] text-[20px] lg:text-[26px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A]/40 dark:focus:border-[#FAFAFA]/40 transition-all duration-500 ease-out resize-none placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20 leading-relaxed mb-12"
            autoFocus
          />

          {/* Document checkboxes */}
          <div className="mb-12">
            <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6">
              Also request specific documents <span className="font-normal normal-case tracking-normal">(Optional — select all that apply)</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DOC_OPTIONS.map(doc => {
                const active = requestedDocs.includes(doc);
                return (
                  <button
                    key={doc}
                    onClick={() => toggleDoc(doc)}
                    className={`text-left px-5 py-4 border rounded-xl text-[13px] font-medium transition-all duration-300 flex items-center gap-3 ${active
                        ? 'bg-[#0D7C66]/8 border-[#0D7C66] text-[#0D7C66]'
                        : 'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A]/70 dark:text-[#FAFAFA]/70 hover:border-[#0A0A0A]/30 dark:hover:border-[#FAFAFA]/30'
                      }`}
                  >
                    <span className="text-[16px] leading-none">{active ? '☑' : '☐'}</span>
                    {doc}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={() => setStep(5)} disabled={!query.trim()} className={nextBtn}>
              Continue <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 5 — TIME PERIOD
      ══════════════════════════════════════════ */}
      {step === 5 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(4)}
          {stepTag(5, 'Time Period')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            For which time period?
          </h1>

          <div className="flex flex-wrap gap-3 mb-12">
            {TIME_OPTIONS.map(t => (
              <button
                key={t}
                onClick={() => { setTimePeriod(t); if (t !== 'Custom date range') setStep(6); }}
                className={pill(timePeriod === t)}
              >
                {t}
              </button>
            ))}
          </div>

          {timePeriod === 'Custom date range' && (
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-10 animate-in fade-in duration-300 mb-12">
              <div>
                <label className={label}>From</label>
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inp} />
              </div>
              <div>
                <label className={label}>To</label>
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className={inp} />
              </div>
              <button
                onClick={() => { if (dateFrom && dateTo) setStep(6); }}
                disabled={!dateFrom || !dateTo}
                className={nextBtn}
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 6 — FORMAT OF INFORMATION
      ══════════════════════════════════════════ */}
      {step === 6 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(5)}
          {stepTag(6, 'Format of Information')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            How would you like to receive it?
          </h1>

          <div className="flex flex-wrap gap-3">
            {FORMAT_OPTIONS.map(f => (
              <button key={f} onClick={() => { setFormat(f); setStep(7); }} className={pill(format === f)}>
                {f}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 7 — APPLICANT DETAILS
      ══════════════════════════════════════════ */}
      {step === 7 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(6)}
          {stepTag(7, 'Applicant Details')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            Your identity for the record.
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-10 mb-10">
            <div>
              <label className={label}>Full Name *</label>
              <input type="text" value={applicantName} onChange={e => setApplicantName(e.target.value)}
                placeholder="Enter your full name" className={inp} />
            </div>
            <div>
              <label className={label}>Phone Number *</label>
              <input type="tel" value={applicantPhone} onChange={e => setApplicantPhone(e.target.value)}
                placeholder="+91 XXXXX XXXXX" className={inp} />
            </div>
            <div>
              <label className={label}>Email Address</label>
              <input type="email" value={applicantEmail} onChange={e => setApplicantEmail(e.target.value)}
                placeholder="your@email.com" className={inp} />
            </div>
            <div>
              <label className={label}>Postal Address *</label>
              <input type="text" value={applicantAddress} onChange={e => setApplicantAddress(e.target.value)}
                placeholder="House No., Street, City, PIN" className={inp} />
            </div>
          </div>

          {/* Legal note */}
          <div className="bg-[#0D7C66]/5 border border-[#0D7C66]/20 rounded-2xl px-6 py-5 mb-12 flex items-start gap-4">
            <span className="text-[#0D7C66] text-xl mt-0.5">📌</span>
            <p className="text-[13px] text-[#0D7C66] leading-relaxed">
              As per <strong>Section 6(2) of the RTI Act, 2005</strong>, the applicant is{' '}
              <strong>not required to give any reason</strong> for requesting this information or any other
              personal details except those necessary for contacting the applicant.
            </p>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => setStep(8)}
              disabled={!applicantName.trim() || !applicantPhone.trim() || !applicantAddress.trim()}
              className={nextBtn}
            >
              Review Application <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 8 — REVIEW & GENERATE
      ══════════════════════════════════════════ */}
      {step === 8 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {back(7)}
          {stepTag(8, 'Review & Generate')}
          <h1 className="text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA] mb-16">
            Confirm your application.
          </h1>

          <div className="space-y-0 mb-16 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
            {[
              { label: 'Authority', value: finalAuthority },
              { label: 'Location', value: `${locationString}${routeString ? `  ·  Route: ${routeString}` : ''}` },
              { label: 'Type of Work', value: finalWorkType },
              { label: 'Information Requested', value: query },
              { label: 'Documents Requested', value: requestedDocs.length > 0 ? requestedDocs.join('  ·  ') : 'None specified' },
              { label: 'Time Period', value: finalTimePeriod },
              { label: 'Preferred Format', value: format },
              { label: 'Applicant', value: [applicantName, applicantPhone, applicantEmail, applicantAddress].filter(Boolean).join('  ·  ') },
            ].map((item, i) => (
              <div key={i} className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-6 group">
                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2">
                  {item.label}
                </p>
                <p className="text-[16px] lg:text-[18px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] leading-relaxed whitespace-pre-wrap">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <button
              onClick={() => setStep(1)}
              className="text-[12px] font-bold uppercase tracking-widest border-b border-[#0A0A0A]/40 dark:border-[#FAFAFA]/40 pb-1 hover:opacity-40 transition-opacity text-[#0A0A0A] dark:text-[#FAFAFA]"
            >
              Edit Information
            </button>
            <button
              onClick={handleGenerate}
              className="flex items-center gap-4 px-12 py-6 bg-[#0D7C66] text-white text-[13px] font-bold uppercase tracking-widest hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] dark:hover:text-[#09090B] transition-all duration-500 ease-out rounded-full shadow-[0_0_60px_rgba(13,124,102,0.4)] hover:shadow-none"
            >
              Generate RTI Application <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          STEP 9 — AI GENERATING / FINAL DRAFT
      ══════════════════════════════════════════ */}
      {step === 9 && (
        <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
          {generating ? (
            <div className="min-h-[50vh] flex flex-col items-center justify-center text-center gap-10">
              <div className="relative">
                <div className="w-16 h-16 rounded-full border-2 border-[#0D7C66]/20 dark:border-[#0D7C66]/20 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-[#0D7C66] animate-spin" />
                </div>
                <div className="absolute inset-0 rounded-full border-2 border-[#0D7C66]/40 animate-ping" />
              </div>
              <div>
                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0D7C66] mb-4">
                  Intelligence Engine Active
                </p>
                <h2 className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] mb-4">
                  Drafting your legal document...
                </h2>
                <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 max-w-md">
                  DeepSeek AI is converting your inputs into a legally precise,
                  rejection-proof Section 6(1) RTI application.
                </p>
              </div>
            </div>
          ) : draft ? (
            <>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-8">
                <div>
                  <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0D7C66] mb-4">
                    AI-Generated Legal Document
                  </p>
                  <h1 className="text-[clamp(2.5rem,4vw,3.5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA]">
                    Section 6(1) Protocol
                  </h1>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setStep(8)}
                    className="px-8 py-4 border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[12px] font-bold uppercase tracking-widest hover:border-[#0A0A0A] dark:hover:border-[#FAFAFA] transition-all duration-300 rounded-full text-[#0A0A0A] dark:text-[#FAFAFA]"
                  >
                    Edit &amp; Regenerate
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting}
                    className="px-8 py-4 bg-[#0D7C66] text-white text-[12px] font-bold uppercase tracking-widest hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] dark:hover:text-[#09090B] transition-all duration-300 rounded-full disabled:opacity-50"
                  >
                    {submitting ? 'Filing...' : 'File via Proxy →'}
                  </button>
                </div>
              </div>

              <div className="max-w-4xl mx-auto font-mono text-[13px] lg:text-[14px] text-[#0A0A0A] dark:text-[#FAFAFA] leading-[2] whitespace-pre-wrap bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] rounded-2xl p-8 lg:p-12 border border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5">
                {draft}
              </div>
            </>
          ) : null}
        </div>
      )}

    </div>
  );
}
