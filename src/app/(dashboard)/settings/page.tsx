'use client';

import React from 'react';
import { useFinance } from '@/context/FinanceContext';
import { Sun, Moon, Monitor, Trash2 } from 'lucide-react';

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

export default function SettingsPage() {
  const { state, dispatch } = useFinance();
  const { theme, currency, dateFormat } = state.preferences;

  const set = (payload: Partial<typeof state.preferences>) =>
    dispatch({ type: 'UPDATE_PREFERENCES', payload });

  const clearData = () => {
    if (confirm('Reset all ledger data to initial defaults? This cannot be undone.')) {
      localStorage.removeItem('spendwise-data');
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6 max-w-[800px]">
      <div className="pb-2 border-b border-border">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Preferences and workspace configuration</p>
      </div>

      {/* Theme */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">Appearance</h2>
        <p className="text-xs text-muted-foreground mb-4">Select visual interface mode</p>
        <div className="grid grid-cols-3 gap-3">
          {THEMES.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => set({ theme: value })}
              className={`flex flex-col items-center gap-2 p-3.5 rounded border transition-colors ${
                theme === value
                  ? 'border-foreground bg-secondary text-foreground font-medium'
                  : 'border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Icon size={20} className={theme === value ? 'text-foreground' : 'text-muted-foreground'} />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Currency */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">Base Currency</h2>
        <p className="text-xs text-muted-foreground mb-4">Currency code applied across ledger totals</p>
        <div className="flex gap-2 flex-wrap">
          {['IDR', 'USD', 'EUR', 'SGD', 'MYR'].map((c) => (
            <button
              key={c}
              onClick={() => set({ currency: c })}
              className={`btn px-4 py-1.5 text-xs ${currency === c ? 'btn-primary' : 'btn-secondary'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Date Format */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">Date Representation</h2>
        <p className="text-xs text-muted-foreground mb-4">Format used for ledger timestamps</p>
        <div className="flex gap-2 flex-wrap">
          {['dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'].map((f) => (
            <button
              key={f}
              onClick={() => set({ dateFormat: f })}
              className={`btn px-4 py-1.5 text-xs tabular-nums ${dateFormat === f ? 'btn-primary' : 'btn-secondary'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Data Management */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">Data Storage</h2>
        <p className="text-xs text-muted-foreground mb-4">All transactions and budgets are stored in browser local storage</p>
        <div>
          <button onClick={clearData} className="btn btn-secondary text-destructive hover:bg-destructive/10 border-destructive/30 gap-1.5">
            <Trash2 size={14} /> Reset Ledger to Defaults
          </button>
        </div>
      </div>

      {/* About */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-foreground mb-1">SpendWise Ledger</h2>
        <p className="text-xs text-muted-foreground">Version 1.2 · Designed with Tasteskill v2 Achromatic Ledger</p>
      </div>
    </div>
  );
}
