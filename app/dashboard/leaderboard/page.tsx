'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { useAuth } from '@/app/context/AuthContext';

interface DeptRow {
  dept: string;
  score: number;
  totalFiled: number;
  yielded: number;
}

const DEMO_DATA: DeptRow[] = [
  { dept: 'Ministry of Railways', score: 82, totalFiled: 45, yielded: 37 },
  { dept: 'National Highways', score: 65, totalFiled: 30, yielded: 20 },
  { dept: 'Central Board of Direct Taxes', score: 54, totalFiled: 22, yielded: 12 },
  { dept: 'Delhi Police', score: 41, totalFiled: 50, yielded: 20 },
  { dept: 'Municipal Corporation', score: 33, totalFiled: 80, yielded: 26 },
];

export default function LeaderboardPage() {
  const { isDemo } = useAuth();
  const [data, setData] = useState<DeptRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (isDemo) {
        setData(DEMO_DATA);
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

        const rows: DeptRow[] = Object.entries(deptMap).map(([dept, stats]) => ({
          dept,
          score: stats.total > 0 ? Math.round((stats.yielded / stats.total) * 100) : 0,
          totalFiled: stats.total,
          yielded: stats.yielded,
        })).sort((a, b) => b.score - a.score);

        setData(rows);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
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
        <div className="flex items-center gap-4 mb-8">
          <span className="w-2 h-2 bg-[#0D7C66] rounded-full animate-pulse shadow-[0_0_8px_#0D7C66]" />
          <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40">
            Live Network State
          </p>
        </div>
        <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-[var(--font-serif)] italic leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] mb-12">
          The Leaderboard.
        </h1>
        <p className="max-w-xl text-[18px] font-medium leading-relaxed text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
          Ranking of government departments based on real transparency metrics from RTI filings on the Pardarshi network.
        </p>
      </div>

      {/* Leaderboard */}
      <div>
        <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8 flex justify-between border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
          <span>Department</span>
          <span>Compliance Index</span>
        </div>

        {loading ? (
          <div className="space-y-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse py-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
                <div className="h-8 w-1/2 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10"></div>
              </div>
            ))}
          </div>
        ) : data.length === 0 ? (
          <div className="py-32 text-center">
            <p className="text-[clamp(1.5rem,3vw,2rem)] font-[var(--font-serif)] italic text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20">
              No department data yet. File RTIs to populate the leaderboard.
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {data.map((row, index) => (
              <div key={index} className="py-8 lg:py-12 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 last:border-0 hover:bg-[#0A0A0A]/[0.02] dark:hover:bg-[#FAFAFA]/5 transition-all duration-500 ease-out -mx-6 px-6 flex flex-col md:flex-row md:items-baseline justify-between gap-6 group">

                <div className="flex items-baseline gap-6 lg:gap-12">
                  <span className="text-[20px] lg:text-[28px] font-[var(--font-serif)] italic text-[#0A0A0A]/30 dark:text-[#FAFAFA]/30 w-12 text-right">
                    0{index + 1}.
                  </span>
                  <h3 className="text-[24px] lg:text-[40px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] group-hover:text-[#0D7C66] transition-all duration-500 ease-out leading-[1.1]">
                    {row.dept}
                  </h3>
                </div>

                <div className="flex flex-col items-start md:items-end justify-center pl-[4.5rem] md:pl-0">
                  <div className="text-[clamp(3rem,5vw,4.5rem)] font-bold tracking-tighter leading-none mb-2" style={{ color: row.score > 60 ? '#0D7C66' : row.score > 40 ? '#F59E0B' : '#E11D48' }}>
                    {row.score}<span className="text-[20px] text-inherit/50">/100</span>
                  </div>
                  <div className="text-[11px] font-mono tracking-widest text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 uppercase">
                    {row.totalFiled} FILED · {row.yielded} YIELDED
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
