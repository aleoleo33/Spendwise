'use client';

import React, { useEffect, useState } from 'react';
import { Menu, Sun, Moon, Search } from 'lucide-react';
import { useFinance } from '@/context/FinanceContext';

interface NavbarProps {
  onMobileMenuToggle?: () => void;
  /** The screen's own name, shown on a phone where the sidebar has folded away. */
  screenName?: string;
}

export default function Navbar({ onMobileMenuToggle, screenName }: NavbarProps) {
  const { state, dispatch } = useFinance();
  const { theme } = state.preferences;
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const toggleTheme = () => {
    dispatch({
      type: 'UPDATE_PREFERENCES',
      payload: { theme: theme === 'dark' ? 'light' : 'dark' },
    });
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6">
      <button
        onClick={onMobileMenuToggle}
        className="-ml-1 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        aria-label="Buka navigasi"
      >
        <Menu size={18} strokeWidth={1.5} />
      </button>

      <p className="truncate text-sm font-medium text-foreground lg:hidden">{screenName}</p>

      <div className="hidden min-w-0 flex-1 items-center gap-2 lg:flex">
        <Search size={15} strokeWidth={1.5} className="shrink-0 text-muted-foreground" />
        <p className="truncate text-sm text-muted-foreground">
          {state.transactions.length} transaksi tercatat di {state.accounts.length} rekening
        </p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="num hidden rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground sm:inline">
          {state.preferences.currency}
        </span>
        <button
          onClick={toggleTheme}
          className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={theme === 'dark' ? 'Beralih ke tema terang' : 'Beralih ke tema gelap'}
        >
          {mounted ? (
            theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />
          ) : (
            <span className="block size-4" />
          )}
        </button>
      </div>
    </header>
  );
}
