'use client';

import { useEffect, useState } from 'react';
import DailyRateModal from './daily-rate-modal';

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return (
    <main className="lg:ml-64 min-h-screen">
      <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between">
          <div className="pl-12 lg:pl-0">
            <h2 className="font-display text-lg font-bold text-gray-900">🔥 Pork Addictions</h2>
          </div>
          <DailyRateModal />
        </div>
      </div>
      <div className="p-4 sm:p-6 lg:p-8">{children}</div>
    </main>
  );
}
