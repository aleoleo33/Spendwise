'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import StatCard from '@/components/ui/StatCard';
import HeroCard from '@/components/dashboard/HeroCard';
import InsightCards from '@/components/dashboard/InsightCards';
import CashFlowChart from '@/components/charts/CashFlowChart';
import SpendingDonutChart from '@/components/charts/SpendingDonutChart';
import WeeklyHeatmap from '@/components/charts/WeeklyHeatmap';
import TransactionTable from '@/components/transactions/TransactionTable';
import TransactionForm from '@/components/transactions/TransactionForm';
import Link from 'next/link';
import type { Transaction } from '@/types';

export default function DashboardPage() {
  const { totalBalance, monthlyIncome, monthlyExpenses, savingsRate, netWorth } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const openAdd = () => { setEditingTx(null); setShowForm(true); };
  const openEdit = (tx: Transaction) => { setEditingTx(tx); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditingTx(null); };

  const savedAmount = monthlyIncome - monthlyExpenses;

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      {/* Overview Title Row */}
      <HeroCard
        savedAmount={savedAmount}
        savingsRate={savingsRate}
        onAddTransaction={openAdd}
      />

      {/* KPI Row (Type-led, No icon chips) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard
          title="Net Worth"
          value={formatCurrency(netWorth)}
          change={12}
          changeLabel="vs last quarter"
          isLeading={true}
        />
        <StatCard
          title="Monthly Income"
          value={formatCurrency(monthlyIncome)}
          change={5}
          changeLabel="regular & freelance"
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(monthlyExpenses)}
          change={-3}
          changeLabel="vs last month"
          polarity="inverted"
        />
        <StatCard
          title="Net Monthly Savings"
          value={formatCurrency(savedAmount)}
          change={savingsRate > 20 ? savingsRate : -savingsRate}
          changeLabel={`${savingsRate}% retention`}
        />
        <StatCard
          title="Liquid Balance"
          value={formatCurrency(totalBalance)}
          change={8}
          changeLabel="4 linked accounts"
        />
      </div>

      {/* Primary Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2">
          <CashFlowChart />
        </div>
        <div>
          <SpendingDonutChart />
        </div>
      </div>

      {/* Activity Heatmap + Findings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <WeeklyHeatmap />
        <InsightCards />
      </div>

      {/* Ledger Table Section */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground">
              Recent Transactions
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Latest postings across current accounts and cards
            </p>
          </div>
          <Link
            href="/transactions"
            className="text-xs font-medium text-foreground hover:underline"
          >
            View all ledger records →
          </Link>
        </div>
        <TransactionTable onEdit={openEdit} limit={7} />
      </div>

      {/* Add / Edit Transaction Modal */}
      {showForm && <TransactionForm transaction={editingTx} onClose={closeForm} />}
    </div>
  );
}
