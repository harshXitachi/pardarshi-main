'use client';

import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query as fsQuery, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';

interface RTIRequest {
  id: string;
  subject: string;
  department: string;
  date: string;
  status: string;
  stage: string;
  rawDate: number;
}

export default function MyRequests() {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [requests, setRequests] = useState<RTIRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, isDemo } = useAuth();

  const DEMO_DATA: RTIRequest[] = [
    { id: 'RTI-1247', subject: 'Road repair funds allocation in Sector 4', department: 'Municipal Corporation', date: 'March 08, 2026', status: 'Active', stage: 'Under Review', rawDate: Date.now() },
    { id: 'RTI-1244', subject: 'Police recruitment transparency report', department: 'Police Department', date: 'March 05, 2026', status: 'SLA Risk', stage: 'Escalation Pending', rawDate: Date.now() - 300000000 },
    { id: 'RTI-1239', subject: 'Water contamination testing reports for Janakpuri West', department: 'Jal Board', date: 'February 28, 2026', status: 'Yield', stage: 'Data Extracted', rawDate: Date.now() - 800000000 },
    { id: 'RTI-1235', subject: 'National Highway land compensation details', department: 'Min. of Highways', date: 'February 22, 2026', status: 'Yield', stage: 'Data Extracted', rawDate: Date.now() - 1400000000 },
    { id: 'RTI-1260', subject: 'School mid-day meal scheme allocation 2025-26', department: 'Education Ministry', date: 'Draft', status: 'Draft', stage: 'Awaiting User Action', rawDate: Date.now() + 100000000 },
  ];

  useEffect(() => {
    const fetchRequests = async () => {
      if (isDemo) {
        setRequests(DEMO_DATA);
        setLoading(false);
        return;
      }
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const q = fsQuery(
          collection(db, 'rti_requests'),
          where('userId', '==', user.id)
        );
        const snapshot = await getDocs(q);
        const data: RTIRequest[] = snapshot.docs.map(doc => {
          const d = doc.data();
          const ts = d.createdAt as Timestamp;
          const dateStr = ts ? ts.toDate().toLocaleDateString('en-IN', {
            year: 'numeric', month: 'long', day: 'numeric'
          }) : 'Just now';
          return {
            id: doc.id.slice(0, 8).toUpperCase(),
            subject: d.query?.slice(0, 80) + (d.query?.length > 80 ? '...' : ''),
            department: d.department,
            date: dateStr,
            status: d.status || 'Active',
            stage: d.stage || 'Under Review',
            rawDate: ts ? ts.toMillis() : Date.now(),
          };
        });
        
        data.sort((a, b) => b.rawDate - a.rawDate);
        setRequests(data);
      } catch (error) {
        console.error('Error fetching RTI requests:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, [user, isDemo]);

  const filtered = requests.filter(r =>
    (filter === 'All' || r.status === filter || (filter === 'Active' && r.status === 'SLA Risk')) &&
    (r.subject.toLowerCase().includes(search.toLowerCase()) || r.department.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="px-6 lg:px-12 max-w-[1200px] mx-auto py-24">

      {/* Editorial Header */}
      <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-16 mb-16">
        <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8">
          Historical Ledger
        </p>
        <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-[var(--font-serif)] italic leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-12">
          The Archives.
        </h1>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-12">
          <div className="flex gap-6 lg:gap-12 text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">
            {['All', 'Active', 'Yield'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`pb-1 border-b transition-all ${filter === f ? 'text-[#0A0A0A] dark:text-[#FAFAFA] border-[#0A0A0A] dark:border-[#FAFAFA]' : 'border-transparent hover:text-[#0A0A0A] dark:hover:text-[#FAFAFA]'}`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80 group">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search the ledger..."
              className="w-full bg-transparent border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-3 text-[14px] font-medium text-[#0A0A0A] dark:text-[#FAFAFA] focus:outline-none focus:border-[#0A0A0A] dark:focus:border-[#FAFAFA] transition-all duration-500 ease-out placeholder:text-[#0A0A0A]/30 dark:placeholder:text-[#FAFAFA]/30"
            />
            <Search className="w-4 h-4 text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 absolute right-0 top-3" />
          </div>
        </div>
      </div>

      {/* The Live Ledger */}
      <div>
        {loading ? (
          // Skeleton loaders
          <div className="space-y-12">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 py-8">
                <div className="h-3 w-24 rounded-full bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10 mb-6"></div>
                <div className="h-8 w-2/3 rounded-full bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10"></div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-32 text-center">
            <p className="text-[clamp(2rem,4vw,3rem)] font-[var(--font-serif)] italic text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20">
              No transmissions on record.
            </p>
            <p className="text-[14px] text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mt-4 font-[var(--font-serif)] italic">
              Your field operations will appear here after you file your first RTI.
            </p>
          </div>
        ) : (
          filtered.map(req => (
            <div key={req.id} className="group cursor-pointer border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 last:border-0 py-8 lg:py-12 -mx-6 px-6 hover:bg-[#0A0A0A]/[0.02] dark:hover:bg-[#FAFAFA]/5 transition-all duration-500 ease-out flex flex-col lg:flex-row lg:items-baseline justify-between gap-6 lg:gap-12">

              <div className="lg:w-2/3">
                <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8 mb-4">
                  <span className="text-[11px] font-mono tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{req.id}</span>
                  <span className={`text-[11px] font-[var(--font-serif)] italic px-4 py-1.5 border rounded-full ${req.status === 'Yield' ? 'border-[#0D7C66] text-[#0D7C66]' :
                    req.status === 'SLA Risk' ? 'border-rose-500 text-rose-500' :
                      'border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 text-[#0A0A0A] dark:text-[#FAFAFA]'
                    }`}>
                    {req.status}
                  </span>
                </div>
                <h3 className="text-[24px] lg:text-[32px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] group-hover:text-[#0D7C66] transition-all duration-500 ease-out leading-[1.1]">
                  {req.subject}
                </h3>
              </div>

              <div className="lg:w-1/3 text-left lg:text-right flex flex-col justify-end">
                <p className="text-[14px] font-bold text-[#0A0A0A] dark:text-[#FAFAFA] mb-1">{req.department}</p>
                <p className="text-[14px] text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 mb-6">{req.date}</p>
                <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">{req.stage}</p>
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
}
