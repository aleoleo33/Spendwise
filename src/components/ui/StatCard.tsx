'use client';

import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  change?: number;
  changeLabel?: string;
  isLeading?: boolean;
  polarity?: 'normal' | 'inverted'; // for expenses, positive change is bad
}

export default function StatCard({
  title,
  value,
  change,
  changeLabel,
  isLeading = false,
  polarity = 'normal',
}: StatCardProps) {
  const isUp = (change ?? 0) > 0;
  const isGood = polarity === 'normal' ? isUp : !isUp;
  const isZero = change === 0;

  return (
    <div className="card p-4 flex flex-col justify-between">
      <div>
        <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1.5">{title}</p>
        <p
          className={`font-bold tracking-tight text-foreground tabular-nums ${
            isLeading ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {value}
        </p>
      </div>

      {(change !== undefined || changeLabel) && (
        <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-border/60 text-xs">
          {change !== undefined && (
            <span
              className={`inline-flex items-center gap-0.5 font-medium tabular-nums text-xs ${
                isZero
                  ? 'text-muted-foreground'
                  : isGood
                  ? 'text-success'
                  : 'text-destructive'
              }`}
            >
              {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {isUp ? '+' : ''}
              {change}%
            </span>
          )}
          {changeLabel && (
            <span className="text-xs text-muted-foreground truncate">{changeLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
