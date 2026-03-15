'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, getDocs, limit, Timestamp } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

interface FeedItem {
  id: string;
  title: string;
  action: string;
  color: string;
}

export default function Dashboard() {
  const { user, isDemo } = useAuth();
  const [activeCount, setActiveCount] = useState(0);
  const [yieldCount, setYieldCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  const DEMO_FEED: FeedItem[] = [
    { id: 'RTI-492', title: 'Data Extracted: Municipal Corp Road Funds', action: 'Success', color: 'text-[#0D7C66]' },
    { id: 'RTI-493', title: 'Proxy Signature Attached & Dispatched', action: 'Transit', color: 'text-[#0A0A0A] dark:text-[#FAFAFA]' },
    { id: 'RTI-481', title: 'Draft Compiled (Water Quality Reports)', action: 'Ready', color: 'text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40' },
    { id: 'RTI-470', title: 'First Appeal Escalation: Police HQ', action: 'Breach', color: 'text-rose-600' },
  ];

  useEffect(() => {
    const fetchData = async () => {
      if (isDemo) {
        setActiveCount(12);
        setYieldCount(84);
        setTotalCount(27);
        setFeed(DEMO_FEED);
        setLoading(false);
        return;
      }
      if (!user) { setLoading(false); return; }

      try {
        const q = query(
          collection(db, 'rti_requests'),
          where('userId', '==', user.id),
          orderBy('createdAt', 'desc'),
          limit(10)
        );
        const snapshot = await getDocs(q);
        let active = 0, yielded = 0;
        const feedItems: FeedItem[] = [];

        snapshot.docs.forEach(doc => {
          const d = doc.data();
          if (d.status === 'Active' || d.status === 'SLA Risk') active++;
          if (d.status === 'Yield') yielded++;

          const statusMap: Record<string, { action: string; color: string }> = {
            'Active': { action: 'Transit', color: 'text-[#0A0A0A] dark:text-[#FAFAFA]' },
            'Yield': { action: 'Success', color: 'text-[#0D7C66]' },
            'SLA Risk': { action: 'Breach', color: 'text-rose-600' },
            'Draft': { action: 'Ready', color: 'text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40' },
          };
          const mapped = statusMap[d.status] || statusMap['Active'];

          feedItems.push({
            id: doc.id.slice(0, 8).toUpperCase(),
            title: (d.query || '').slice(0, 60) + ((d.query || '').length > 60 ? '...' : ''),
            action: mapped.action,
            color: mapped.color,
          });
        });

        const total = snapshot.docs.length;
        setActiveCount(active);
        setYieldCount(total > 0 ? Math.round((yielded / total) * 100) : 0);
        setTotalCount(total);
        setFeed(feedItems);
      } catch (error) {
        console.error('Error fetching overview data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, isDemo]);

  return (
    <div className="px-6 lg:px-12 max-w-[1600px] mx-auto">

      {/* Editorial Header */}
      <div className="border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-12 lg:pb-24 mb-12 lg:mb-24 mt-12">
        <p className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-8">
          System Overview
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-12">
          <h1 className="text-[clamp(3.5rem,8vw,7rem)] font-bold tracking-[-0.05em] leading-[0.9] text-[#0A0A0A] dark:text-[#FAFAFA] max-w-4xl">
            {loading ? (
              <span className="animate-pulse">Loading...</span>
            ) : (
              <>
                {activeCount} Active <span className="font-[var(--font-serif)] italic font-light">Operations.</span><br />
                {yieldCount}% <span className="font-[var(--font-serif)] italic font-light">Yield.</span>
              </>
            )}
          </h1>
          <div className="max-w-xs text-[15px] leading-relaxed text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
            {totalCount > 0
              ? `Your transparency network has ${totalCount} operations on record. ${activeCount} requests are currently in active processing.`
              : 'Your transparency network is empty. File your first RTI to begin.'}
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-24">

        {/* Left Column - Typography Data Vis */}
        <div className="lg:w-1/3 flex flex-col gap-16">
          <div>
            <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
              Active Operations
            </div>
            <div className="text-[clamp(4rem,6vw,5rem)] font-bold tracking-tighter leading-none mb-4 text-[#0A0A0A] dark:text-[#FAFAFA]">
              {activeCount}
            </div>
            <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
              Currently in pipeline.
            </p>
          </div>

          <div>
            <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-6 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 pb-4">
              Total Filed
            </div>
            <div className="text-[clamp(4rem,6vw,5rem)] font-bold tracking-tighter leading-none mb-4 text-[#0D7C66]">
              {totalCount}
            </div>
            <p className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/60 dark:text-[#FAFAFA]/60">
              Total RTIs on your network.
            </p>
          </div>
        </div>

        {/* Right Column - Live Feed */}
        <div className="lg:w-2/3">
          <div className="text-[11px] font-medium tracking-[0.25em] uppercase text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 mb-12 flex items-center justify-between">
            <span>Live Network Feed</span>
            <Link href="/dashboard/my-requests" className="hover:opacity-50 transition-opacity">Full Archive</Link>
          </div>

          <div className="group/feed">
            {loading ? (
              <div className="space-y-8">
                {[1, 2, 3].map(i => (
                  <div key={i} className="animate-pulse py-8 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10">
                    <div className="h-3 w-16 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10 mb-4"></div>
                    <div className="h-6 w-2/3 rounded bg-[#0A0A0A]/10 dark:bg-[#FAFAFA]/10"></div>
                  </div>
                ))}
              </div>
            ) : feed.length === 0 ? (
              <div className="py-24 text-center">
                <p className="text-[clamp(1.5rem,3vw,2rem)] font-[var(--font-serif)] italic text-[#0A0A0A]/20 dark:text-[#FAFAFA]/20">No activity yet.</p>
                <Link href="/dashboard/file-rti" className="text-[11px] font-bold uppercase tracking-widest border-b border-[#0A0A0A] dark:border-[#FAFAFA] pb-1 mt-6 inline-block hover:opacity-50 transition-opacity text-[#0A0A0A] dark:text-[#FAFAFA]">
                  File your first RTI →
                </Link>
              </div>
            ) : (
              feed.map((item, i) => (
                <div key={i} className="py-8 lg:py-12 border-b border-[#0A0A0A]/10 dark:border-[#FAFAFA]/10 last:border-0 hover:bg-[#0A0A0A]/[0.02] dark:hover:bg-[#FAFAFA]/5 transition-all duration-500 ease-out -mx-6 px-6 cursor-pointer group/item">
                  <div className="flex flex-col md:flex-row md:items-baseline justify-between gap-4">
                    <div className="flex items-center gap-6">
                      <span className={`text-[11px] font-mono tracking-widest ${item.color}`}>{item.action}</span>
                      <h3 className="text-[20px] lg:text-[28px] font-bold tracking-tight text-[#0A0A0A] dark:text-[#FAFAFA] group-hover/item:text-[#0D7C66] transition-all duration-500 ease-out">
                        {item.title}
                      </h3>
                    </div>
                    <span className="text-[14px] font-[var(--font-serif)] italic text-[#0A0A0A]/40 dark:text-[#FAFAFA]/40 text-right">
                      {item.id}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
