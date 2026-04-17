/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CheckCircle2, AlertCircle, Lightbulb, Check, PlusCircle, Waves } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface HomeScreenProps {
  onQuickReport: () => void;
}

export default function HomeScreen({ onQuickReport }: HomeScreenProps) {
  const [reportCount, setReportCount] = useState(0);

  useEffect(() => {
    const q = query(collection(db, 'reports'), where('status', '==', 'pending'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setReportCount(snapshot.size);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="space-y-8 pb-32">
      {/* Priority Bar: Status Section */}
      <section className="space-y-4">
        <div className="bg-white dark:bg-surface-container rounded-[2rem] p-6 shadow-sm overflow-hidden relative border-none">
          <div className="flex flex-col gap-1">
            <span className="text-on-surface-variant font-medium tracking-wide text-sm underline decoration-primary/20 underline-offset-4">Current Location</span>
            <h2 className="text-2xl font-bold tracking-tight">Kanyama, Lusaka</h2>
          </div>
          
          <div className={`mt-6 flex items-center justify-between p-6 rounded-3xl relative overflow-hidden transition-colors ${reportCount > 5 ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container'}`}>
             {/* Subtle pattern or texture could go here */}
            <div className="flex flex-col relative z-10">
              <span className="text-4xl font-black tracking-tight italic uppercase">{reportCount > 5 ? 'Alert' : 'Safe'}</span>
              <p className="opacity-80 font-semibold mt-1 max-w-[200px] leading-tight text-sm">
                {reportCount > 5 ? `${reportCount} active reports in your area.` : 'Water quality meets safety standards'}
              </p>
            </div>
            <div className="bg-white/40 backdrop-blur-md p-4 rounded-full relative z-10">
              {reportCount > 5 ? <AlertCircle className="w-10 h-10" /> : <CheckCircle2 className="w-10 h-10" />}
            </div>
          </div>
            {/* Background design element */}
            <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-on-secondary-container/5 rounded-full" />
          
          <div className="mt-4 flex items-center gap-2 px-1">
            <Check className="text-secondary w-4 h-4" />
            <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Last Updated: 14:30 Today</span>
          </div>
        </div>
      </section>

      {/* Recent Local Updates */}
      <section className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h3 className="text-xl font-extrabold">Recent Local Updates</h3>
          <button className="text-primary font-bold text-sm">View All</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: Alert */}
          <motion.div 
            whileHover={{ scale: 0.98 }}
            className="bg-white dark:bg-surface-container p-5 rounded-[2rem] flex flex-col justify-between h-48 shadow-sm"
          >
            <div className="flex justify-between items-start">
              <div className="bg-tertiary-container/10 p-3 rounded-2xl">
                <AlertCircle className="text-tertiary w-6 h-6" />
              </div>
              <span className="bg-surface-container-high px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Alert</span>
            </div>
            <div>
              <h4 className="font-bold text-lg leading-tight mb-1">Infrastructure Maintenance</h4>
              <p className="text-sm text-on-surface-variant line-clamp-2">Temporary pressure drop expected in Sector 4 starting 6 PM tonight.</p>
            </div>
          </motion.div>

          {/* Card 2: Tip */}
          <motion.div 
            whileHover={{ scale: 0.98 }}
            className="bg-white dark:bg-surface-container p-5 rounded-[2rem] flex flex-col justify-between h-48 shadow-sm"
          >
            <div className="flex justify-between items-start">
              <div className="bg-primary-container/10 p-3 rounded-2xl">
                <Lightbulb className="text-primary w-6 h-6" />
              </div>
              <span className="bg-surface-container-high px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Tips</span>
            </div>
            <div>
              <h4 className="font-bold text-lg leading-tight mb-1">Filtration Advice</h4>
              <p className="text-sm text-on-surface-variant line-clamp-2">Always use certified ceramic filters for additional residential protection.</p>
            </div>
          </motion.div>

          {/* Large Featured Update */}
          <div className="md:col-span-2 bg-primary-container text-white p-6 rounded-[2rem] relative overflow-hidden shadow-xl shadow-primary/10">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 className="text-white w-4 h-4" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90">Official Community News</span>
              </div>
              <h4 className="text-2xl font-bold leading-tight mb-2 max-w-[280px]">New Community Well Opened</h4>
              <p className="text-white/80 text-sm mb-6 max-w-[320px]">Official testing confirms 100% purity for the newly installed borehole in Block C.</p>
              <button className="bg-white text-primary px-8 py-3 rounded-2xl font-extrabold text-sm transition-transform active:scale-95">Learn More</button>
            </div>
            {/* Background design element */}
            <div className="absolute -right-8 -bottom-8 opacity-10">
               <div className="w-48 h-48 rounded-full border-[1.5rem] border-white" />
            </div>
          </div>
        </div>
      </section>

      {/* Quick Report Section */}
      <section className="pt-4 px-1">
        <button 
          onClick={onQuickReport}
          className="w-full bg-primary-container text-white p-8 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 shadow-xl shadow-primary/20 active:scale-[0.97] transition-all group"
        >
          <div className="bg-white/20 p-5 rounded-full group-hover:scale-110 transition-transform">
            <PlusCircle className="w-10 h-10" />
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-black italic">Quick Report</h3>
            <p className="text-white/80 font-medium mt-1">Found an issue? Tell us instantly.</p>
          </div>
        </button>
      </section>
    </div>
  );
}
