'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import { formatCurrency } from '@/lib/constants';

interface HeroCardProps {
  savedAmount: number;
  savingsRate: number;
  onAddTransaction: () => void;
}

export default function HeroCard({ savedAmount, savingsRate, onAddTransaction }: HeroCardProps) {
  const now = new Date();
  const monthName = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          Financial Overview
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
          {monthName} · Net savings at{' '}
          <span className="font-semibold text-foreground">{savingsRate}%</span>{' '}
          of monthly income ({formatCurrency(savedAmount)} net retained).
        </p>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onAddTransaction}
          className="btn btn-primary text-xs sm:text-sm py-2 px-3.5"
        >
          <Plus size={15} />
          Add Transaction
        </button>
      </div>
    </div>
  );
}
