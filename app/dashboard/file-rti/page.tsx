'use client';

import { useState, useEffect, useRef } from 'react';
import { Bot, Loader2, CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft, Clock, FileText, Download, ChevronDown, Pencil, MapPin, Mail, KeyRound, Wallet } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, getDocs, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';
import { callAI } from '@/lib/ai';

type Phase = 'input' | 'details' | 'generating' | 'review' | 'filing' | 'payment' | 'success' | 'error';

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

const STATES_CITIES: Record<string, string[]> = {
  'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Tirupati'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun', 'Pasighat'],
  'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat'],
  'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur'],
  'Chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Korba'],
  'Delhi': ['New Delhi', 'North Delhi', 'South Delhi', 'East Delhi', 'West Delhi'],
  'Goa': ['Panaji', 'Margao', 'Vasco da Gama'],
  'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'],
  'Haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Rohtak'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Mandi', 'Solan'],
  'Jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro'],
  'Karnataka': ['Bengaluru', 'Mysuru', 'Hubballi', 'Mangaluru', 'Belagavi'],
  'Kerala': ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam'],
  'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain'],
  'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Aurangabad'],
  'Manipur': ['Imphal', 'Thoubal', 'Bishnupur'],
  'Meghalaya': ['Shillong', 'Tura', 'Nongstoin'],
  'Mizoram': ['Aizawl', 'Lunglei', 'Champhai'],
  'Nagaland': ['Dimapur', 'Kohima', 'Mokokchung'],
  'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Brahmapur'],
  'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Mohali'],
  'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner'],
  'Sikkim': ['Gangtok', 'Namchi', 'Geyzing'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem'],
  'Telangana': ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar'],
  'Tripura': ['Agartala', 'Udaipur', 'Dharmanagar'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Ghaziabad', 'Agra', 'Varanasi', 'Noida', 'Prayagraj'],
  'Uttarakhand': ['Dehradun', 'Haridwar', 'Roorkee', 'Haldwani'],
  'West Bengal': ['Kolkata', 'Howrah', 'Darjeeling', 'Siliguri', 'Asansol'],
};

const INDIAN_STATES = Object.keys(STATES_CITIES);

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

const TIME_OPTIONS = ['Last 3 months', 'Last 6 months', 'Last 1 year', 'Last 2 years'];

export default function FileRTI() {
  const { user, isDemo } = useAuth();
  const [phase, setPhase] = useState<Phase>('input');

  // Phase 1: complaint
  const [complaint, setComplaint] = useState('');

  // Phase 2: smart questions + personal details
  const [authority, setAuthority] = useState('');
  const [customAuthority, setCustomAuthority] = useState('');
  const [locState, setLocState] = useState('');
  const [locCity, setLocCity] = useState('');
  const [timePeriod, setTimePeriod] = useState('');

  // Custom dropdown states
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);

  // Communication details (only what's needed for OTP)
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [mobile, setMobile] = useState('');

  // Proxy identity constants — used for all RTI filings
  const PROXY = {
    name: 'Pardarshi Transparency Desk',
    gender: 'Male',
    address: 'RTI Desk, Digital Transparency Network, New Delhi',
    pincode: '110001',
    country: 'India',
    citizenship: 'Indian',
    areaStatus: 'Urban',
    education: '',
    isBPL: false,
  };

  // Phase 4: review
  const [structured, setStructured] = useState<StructuredRTI | null>(null);
  const [editingDraft, setEditingDraft] = useState(false);
  const [editedRtiText, setEditedRtiText] = useState('');
  const [editDropdownOpen, setEditDropdownOpen] = useState(false);
  const editDropdownRef = useRef<HTMLDivElement>(null);

  // Phase 5: filing
  const [botStatus, setBotStatus] = useState('');
  const [regNumber, setRegNumber] = useState('');
  const [error, setError] = useState('');

  // OTP handling
  const [otpNeeded, setOtpNeeded] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const otpPollRef = useRef<NodeJS.Timeout | null>(null);

  // Captcha handling
  const [captchaNeeded, setCaptchaNeeded] = useState(false);
  const [captchaImage, setCaptchaImage] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState('');

  // Payment handling
  const [isPaying, setIsPaying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Filing history
  const [filings, setFilings] = useState<Filing[]>([]);
  const [loadingFilings, setLoadingFilings] = useState(true);

  // RTI print ref
  const printRef = useRef<HTMLDivElement>(null);

  const finalAuthority = authority === 'Other' ? customAuthority : authority;

  // Close edit dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (editDropdownRef.current && !editDropdownRef.current.contains(e.target as Node)) {
        setEditDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Load previous filings
  useEffect(() => {
    const fetchFilings = async () => {
      if (isDemo || !user) { setLoadingFilings(false); return; }
      try {
        const q = query(
          collection(db, 'rti_requests'),
          where('userId', '==', user.id),
          orderBy('createdAt', 'desc')
        );
        const snap = await getDocs(q);
        setFilings(snap.docs.map(doc => {
          const d = doc.data();
          const ts = d.createdAt as Timestamp;
          return {
            id: doc.id.slice(0, 8).toUpperCase(),
            subject: d.subject || d.query || '',
            authority: d.department || d.authority || '',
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

  // ── Phase 2 → 3: AI Structuring ───────────────────────────
  const handleGenerate = async () => {
    setPhase('generating');
    try {
      const todayDate = new Date().toLocaleDateString('en-IN', {
        day: 'numeric', month: 'long', year: 'numeric'
      });

      const enrichedPrompt = `
Complaint: ${complaint}
Authority Hint: ${finalAuthority || 'Auto-detect from complaint'}
State: ${locState || 'Auto-detect'}
City: ${locCity || 'Auto-detect'}
Time Period: ${timePeriod || 'Recent'}
Applicant Name: ${PROXY.name}
Applicant Address: ${PROXY.address}
Applicant Email: ${email}
Date: ${todayDate}
`.trim();

      const result = await callAI('structure', enrichedPrompt);
      const parsed: StructuredRTI = JSON.parse(result);
      setStructured(parsed);
      setEditedRtiText(parsed.rti_text);
      setPhase('review');
    } catch (err) {
      console.error('AI structuring failed:', err);
      setError('Failed to analyze your complaint. Please try again.');
      setPhase('error');
    }
  };

  // ── Phase 4 → 5: Bot Filing ──────────────────────────────
  const handleFile = async () => {
    if (!structured) return;
    setPhase('filing');
    setBotStatus('Launching Chromium browser...');

    // Simulate step-by-step progress while the bot runs
    const steps = [
      { delay: 2000, msg: 'Opening RTI Online portal...' },
      { delay: 4000, msg: 'Clicking "Submit Request"...' },
      { delay: 3000, msg: 'Accepting portal guidelines...' },
      { delay: 3000, msg: 'Selecting ministry & department...' },
      { delay: 4000, msg: 'Filling personal details (proxy identity)...' },
      { delay: 5000, msg: 'Typing RTI application text...' },
      { delay: 3000, msg: 'All fields filled — waiting for CAPTCHA...' },
    ];
    const timers: NodeJS.Timeout[] = [];
    let totalDelay = 0;
    for (const step of steps) {
      totalDelay += step.delay;
      timers.push(setTimeout(() => setBotStatus(step.msg), totalDelay));
    }

    // Use the edited text if user modified it
    const finalStructured = {
      ...structured,
      rti_text: editingDraft ? editedRtiText : structured.rti_text,
      // Communication details (user-provided for OTP)
      email: email,
      confirmEmail: confirmEmail || email,
      mobile: mobile,
      phone: mobile,
      // Proxy identity (Pardarshi fills these automatically)
      name: PROXY.name,
      gender: PROXY.gender,
      address: PROXY.address,
      pincode: PROXY.pincode,
      country: PROXY.country,
      state: locState,
      areaStatus: PROXY.areaStatus,
      education: PROXY.education,
      citizenship: PROXY.citizenship,
      isBPL: PROXY.isBPL,
    };

    // Start Interaction polling
    otpPollRef.current = setInterval(async () => {
      try {
        const res = await fetch('/api/bot/otp');
        const data = await res.json();
        
        if (data.waitingForCaptcha && !captchaNeeded) {
          setCaptchaNeeded(true);
          setCaptchaImage(data.captchaImage || '');
          setBotStatus('🔐 Solve the CAPTCHA to proceed.');
        } else if (!data.waitingForCaptcha && captchaNeeded) {
          setCaptchaNeeded(false);
          setCaptchaInput('');
        }

        if (data.waitingForOTP && !otpNeeded) {
          setOtpNeeded(true);
          setBotStatus('📩 OTP sent to your Gmail. Please enter it below.');
        } else if (!data.waitingForOTP && otpNeeded) {
          setOtpNeeded(false);
          setOtpInput('');
        }
      } catch { /* ignore poll errors */ }
    }, 2000);

    try {
      const res = await fetch('/api/bot/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formData: finalStructured }),
      });

      // Clear the simulated progress timers + OTP poll
      timers.forEach(t => clearTimeout(t));
      if (otpPollRef.current) { clearInterval(otpPollRef.current); otpPollRef.current = null; }
      setOtpNeeded(false);

      const result = await res.json();

      if (result.success) {
        setRegNumber(result.registrationNumber || 'PENDING');
        setBotStatus('RTI drafted, awaiting payment...');
        
        // Move to payment gateway simulation instead of direct success
        setPhase('payment');
      } else {
        setError(result.error || 'Bot submission failed. The form may need manual completion.');
        setPhase('error');
      }
    } catch (err) {
      timers.forEach(t => clearTimeout(t));
      if (otpPollRef.current) { clearInterval(otpPollRef.current); otpPollRef.current = null; }
      setOtpNeeded(false);
      setCaptchaNeeded(false);
      console.error('Bot filing error:', err);
      setError('Failed to connect to the filing bot. Make sure the server is running locally.');
      setPhase('error');
    }
  };

  // ── Phase 5 → 6: Payment Gateway Simulation ──────────────
  const handlePayment = async () => {
    setIsPaying(true);
    
    // Simulate payment processing delay
    setTimeout(() => {
      setPaymentSuccess(true);
      
      // Delay to show success state before transitioning to final success phase and saving to DB
      setTimeout(async () => {
        const deadline = new Date();
        deadline.setDate(deadline.getDate() + 30);

        // Save to Firestore (only if logged in with real account)
        if (user && !isDemo && structured) {
          try {
            await addDoc(collection(db, 'rti_requests'), {
              userId: user.id,
              userName: user.name,
              userEmail: user.email,
              complaint,
              department: structured.authority,
              authority: structured.authority,
              location: structured.location_description,
              workType: structured.department,
              query: complaint,
              subject: structured.subject,
              rtiText: editingDraft ? editedRtiText : structured.rti_text,
              documentsRequested: structured.documents_requested,
              timePeriod: structured.time_period,
              applicantName: PROXY.name,
              applicantEmail: email,
              applicantMobile: mobile,
              registrationNumber: regNumber,
              expectedDeadline: deadline.toISOString(),
              status: 'Filed',
              stage: 'Under Review',
              isPublic: false,
              createdAt: serverTimestamp(),
            });
          } catch (e) {
            console.error('Error saving filing to db:', e);
          }
        }

        setIsPaying(false);
        setPaymentSuccess(false);
        setPhase('success');
      }, 1500);

    }, 2000);
  };

  // ── PDF Download ─────────────────────────────────────────
  const handleDownloadPDF = () => {
    if (!structured) return;
    const rtiText = editingDraft ? editedRtiText : structured.rti_text;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>RTI Application - ${structured.subject}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,700;1,400&display=swap');
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Noto Serif', 'Times New Roman', serif;
                        font-size: 13pt;
                        line-height: 1.8;
                        color: #1a1a1a;
                        padding: 60px 72px;
                        max-width: 800px;
                        margin: 0 auto;
                    }
                    .header {
                        text-align: center;
                        border-bottom: 2px solid #1a1a1a;
                        padding-bottom: 16px;
                        margin-bottom: 24px;
                    }
                    .header h1 {
                        font-size: 16pt;
                        font-weight: 700;
                        letter-spacing: 2px;
                        text-transform: uppercase;
                    }
                    .header p {
                        font-size: 10pt;
                        color: #555;
                        margin-top: 4px;
                    }
                    .meta {
                        margin-bottom: 24px;
                        font-size: 11pt;
                    }
                    .meta table {
                        width: 100%;
                        border-collapse: collapse;
                    }
                    .meta td {
                        padding: 4px 0;
                        vertical-align: top;
                    }
                    .meta td:first-child {
                        font-weight: 700;
                        width: 180px;
                        color: #333;
                    }
                    .body-text {
                        white-space: pre-wrap;
                        margin-bottom: 32px;
                    }
                    .footer {
                        margin-top: 40px;
                        border-top: 1px solid #ccc;
                        padding-top: 16px;
                        font-size: 9pt;
                        color: #888;
                        text-align: center;
                    }
                    @media print {
                        body { padding: 40px 48px; }
                        .footer { position: fixed; bottom: 20px; left: 0; right: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>Application Under RTI Act, 2005</h1>
                    <p>Section 6(1) — Right to Information</p>
                </div>
                <div class="meta">
                    <table>
                        <tr><td>To:</td><td>${structured.authority}, ${structured.department}</td></tr>
                        <tr><td>Subject:</td><td>${structured.subject}</td></tr>
                        <tr><td>Location:</td><td>${structured.location_description}</td></tr>
                        <tr><td>Time Period:</td><td>${structured.time_period}</td></tr>
                        <tr><td>Date:</td><td>${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</td></tr>
                    </table>
                </div>
                <div class="body-text">${rtiText.replace(/\n/g, '<br/>')}</div>
                <div class="meta">
                    <table>
                        <tr><td>Applicant:</td><td>${PROXY.name}</td></tr>
                        <tr><td>Address:</td><td>${PROXY.address}</td></tr>
                        <tr><td>Email:</td><td>[Filed via Pardarshi Legal Proxy]</td></tr>
                        <tr><td>Mobile:</td><td>[Protected]</td></tr>
                    </table>
                </div>
                <div class="footer">
                    Generated via Pardarshi — Transparent Governance Platform · pardarshi.app
                </div>
                <script>window.onload = function() { window.print(); }</script>
            </body>
            </html>
        `);
    printWindow.document.close();
  };

  const reset = () => {
    setPhase('input');
    setComplaint('');
    setStructured(null);
    setBotStatus('');
    setRegNumber('');
    setError('');
    setEditingDraft(false);
    setEditedRtiText('');
    setEditDropdownOpen(false);
  };

  // Style helpers
  const pill_style = "text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40";
  const heading = "text-[clamp(2.5rem,6vw,5rem)] font-[var(--font-serif)] italic leading-none text-[#0A0A0A] dark:text-[#FAFAFA]";
  const inp = "w-full bg-transparent border-b border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 py-3 text-[18px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/20 dark:placeholder:text-[#FAFAFA]/20";
  const pillBtn = (active: boolean) =>
    `px-6 py-4 border text-[13px] font-medium transition-all duration-300 ease-out rounded-full cursor-pointer ${active
      ? 'bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] border-transparent'
      : 'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A] dark:text-[#FAFAFA] hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] hover:text-[#EBE8E2] dark:hover:text-[#0A0A0A] hover:border-transparent'
    }`;
  const nextBtn = "flex items-center gap-3 px-10 py-5 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] active:scale-100 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed disabled:scale-100";

  const detailsComplete = !!locState && !!email && !!mobile && email === confirmEmail;

  return (
    <div className="px-6 lg:px-12 max-w-[1400px] mx-auto py-24">

      {/* Magazine Header */}
      <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-16 mb-16">
        <p className={`${pill_style} mb-8 flex items-center gap-3`}>
          <Bot className="w-4 h-4" />
          Automated RTI Engine
        </p>
        <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-bold tracking-[-0.05em] leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-8">
          File <span className="font-[var(--font-serif)] italic font-light">RTI.</span>
        </h1>
        <p className="max-w-xl text-[18px] font-[var(--font-serif)] italic leading-relaxed text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
          Describe your issue. AI generates a legally precise RTI application. The bot files it automatically on the government portal.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-16 lg:gap-24">

        {/* ── LEFT: MAIN FLOW ───────────────────────────── */}
        <div className="lg:w-3/5">

          {/* ═══ PHASE: INPUT ═══════════════════════════ */}
          {phase === 'input' && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
              <p className={`${pill_style} mb-8`}>Step 01 / Describe Your Complaint</p>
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
                onClick={() => setPhase('details')}
                disabled={!complaint.trim()}
                className={nextBtn}
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ═══ PHASE: SMART DETAILS ═══════════════════ */}
          {phase === 'details' && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
              <button
                onClick={() => setPhase('input')}
                className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 hover:text-[#0A0A0A] dark:hover:text-[#FAFAFA] mb-12 transition-all duration-300 ease-out"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              <p className={`${pill_style} mb-8`}>Step 02 / Quick Details</p>
              <h2 className={`${heading} mb-12`}>
                A few quick details.
              </h2>

              {/* Authority */}
              <div className="mb-12">
                <p className={`${pill_style} mb-6`}>Which authority?</p>
                <div className="flex flex-wrap gap-3 mb-4">
                  {AUTHORITIES.map(a => (
                    <button key={a} onClick={() => setAuthority(a)} className={pillBtn(authority === a)}>
                      {a}
                    </button>
                  ))}
                  <button onClick={() => setAuthority('Other')} className={pillBtn(authority === 'Other')}>
                    Other
                  </button>
                </div>
                {authority === 'Other' && (
                  <input
                    value={customAuthority}
                    onChange={e => setCustomAuthority(e.target.value)}
                    placeholder="Type the authority name..."
                    className={`${inp} mt-4`}
                    autoFocus
                  />
                )}
                <p className="text-[12px] font-[var(--font-serif)] italic text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 mt-3">
                  Skip if unsure — AI will auto-detect from your complaint.
                </p>
              </div>

              {/* Location */}
              <div className="mb-12">
                <p className={`${pill_style} mb-6 flex items-center gap-2`}>
                  <MapPin className="w-3.5 h-3.5" /> Location
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  {/* State Custom Dropdown */}
                  <div className="relative">
                    <label className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2 block">State *</label>
                    <div
                      onClick={() => setStateDropdownOpen(!stateDropdownOpen)}
                      className="w-full border-b border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 py-3 text-[18px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] cursor-pointer flex justify-between items-center transition-all duration-300 hover:border-[#0A0A0A]/50 dark:hover:border-[#FAFAFA]/50 group"
                    >
                      <span className={locState ? '' : 'text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20'}>{locState || 'Select state...'}</span>
                      <ChevronDown className={`w-4 h-4 text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20 group-hover:text-[#0A0A0A] dark:group-hover:text-[#FAFAFA] transition-all duration-300 ${stateDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {stateDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setStateDropdownOpen(false)} />
                        <div className="absolute top-[100%] left-0 w-full max-h-[280px] overflow-y-auto bg-[#EBE8E2] dark:bg-[#121212] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 shadow-[0_20px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.5)] z-40 mt-1 flex flex-col no-scrollbar">
                          {INDIAN_STATES.map(s => (
                            <button
                              key={s}
                              onClick={() => { setLocState(s); setLocCity(''); setStateDropdownOpen(false); }}
                              className="text-left px-5 py-3 text-[15px] hover:bg-[#0A0A0A]/5 dark:hover:bg-[#FAFAFA]/5 transition-colors border-b border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5 last:border-0"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* City Custom Dropdown */}
                  <div className="relative">
                    <label className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2 block">City / Area</label>
                    <div
                      onClick={() => { if (locState) setCityDropdownOpen(!cityDropdownOpen) }}
                      className={`w-full border-b border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 py-3 text-[18px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] flex justify-between items-center transition-all duration-300 hover:border-[#0A0A0A]/50 dark:hover:border-[#FAFAFA]/50 group ${!locState ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      {locCity ? (
                        <span>{locCity}</span>
                      ) : (
                        <span className="text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20">
                          {locState ? 'Select city...' : 'Select state first'}
                        </span>
                      )}
                      {locState && <ChevronDown className={`w-4 h-4 text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20 group-hover:text-[#0A0A0A] dark:group-hover:text-[#FAFAFA] transition-all duration-300 ${cityDropdownOpen ? 'rotate-180' : ''}`} />}
                    </div>

                    {cityDropdownOpen && locState && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setCityDropdownOpen(false)} />
                        <div className="absolute top-[100%] left-0 w-full max-h-[280px] overflow-y-auto bg-[#EBE8E2] dark:bg-[#121212] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 shadow-[0_20px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.5)] z-40 mt-1 flex flex-col no-scrollbar">
                          {STATES_CITIES[locState]?.map(c => (
                            <button
                              key={c}
                              onClick={() => { setLocCity(c); setCityDropdownOpen(false); }}
                              className="text-left px-5 py-3 text-[15px] hover:bg-[#0A0A0A]/5 dark:hover:bg-[#FAFAFA]/5 transition-colors border-b border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5"
                            >
                              {c}
                            </button>
                          ))}
                          <div className="px-5 py-3 bg-[#0A0A0A]/5 dark:bg-[#FAFAFA]/5">
                            <input
                              type="text"
                              value={locCity}
                              onChange={e => setLocCity(e.target.value)}
                              placeholder="Or type custom city..."
                              className="w-full bg-transparent text-[14px] focus:outline-none placeholder:text-[#0A0A0A]/30 dark:placeholder:text-[#FAFAFA]/30"
                              onKeyDown={e => { if (e.key === 'Enter') setCityDropdownOpen(false); }}
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Time Period */}
              <div className="mb-12">
                <p className={`${pill_style} mb-6`}>Time period</p>
                <div className="flex flex-wrap gap-3">
                  {TIME_OPTIONS.map(t => (
                    <button key={t} onClick={() => setTimePeriod(t)} className={pillBtn(timePeriod === t)}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Communication Details (for OTP only) ── */}
              <div className="mb-12">
                <p className={`${pill_style} mb-6 flex items-center gap-2`}>
                  <Mail className="w-3.5 h-3.5" /> Communication Details
                </p>
                <div className="bg-[#0D7C66]/5 dark:bg-[#0D7C66]/10 border border-[#0D7C66]/20 rounded-2xl p-5 mb-6">
                  <p className="text-[13px] font-medium text-[#0D7C66] mb-1">🛡️ Your identity is protected</p>
                  <p className="text-[12px] text-[#0A0A0A]/50 dark:text-[#FAFAFA]/50 leading-relaxed">
                    All personal fields (name, address, gender, etc.) are filled automatically using <strong>Pardarshi&apos;s legal proxy identity</strong>. Only your email and mobile are needed — the RTI portal sends an OTP to verify the filing.
                  </p>
                  <p className="text-[11px] text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 mt-2 italic">
                    Tip: For maximum anonymity, use a burner email and prepaid number.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                  {/* Email */}
                  <div>
                    <label className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2 block">Email * <span className="normal-case tracking-normal">(for OTP)</span></label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                      placeholder="your@gmail.com" className={inp} />
                  </div>

                  {/* Confirm Email */}
                  <div>
                    <label className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2 block">Confirm Email *</label>
                    <input type="email" value={confirmEmail} onChange={e => setConfirmEmail(e.target.value)}
                      placeholder="Re-enter email" className={`${inp} ${confirmEmail && confirmEmail !== email ? 'border-rose-500' : ''}`} />
                    {confirmEmail && confirmEmail !== email && (
                      <p className="text-[11px] text-rose-500 mt-1">Emails don&apos;t match</p>
                    )}
                  </div>

                  {/* Mobile */}
                  <div>
                    <label className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-2 block">Mobile Number * <span className="normal-case tracking-normal">(for OTP)</span></label>
                    <input type="tel" value={mobile} onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile" className={inp} />
                  </div>
                </div>
              </div>


              <button
                onClick={handleGenerate}
                disabled={!detailsComplete}
                className="flex items-center gap-3 px-10 py-5 bg-[#0D7C66] text-white text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] active:scale-100 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed shadow-[0_0_60px_rgba(13,124,102,0.4)] hover:shadow-none"
              >
                <Bot className="w-4 h-4" /> Generate RTI Application <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ═══ PHASE: AI GENERATING ═══════════════════ */}
          {phase === 'generating' && (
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
                  Drafting your legal RTI...
                </h2>
                <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 max-w-md">
                  AI is detecting the correct authority, structuring legal questions, and preparing a formal Section 6(1) RTI application.
                </p>
              </div>
            </div>
          )}

          {/* ═══ PHASE: REVIEW DRAFT ═══════════════════ */}
          {phase === 'review' && structured && (
            <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
              <p className={`${pill_style} mb-8`}>Step 03 / Review AI-Generated RTI</p>
              <h2 className={`${heading} mb-12`}>
                Your RTI application.
              </h2>

              {/* Structured data summary */}
              <div className="space-y-0 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 mb-12">
                {[
                  { label: 'Authority', value: structured.authority },
                  { label: 'Department', value: structured.department },
                  { label: 'State', value: structured.state },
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
                <p className={`${pill_style} mb-4`}>Generated RTI Text</p>
                {editingDraft ? (
                  <textarea
                    value={editedRtiText}
                    onChange={e => setEditedRtiText(e.target.value)}
                    className="w-full font-mono text-[13px] text-[#0A0A0A] dark:text-[#FAFAFA] leading-[2] bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] rounded-2xl p-6 lg:p-8 border border-[#0D7C66]/30 min-h-[400px] focus:outline-none focus:border-[#0D7C66] transition-all duration-300 resize-y"
                  />
                ) : (
                  <div className="font-mono text-[13px] text-[#0A0A0A] dark:text-[#FAFAFA] leading-[2] whitespace-pre-wrap bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] rounded-2xl p-6 lg:p-8 border border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5 max-h-[500px] overflow-y-auto">
                    {structured.rti_text}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-4 flex-wrap">

                {/* Edit dropdown */}
                <div className="relative" ref={editDropdownRef}>
                  <button
                    onClick={() => setEditDropdownOpen(!editDropdownOpen)}
                    onMouseEnter={() => setEditDropdownOpen(true)}
                    className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-widest border-b border-[#0A0A0A]/40 dark:border-[#FAFAFA]/40 pb-1 hover:opacity-60 transition-opacity text-[#0A0A0A] dark:text-[#FAFAFA]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${editDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {editDropdownOpen && (
                    <div
                      className="absolute left-0 bottom-full mb-2 bg-white dark:bg-[#1a1a1a] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 rounded-xl shadow-2xl overflow-hidden z-50 min-w-[200px] animate-in fade-in slide-in-from-bottom-2 duration-200"
                      onMouseLeave={() => setEditDropdownOpen(false)}
                    >
                      <button
                        onClick={() => { setPhase('input'); setEditDropdownOpen(false); }}
                        className="w-full text-left px-5 py-4 text-[13px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] hover:bg-[#0A0A0A]/5 dark:hover:bg-[#FAFAFA]/5 transition-colors flex items-center gap-3 border-b border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5"
                      >
                        <ArrowLeft className="w-4 h-4 text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40" />
                        Edit Complaint
                      </button>
                      <button
                        onClick={() => {
                          setEditingDraft(!editingDraft);
                          if (!editingDraft) setEditedRtiText(structured.rti_text);
                          setEditDropdownOpen(false);
                        }}
                        className="w-full text-left px-5 py-4 text-[13px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] hover:bg-[#0A0A0A]/5 dark:hover:bg-[#FAFAFA]/5 transition-colors flex items-center gap-3"
                      >
                        <Pencil className="w-4 h-4 text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40" />
                        {editingDraft ? 'Save RTI Draft' : 'Edit RTI Draft'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Download PDF */}
                <button
                  onClick={handleDownloadPDF}
                  className="flex items-center gap-2 px-8 py-4 border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[12px] font-bold uppercase tracking-widest hover:border-[#0A0A0A] dark:hover:border-[#FAFAFA] transition-all duration-300 rounded-full text-[#0A0A0A] dark:text-[#FAFAFA]"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>

                {/* Launch Filing Bot */}
                <div className="w-full mt-8 pt-8 border-t border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
                  <button
                    onClick={handleFile}
                    className="flex items-center gap-3 px-10 py-5 bg-[#0D7C66] text-white text-[12px] font-bold uppercase tracking-widest rounded-full hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] dark:hover:text-[#09090B] transition-all duration-300 shadow-[0_0_60px_rgba(13,124,102,0.4)] hover:shadow-none"
                  >
                    <Bot className="w-4 h-4" /> Launch Filing Bot <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[12px] font-[var(--font-serif)] italic text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 mt-3">
                    The bot will fill the RTI portal form using your details. It will pause for CAPTCHA, OTP, and payment.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ═══ PHASE: FILING (bot running) ═══════════ */}
          {phase === 'filing' && (
            <div className="animate-in fade-in duration-700 min-h-[50vh] flex flex-col items-center justify-center text-center gap-10 bg-[#0A0A0A]/[0.02] dark:bg-[#FAFAFA]/[0.02] rounded-3xl p-12 border border-[#0A0A0A]/5 dark:border-[#FAFAFA]/5">
              <div className="relative">
                {captchaNeeded
                  ? (
                    <div className="relative w-24 h-24 rounded-full border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 flex items-center justify-center bg-white dark:bg-[#121212] shadow-2xl z-10">
                      <div className="absolute inset-0 rounded-full border-2 border-[#0D7C66]/30 animate-ping"></div>
                      <span className="text-4xl">🔐</span>
                    </div>
                  )
                  : otpNeeded
                  ? (
                    <div className="relative w-24 h-24 rounded-full border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 flex items-center justify-center bg-white dark:bg-[#121212] shadow-2xl z-10">
                      <div className="absolute inset-0 rounded-full border-2 border-amber-500/30 animate-ping"></div>
                      <KeyRound className="w-10 h-10 text-amber-500" />
                    </div>
                  )
                  : (
                    <div className="relative w-24 h-24 rounded-full bg-[#0D7C66] flex items-center justify-center shadow-[0_0_50px_rgba(13,124,102,0.4)] z-10">
                      <div className="absolute inset-0 rounded-full bg-[#0D7C66] animate-ping opacity-20"></div>
                      <Bot className="w-10 h-10 text-white" />
                    </div>
                  )
                }
              </div>
              <div className="max-w-md w-full">
                <p className="text-[11px] font-bold tracking-[0.25em] uppercase text-[#0D7C66] mb-4">
                  {captchaNeeded ? 'Human Verification' : otpNeeded ? 'OTP Required' : 'Pardarshi Agent Running'}
                </p>
                <h2 className="text-[clamp(2.5rem,4vw,3.5rem)] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] mb-4 leading-none">
                  {captchaNeeded ? 'Solve the image.' : otpNeeded ? 'Enter the PIN.' : 'Filing your RTI...'}
                </h2>
                <div className="bg-white/50 dark:bg-[#0A0A0A]/50 backdrop-blur-sm border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 px-6 py-3 rounded-full inline-block mb-8 shadow-sm">
                   <p className="text-[13px] font-mono text-[#0A0A0A] dark:text-[#FAFAFA] tracking-wide">
                     {botStatus || "Initializing headless browser protocol..."}
                   </p>
                </div>

                {/* CAPTCHA Input Section */}
                {captchaNeeded && (
                  <div className="mt-4 mb-4 flex flex-col items-center w-full animate-in slide-in-from-bottom-4 duration-500">
                    <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 mb-6 max-w-[280px]">
                       Read the characters shown in the security image below.
                    </p>
                    {captchaImage && (
                        <div className="bg-white dark:bg-[#EBE8E2] px-8 py-5 rounded-2xl border border-[#0A0A0A]/20 shadow-[0_10px_40px_rgba(0,0,0,0.1)] mb-8 transform hover:scale-105 transition-transform">
                             <img src={captchaImage} alt="CAPTCHA" className="h-16 object-contain mix-blend-multiply" />
                        </div>
                    )}
                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-[320px] mx-auto">
                      <input
                        type="text"
                        value={captchaInput}
                        onChange={e => { setCaptchaInput(e.target.value); setCaptchaError(''); }}
                        placeholder="Type text"
                        className="w-full text-center text-[20px] font-mono tracking-[0.2em] uppercase border border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 rounded-full bg-white dark:bg-[#121212] py-4 focus:outline-none focus:border-[#0D7C66] focus:ring-2 focus:ring-[#0D7C66]/20 transition-all text-[#0A0A0A] dark:text-[#FAFAFA]"
                        autoFocus
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && captchaInput.length >= 4) {
                            try {
                              const res = await fetch('/api/bot/otp', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ type: 'captcha', value: captchaInput }),
                              });
                              const data = await res.json();
                              if (data.success) {
                                setCaptchaNeeded(false);
                                setBotStatus('✅ CAPTCHA verified, proceeding...');
                              } else {
                                setCaptchaError('❌ Could not submit CAPTCHA.');
                              }
                            } catch {
                              setCaptchaError('❌ Network error.');
                            }
                          }
                        }}
                      />
                      <button
                        onClick={async () => {
                          if (captchaInput.length < 4) return;
                          try {
                            const res = await fetch('/api/bot/otp', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ type: 'captcha', value: captchaInput }),
                            });
                            const data = await res.json();
                            if (data.success) {
                              setCaptchaNeeded(false);
                              setBotStatus('✅ CAPTCHA verified, proceeding...');
                            } else {
                              setCaptchaError('❌ Could not submit CAPTCHA.');
                            }
                          } catch {
                            setCaptchaError('❌ Network error.');
                          }
                        }}
                        disabled={captchaInput.length < 4}
                        className="w-full sm:w-auto px-8 py-4 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] active:scale-100 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        Verify
                      </button>
                    </div>
                    {captchaError && (
                      <p className="text-[13px] text-rose-500 font-medium mt-4 bg-rose-500/10 px-4 py-2 rounded-full inline-block">{captchaError}</p>
                    )}
                  </div>
                )}

                {/* OTP Input Section */}
                {!captchaNeeded && otpNeeded && (
                  <div className="mt-4 mb-4 flex flex-col items-center w-full animate-in slide-in-from-bottom-4 duration-500">
                    <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 mb-8 max-w-[280px]">
                      A verification PIN has been forwarded to <strong className="font-sans font-medium text-[#0A0A0A] dark:text-[#FAFAFA]">{email}</strong>.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-[320px] mx-auto">
                      <input
                        type="text"
                        value={otpInput}
                        onChange={e => { setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 8)); setOtpError(''); }}
                        placeholder="000000"
                        className="w-full text-center text-[24px] font-mono font-bold tracking-[0.4em] border border-[#0A0A0A]/20 dark:border-[#FAFAFA]/20 rounded-full bg-white dark:bg-[#121212] py-4 focus:outline-none focus:border-[#0D7C66] focus:ring-2 focus:ring-[#0D7C66]/20 transition-all text-[#0A0A0A] dark:text-[#FAFAFA]"
                        autoFocus
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && otpInput.length >= 4) {
                            try {
                              const res = await fetch('/api/bot/otp', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ type: 'otp', value: otpInput }),
                              });
                              const data = await res.json();
                              if (data.success) {
                                setOtpNeeded(false);
                                setBotStatus('✅ OTP verified, injecting payload...');
                              } else {
                                setOtpError('❌ Submitting OTP failed.');
                              }
                            } catch {
                              setOtpError('❌ Network error. Try again.');
                            }
                          }
                        }}
                      />
                      <button
                        onClick={async () => {
                          if (otpInput.length < 4) return;
                          try {
                            const res = await fetch('/api/bot/otp', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ type: 'otp', value: otpInput }),
                            });
                            const data = await res.json();
                            if (data.success) {
                              setOtpNeeded(false);
                              setBotStatus('✅ OTP verified, injecting payload...');
                            } else {
                              setOtpError('❌ Submitting OTP failed.');
                            }
                          } catch {
                            setOtpError('❌ Network error. Try again.');
                          }
                        }}
                        disabled={otpInput.length < 4}
                        className="w-full sm:w-auto px-8 py-4 bg-[#0A0A0A] dark:bg-[#FAFAFA] text-[#EBE8E2] dark:text-[#09090B] text-[12px] font-bold uppercase tracking-widest rounded-full hover:scale-[1.02] active:scale-100 transition-all duration-300 disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        Verify
                      </button>
                    </div>
                    {otpError && (
                      <p className="text-[13px] text-rose-500 font-medium mt-4 bg-rose-500/10 px-4 py-2 rounded-full inline-block">{otpError}</p>
                    )}
                  </div>
                )}

                {!captchaNeeded && !otpNeeded && (
                  <p className="text-[13px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 max-w-sm mx-auto mt-6">
                    A secure Chromium tunnel handles the navigation. Your data is protected.
                    You will be prompted for payment once drafting is complete.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ═══ PHASE: PAYMENT ═════════════════════════ */}
          {phase === 'payment' && (
            <div className="animate-in fade-in zoom-in-95 duration-700 min-h-[60vh] flex flex-col items-center justify-center py-12">
               <div className="max-w-[440px] w-full mx-auto bg-white dark:bg-[#121212] border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 rounded-[2rem] overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
                 
                 {/* Header */}
                 <div className="bg-[#0A0A0A] dark:bg-[#EBE8E2] px-8 py-6 flex items-center justify-center h-[80px]">
                    <h3 className="text-white dark:text-[#09090B] text-[13px] font-bold tracking-[0.2em] uppercase">Pardarshi Secure Pay</h3>
                 </div>
                 
                 {/* Body */}
                 <div className="p-8 sm:p-10 relative">
                     {paymentSuccess ? (
                       <div className="absolute inset-0 z-10 bg-white/90 dark:bg-[#121212]/90 backdrop-blur-sm flex flex-col items-center justify-center animate-in fade-in duration-300">
                           <CheckCircle2 className="w-16 h-16 text-[#0D7C66] mb-4 animate-in zoom-in spin-in-12" />
                           <p className="text-[16px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA]">Payment Successful</p>
                           <p className="text-[13px] font-mono text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mt-2">Deducted ₹10.00 from Wallet</p>
                       </div>
                     ) : null}

                     <div className="text-center mb-10">
                        <p className="text-[12px] font-medium tracking-[0.2em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-3">Govt. RTI Filing Fee</p>
                        <h2 className="text-[clamp(2.5rem,5vw,3.5rem)] font-[var(--font-serif)] italic text-[#0A0A0A] dark:text-[#FAFAFA] leading-none">
                          ₹10.00
                        </h2>
                     </div>
                     
                     <div className="border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 p-6 rounded-[1.5rem] bg-[#FAFAFA] dark:bg-[#1a1a1a] mb-10">
                        <div className="flex justify-between items-center mb-5 pb-5 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#0D7C66]/10 flex items-center justify-center border border-[#0D7C66]/20">
                                 <Wallet className="w-4 h-4 text-[#0D7C66]" />
                              </div>
                              <span className="text-[15px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA]">Pardarshi Wallet</span>
                           </div>
                           <span className="text-[18px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA]">₹20.00</span>
                        </div>
                        <div className="flex justify-between items-center">
                           <span className="text-[13px] font-[var(--font-serif)] italic text-[#0A0A0A]/50 dark:text-[#FAFAFA]/50">Balance after transaction</span>
                           <span className="text-[14px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA]">₹10.00</span>
                        </div>
                     </div>
                     
                     <button
                        onClick={handlePayment}
                        disabled={isPaying}
                        className={`w-full py-5 text-[12px] font-bold uppercase tracking-widest rounded-full transition-all duration-300 flex items-center justify-center gap-3 ${isPaying ? 'bg-[#0A0A0A]/10 text-[#0A0A0A]/40 dark:bg-[#FAFAFA]/10 dark:text-[#FAFAFA]/40 cursor-not-allowed' : 'bg-[#0D7C66] text-white hover:bg-[#0A0A0A] dark:hover:bg-[#FAFAFA] dark:hover:text-[#09090B] shadow-[0_0_40px_rgba(13,124,102,0.3)] hover:shadow-none cursor-pointer'}`}
                     >
                        {isPaying ? (
                           <>
                             <Loader2 className="w-4 h-4 animate-spin" /> Processing...
                           </>
                        ) : 'Pay ₹10.00'}
                     </button>
                     <p className="text-center text-[11px] font-[var(--font-serif)] italic text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 mt-6">
                        Secure connection to RTI Online Payment Gateway.
                     </p>
                 </div>
               </div>
            </div>
          )}

          {/* ═══ PHASE: SUCCESS ═════════════════════════ */}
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
              <div className="flex items-center gap-4 flex-wrap justify-center">
                {structured && (
                  <button
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-2 px-8 py-4 border border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[12px] font-bold uppercase tracking-widest hover:border-[#0A0A0A] dark:hover:border-[#FAFAFA] transition-all duration-300 rounded-full text-[#0A0A0A] dark:text-[#FAFAFA]"
                  >
                    <Download className="w-4 h-4" /> Download PDF
                  </button>
                )}
                <button onClick={reset} className={nextBtn}>
                  File Another RTI <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ═══ PHASE: ERROR ═══════════════════════════ */}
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
              <button onClick={reset} className={nextBtn}>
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
              No filings yet. Your RTI history will appear here.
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
            <p className={`${pill_style} mb-8`}>How It Works</p>
            <div className="space-y-6">
              {[
                { n: '01', title: 'Describe', desc: 'Tell us your complaint in plain language.' },
                { n: '02', title: 'Quick Details', desc: 'Confirm authority, location, and your identity.' },
                { n: '03', title: 'AI Generates', desc: 'AI drafts a legally precise RTI application for you.' },
                { n: '04', title: 'Review & Download', desc: 'Review, edit, or download the RTI as PDF.' },
                { n: '05', title: 'Bot Files', desc: 'Our bot auto-fills the RTI portal. You solve the CAPTCHA.' },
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
