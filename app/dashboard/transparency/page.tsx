'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';

interface DeptStat {
  name: string;
  total: number;
  yielded: number;
  rate: number;
}

export default function TransparencyData() {
  const { isDemo } = useAuth();
  const [deptStats, setDeptStats] = useState<DeptStat[]>([]);
  const [totalRTIs, setTotalRTIs] = useState(0);
  const [avgYield, setAvgYield] = useState(0);
  const [loading, setLoading] = useState(true);

  const DEMO_STATS: DeptStat[] = [
    { name: 'Municipal', total: 120, yielded: 48, rate: 60 },
    { name: 'Police', total: 95, yielded: 46, rate: 52 },
    { name: 'Health', total: 75, yielded: 49, rate: 35 },
    { name: 'Education', total: 60, yielded: 45, rate: 25 },
    { name: 'Railways', total: 40, yielded: 35, rate: 12 },
  ];

  useEffect(() => {
    const fetchData = async () => {
      if (isDemo) {
        setDeptStats(DEMO_STATS);
        setTotalRTIs(390);
        setAvgYield(75);
        setLoading(false);
        return;
      }
      try {
        const snapshot = await getDocs(collection(db, 'rti_requests'));
        const deptMap: Record<string, { total: number; yielded: number }> = {};

        snapshot.docs.forEach(doc => {
          const d = doc.data();
          const dept = d.department || 'Unknown';
          if (!deptMap[dept]) deptMap[dept] = { total: 0, yielded: 0 };
          deptMap[dept].total++;
          if (d.status === 'Yield') deptMap[dept].yielded++;
        });

        const stats: DeptStat[] = Object.entries(deptMap).map(([name, data]) => ({
          name,
          total: data.total,
          yielded: data.yielded,
          rate: data.total > 0 ? Math.round(((data.total - data.yielded) / data.total) * 100) : 0,
        })).sort((a, b) => b.rate - a.rate);

        const total = snapshot.docs.length;
        const totalYielded = snapshot.docs.filter(d => d.data().status === 'Yield').length;

        setDeptStats(stats);
        setTotalRTIs(total);
        setAvgYield(total > 0 ? Math.round((totalYielded / total) * 100) : 0);
      } catch (error) {
        console.error('Error fetching transparency stats:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isDemo]);

  return (
    <div className="px-6 lg:px-12 max-w-[1400px] mx-auto py-24">

      {/* Magazine Header */}
      <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-16 mb-16">
        <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8">
          Macro Analysis
        </p>
        <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-bold tracking-[-0.05em] leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-12">
          <span className="font-[var(--font-serif)] italic font-light">Transparency</span> Data.
        </h1>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-24 mb-24">
        {/* Typographic Stats */}
        <div className="lg:w-1/2 flex flex-col justify-center">
          <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-12 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
            Network Metrics
          </div>
          <div className="mb-16">
            <div className="text-[clamp(5rem,10vw,8rem)] font-bold tracking-tighter leading-none text-[#0A0A0A] dark:text-[#FAFAFA]">
              {loading ? '—' : totalRTIs}
            </div>
            <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 mt-4">
              Total RTI requests filed across the entire Pardarshi network.
            </p>
          </div>
          <div>
            <div className="text-[clamp(5rem,10vw,8rem)] font-bold tracking-tighter leading-none text-[#0D7C66]">
              {loading ? '—' : avgYield}<span className="text-[clamp(2rem,4vw,3rem)] tracking-normal">%</span>
            </div>
            <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60 mt-4">
              Overall yield rate — the percentage of RTIs that received a successful response.
            </p>
          </div>
        </div>

        {/* Department Breakdown */}
        <div className="lg:w-1/2">
          <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-12 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
            Pending Rate by Department
          </div>
          {loading ? (
            <div className="space-y-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse">
                  <div className="h-5 w-32 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10 mb-3"></div>
                  <div className="h-1 w-full rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10"></div>
                </div>
              ))}
            </div>
          ) : deptStats.length === 0 ? (
            <p className="text-[18px] font-[var(--font-serif)] italic text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 py-12">
              No department data yet. File RTIs to generate transparency metrics.
            </p>
          ) : (
            <div className="flex flex-col gap-8">
              {deptStats.map((dept, i) => (
                <div key={i} className="group">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-[18px] lg:text-[24px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] group-hover:text-rose-600 transition-all duration-500 ease-out">
                      {dept.name}
                    </span>
                    <span className="text-[14px] font-mono tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">
                      {dept.rate}% pending · {dept.total} filed
                    </span>
                  </div>
                  <div className="w-full h-1 bg-[#0A0A0A]/5 dark:bg-[#FAFAFA]/5">
                    <div
                      className="h-full bg-rose-600 transition-all duration-1000 ease-out"
                      style={{ width: `${dept.rate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
