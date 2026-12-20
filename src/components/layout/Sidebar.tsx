'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, BarChart3, ArrowLeftRight, PieChart, Target,
  Calendar, CreditCard, Wallet, Settings, ChevronDown, X, LogOut,
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { NAV_ITEMS, NAV_GROUPS } from '@/lib/constants';
import { signOut, useSession } from '@/lib/auth-client';
import { LogoMark } from '@/components/layout/LogoMark';

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard, BarChart3, ArrowLeftRight, PieChart, Target,
  Calendar, CreditCard, Wallet, Settings,
};

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { state } = useFinance();
  const { data: session } = useSession();
  const displayName = session?.user.name || 'Pengguna';
  const email = session?.user.email || state.preferences.currency;
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    router.replace('/login');
    router.refresh();
  };

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href);

  const nav = (
    <>
      {/* Product and scope */}
      <div className="flex items-center gap-2.5 px-3 pb-3 pt-4">
        <LogoMark size={36} />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold tracking-tight text-foreground">SpendWise</p>
          <p className="truncate text-xs text-muted-foreground">{displayName}</p>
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
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--chart-1)] text-[10px] font-semibold text-white">
          {initials || 'SW'}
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
                      className={`flex h-9 items-center gap-2.5 rounded-full px-3 text-sm transition-colors ${
                        active
                          ? 'bg-foreground font-semibold text-background'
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
          className={`flex h-9 items-center gap-2.5 rounded-full px-3 text-sm transition-colors ${
            isActive('/settings')
              ? 'bg-foreground font-semibold text-background'
              : 'text-muted-foreground hover:bg-sidebar-hover hover:text-foreground'
          }`}
        >
          <Settings size={16} strokeWidth={1.5} className="shrink-0" />
          <span className="truncate">Pengaturan</span>
        </Link>
        <div className="mt-2 flex items-center gap-2.5 px-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">
            {initials || 'SW'}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-xs font-medium text-foreground">{displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-sidebar-hover hover:text-destructive"
            aria-label="Keluar dari akun"
            title="Keluar"
          >
            <LogOut size={15} strokeWidth={1.6} />
          </button>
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
