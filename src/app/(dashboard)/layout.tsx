'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Navbar from '@/components/layout/Navbar';
import { useFinance } from '@/context/FinanceContext';
import ThemeInitializer from '@/components/layout/ThemeInitializer';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { state } = useFinance();
  const { sidebarCollapsed } = state.preferences;
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <ThemeInitializer />
      <div className="flex h-screen overflow-hidden bg-background">
        <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
        <div
          className={`flex-1 flex flex-col min-w-0 overflow-hidden transition-[margin] duration-200 ease-in-out ${
            sidebarCollapsed ? 'lg:ml-[64px]' : 'lg:ml-[240px]'
          }`}
        >
          <Navbar onMobileMenuToggle={() => setMobileOpen(true)} />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
