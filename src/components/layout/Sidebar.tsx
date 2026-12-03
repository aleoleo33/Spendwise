'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BarChart3,
  ArrowLeftRight,
  Wallet,
  PieChart,
  Target,
  CreditCard,
  Calendar,
  Settings,
  ChevronLeft,
  X
} from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';
import { NAV_ITEMS } from '@/lib/constants';

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard,
  BarChart3,
  ArrowLeftRight,
  Wallet,
  PieChart,
  Target,
  CreditCard,
  Calendar,
  Settings,
};

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const { state, dispatch } = useFinance();
  const { sidebarCollapsed } = state.preferences;

  const toggleSidebar = () => {
    dispatch({
      type: 'UPDATE_PREFERENCES',
      payload: { sidebarCollapsed: !sidebarCollapsed },
    });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 bg-sidebar-bg border-r border-sidebar-border z-40 flex flex-col transition-[width,transform] duration-200 ease-in-out ${
          /* Mobile drawer state */
          mobileOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full lg:translate-x-0'
        } ${
          /* Desktop collapsed state */
          sidebarCollapsed ? 'lg:w-[64px]' : 'lg:w-[240px]'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-sidebar-border shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {/* Crisp Geometric Mark */}
            <div className="w-7 h-7 rounded-sm bg-foreground text-background flex items-center justify-center font-bold text-xs tracking-tighter shrink-0 select-none">
              SW
            </div>
            {(!sidebarCollapsed || mobileOpen) && (
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-sm font-semibold text-foreground tracking-tight truncate">SpendWise</span>
                <span className="text-[10px] text-muted-foreground truncate">Personal Vault</span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex p-1.5 rounded hover:bg-sidebar-hover text-muted-foreground hover:text-foreground transition-colors"
            aria-label="Toggle Sidebar"
          >
            <ChevronLeft size={16} className={`transition-transform duration-200 ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>

          {/* Mobile Close Button */}
          {mobileOpen && (
            <button
              onClick={onMobileClose}
              className="lg:hidden p-1.5 rounded hover:bg-sidebar-hover text-muted-foreground"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onMobileClose?.()}
                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-sidebar-active text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-sidebar-hover hover:text-foreground'
                } ${sidebarCollapsed && !mobileOpen ? 'justify-center px-0' : ''}`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon size={16} className={isActive ? 'text-foreground' : 'text-muted-foreground'} />
                {(!sidebarCollapsed || mobileOpen) && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User Profile */}
        <div className="p-3 border-t border-sidebar-border shrink-0">
          <div className={`flex items-center gap-2.5 ${sidebarCollapsed && !mobileOpen ? 'justify-center' : ''}`}>
            <div className="w-8 h-8 rounded-full bg-secondary text-foreground text-xs font-semibold flex items-center justify-center shrink-0 border border-border">
              RP
            </div>
            {(!sidebarCollapsed || mobileOpen) && (
              <div className="overflow-hidden min-w-0">
                <p className="text-xs font-medium text-foreground truncate">Rian Pratama</p>
                <p className="text-[11px] text-muted-foreground truncate">rian.pratama@spendwise.id</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
