'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, BarChart3, ArrowLeftRight, PieChart, Target,
  Calendar, CreditCard, Wallet, Settings, ChevronDown, X,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { NAV_ITEMS, NAV_GROUPS } from '@/lib/constants';

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard, BarChart3, ArrowLeftRight, PieChart, Target,
  Calendar, CreditCard, Wallet, Settings,
};

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

/** The mark: a ledger rule with a heavier one, drawn for this product. */
function SpendWiseMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <rect x="3.25" y="2.75" width="17.5" height="18.5" rx="2.5" fill="none" stroke="var(--foreground)" strokeWidth="1.6" />
      <path d="M7.25 8h9.5" stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7.25 12h6" stroke="var(--chart-1)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7.25 16h9.5" stroke="var(--foreground)" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />
    </svg>
  );
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const { state } = useFinance();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const nav = (
    <>
      {/* Product and scope */}
      <div className="flex items-center gap-2.5 px-3 pb-3 pt-4">
        <SpendWiseMark />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">SpendWise</p>
          <p className="truncate text-xs text-muted-foreground">Rian Pratama</p>
        </div>
        <button
          onClick={onMobileClose}
          className="ml-auto rounded p-1 text-muted-foreground hover:text-foreground lg:hidden"
          aria-label="Tutup menu"
        >
          <X size={16} />
        </button>
      </div>

      {/* Workspace switcher */}
      <button
        className="mx-2 mb-4 flex items-center gap-2 rounded-md border border-sidebar-border bg-card px-2.5 py-2 text-left transition-colors hover:bg-sidebar-hover"
        aria-label="Ganti ruang kerja"
      >
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--chart-1)] text-[11px] font-semibold text-white">
          RP
        </span>
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
          Pribadi · Jakarta
        </span>
        <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
      </button>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2 pb-2">
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.id}>
            {gi > 0 && <div className="h-4" />}
            <p className="px-2.5 pb-1.5 text-xs text-muted-foreground">{group.label}</p>
            <ul className="flex flex-col gap-0.5">
              {NAV_ITEMS.filter((item) => item.group === group.id).map((item) => {
                const Icon = ICON_MAP[item.icon];
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => onMobileClose?.()}
                      aria-current={active ? 'page' : undefined}
                      className={`flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${
                        active
                          ? 'bg-sidebar-active font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-sidebar-hover hover:text-foreground'
                      }`}
                    >
                      <Icon size={16} strokeWidth={1.5} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Utilities and the user row */}
      <div className="border-t border-sidebar-border px-2 py-3">
        <Link
          href="/settings"
          onClick={() => onMobileClose?.()}
          aria-current={isActive('/settings') ? 'page' : undefined}
          className={`flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors ${
            isActive('/settings')
              ? 'bg-sidebar-active font-medium text-foreground'
              : 'text-muted-foreground hover:bg-sidebar-hover hover:text-foreground'
          }`}
        >
          <Settings size={16} strokeWidth={1.5} className="shrink-0" />
          <span className="truncate">Pengaturan</span>
        </Link>
        <div className="mt-2 flex items-center gap-2.5 px-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">
            RP
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-medium text-foreground">Rian Pratama</p>
            <p className="truncate text-xs text-muted-foreground">{state.preferences.currency}</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* On a phone the sidebar is a full-screen sheet; on a desktop it is a column. */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] flex-col border-r border-sidebar-border bg-sidebar-bg transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? 'flex translate-x-0' : 'hidden -translate-x-full lg:flex'
        }`}
      >
        {nav}
      </aside>
    </>
  );
}
