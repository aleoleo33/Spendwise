'use client';

import React, { useEffect, useState } from 'react';
import { Menu, Search, Sun, Moon } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';

interface NavbarProps {
  onMobileMenuToggle?: () => void;
}

export default function Navbar({ onMobileMenuToggle }: NavbarProps) {
  const { state, dispatch } = useFinance();
  const { theme } = state.preferences;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const root = document.documentElement;
    if (
      theme === 'dark' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    dispatch({
      type: 'UPDATE_PREFERENCES',
      payload: { theme: newTheme },
    });
  };

  return (
    <header className="h-14 bg-card border-b border-border flex items-center justify-between px-4 sm:px-6 sticky top-0 z-30 shrink-0">
      <div className="flex items-center gap-3">
        {/* Mobile menu button */}
        <button
          onClick={onMobileMenuToggle}
          className="lg:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        {/* Quick Search */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 bg-background rounded-md border border-border text-muted-foreground w-64 md:w-80">
          <Search size={14} />
          <span className="text-xs">Search transactions or tags...</span>
          <span className="ml-auto text-[10px] px-1 py-0.5 rounded bg-muted border border-border">Ctrl K</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Currency badge */}
        <span className="text-xs font-medium text-muted-foreground px-2 py-1 rounded bg-secondary">
          IDR (Rp)
        </span>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Toggle visual theme"
        >
          {mounted ? (
            theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />
          ) : (
            <div className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
}
