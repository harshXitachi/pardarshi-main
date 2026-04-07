"use client";

import { motion } from "motion/react";
import { ArrowUpRight, ShieldCheck, Activity } from "lucide-react";

const tableData = [
  { dept: "Ministry of Railways", score: 82, time: "21 days", trend: "up" },
  { dept: "National Highways", score: 65, time: "28 days", trend: "up" },
  { dept: "Central Board of Direct Taxes", score: 54, time: "35 days", trend: "down" },
  { dept: "Delhi Police", score: 41, time: "44 days", trend: "down" },
  { dept: "Municipal Corporation", score: 33, time: "47 days", trend: "down" },
];

export default function Leaderboard() {
  return (
    <section className="py-32 lg:py-48 bg-white overflow-hidden relative">
      <div className="container mx-auto px-6 md:px-12 lg:px-24">

        <div className="flex flex-col md:flex-row gap-16 lg:gap-24 items-start">

          <div className="md:w-1/3 flex flex-col z-10 sticky top-32">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-semibold tracking-tight text-zinc-900 leading-[1.1] mb-8">
                Government transparency, <span className="text-zinc-400 font-normal italic">visualized.</span>
              </h2>
              <p className="text-xl text-zinc-500 leading-relaxed mb-10">
                A live data feed of institutional responsiveness based on thousands of tracked RTI requests.
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-[#FAFAF8] border border-black/[0.04] rounded-2xl p-6">
                  <Activity className="w-5 h-5 text-zinc-400 mb-4" />
                  <div className="text-3xl font-semibold text-zinc-900 tracking-tight">34d</div>
                  <div className="text-sm text-zinc-500 mt-1">Avg Nat. Response</div>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-white">
                  <ShieldCheck className="w-5 h-5 text-zinc-400 mb-4" />
                  <div className="text-3xl font-semibold tracking-tight">41%</div>
                  <div className="text-sm text-zinc-400 mt-1">First Appeal Success</div>
                </div>
              </div>
            </motion.div>
          </div>

          <div className="md:w-2/3 w-full z-10">
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-[24px] border border-black/[0.06] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden relative"
            >
              {/* Header */}
              <div className="px-8 py-6 border-b border-zinc-100 flex justify-between items-center bg-[#FAFAFA]">
                <div>
                  <h3 className="text-lg font-semibold text-zinc-900">Live Transparency Leaderboard</h3>
                  <p className="text-sm text-zinc-500 mt-1 uppercase tracking-wider font-medium text-[11px]">Updated 2 hours ago</p>
                </div>
                <div className="px-3 py-1 bg-green-50 text-green-600 rounded-full text-xs font-semibold uppercase tracking-widest flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div> Live
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-100 text-xs uppercase tracking-widest text-zinc-400 bg-white">
                      <th className="px-8 py-5 font-medium w-1/2">Department</th>
                      <th className="px-8 py-5 font-medium">Clearance Score</th>
                      <th className="px-8 py-5 font-medium">Avg Response</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-50">
                    {tableData.map((row, index) => (
                      <tr
                        key={index}
                        className="group hover:bg-zinc-50/50 transition-colors"
                      >
                        <td className="px-8 py-5">
                          <div className="font-medium text-zinc-900 group-hover:text-black transition-colors">{row.dept}</div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-12 text-sm font-semibold text-zinc-900">{row.score}</div>
                            <div className="flex-1 h-2 max-w-[80px] bg-zinc-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-1000 ${row.score > 60 ? 'bg-zinc-900' : row.score > 40 ? 'bg-zinc-400' : 'bg-red-400'}`}
                                style={{ width: `${row.score}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2 text-sm font-medium text-zinc-600">
                            {row.time}
                            {row.trend === "up" ? (
                              <ArrowUpRight className="w-3 h-3 text-green-500" />
                            ) : (
                              <ArrowUpRight className="w-3 h-3 text-red-500 rotate-90" />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </motion.div>
          </div>

        </div>
      </div>
    </section>
  );
}
