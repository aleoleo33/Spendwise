'use client';

import React, { createContext, useContext, useReducer, useEffect, useCallback, useMemo } from 'react';
import type {
  FinanceState, Transaction, Account, Budget, SavingsGoal, Subscription, UserPreferences,
} from '@/types';
import {
  monthlySeries, categorySpend, upcoming, goalProgress,
  monthWindow, monthKey, type MonthlyPoint, type CategorySpend,
  type AccountBalance, type UpcomingItem, type GoalProgress,
} from '@/lib/ledger';
import { useSession } from '@/lib/auth-client';

const storageKeyFor = (userId: string) => `spendwise-data-v3-${userId}`;

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  currency: 'IDR',
  dateFormat: 'dd/MM/yyyy',
  sidebarCollapsed: false,
};

type Action =
  | { type: 'SET_STATE'; payload: FinanceState }
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'UPDATE_TRANSACTION'; payload: Transaction }
  | { type: 'DELETE_TRANSACTION'; payload: string }
  | { type: 'SYNC_TRANSACTIONS'; payload: Transaction[] }
  | { type: 'ADD_ACCOUNT'; payload: Account }
  | { type: 'UPDATE_ACCOUNT'; payload: Account }
  | { type: 'DELETE_ACCOUNT'; payload: string }
  | { type: 'ADD_BUDGET'; payload: Budget }
  | { type: 'UPDATE_BUDGET'; payload: Budget }
  | { type: 'DELETE_BUDGET'; payload: string }
  | { type: 'ADD_GOAL'; payload: SavingsGoal }
  | { type: 'UPDATE_GOAL'; payload: SavingsGoal }
  | { type: 'DELETE_GOAL'; payload: string }
  | { type: 'ADD_SUBSCRIPTION'; payload: Subscription }
  | { type: 'UPDATE_SUBSCRIPTION'; payload: Subscription }
  | { type: 'DELETE_SUBSCRIPTION'; payload: string }
  | { type: 'UPDATE_PREFERENCES'; payload: Partial<UserPreferences> };

const initialState: FinanceState = {
  transactions: [],
  accounts: [],
  budgets: [],
  goals: [],
  subscriptions: [],
  bills: [],
  preferences: DEFAULT_PREFERENCES,
};

function financeReducer(state: FinanceState, action: Action): FinanceState {
  switch (action.type) {
    case 'SET_STATE':
      return action.payload;
    case 'SYNC_TRANSACTIONS': {
      const serverTxs = action.payload;
      const serverIds = new Set(serverTxs.map((t) => t.id));
      const localOnly = state.transactions.filter((t) => !serverIds.has(t.id));
      return {
        ...state,
        transactions: [...serverTxs, ...localOnly],
      };
    }
    case 'ADD_TRANSACTION': {
      const tx = action.payload;
      const nextAccounts = state.accounts.map((acc) => {
        const isSrc =
          acc.id === tx.accountId ||
          acc.name.toLowerCase() === tx.account?.toLowerCase();
        const isDest =
          tx.type === 'transfer' &&
          (acc.id === tx.destinationAccountId ||
            (tx.destinationAccount &&
              acc.name.toLowerCase() === tx.destinationAccount.toLowerCase()));

        let delta = 0;
        if (tx.type === 'income' && isSrc) delta = tx.amount;
        else if (tx.type === 'expense' && isSrc) delta = -tx.amount;
        else if (tx.type === 'transfer') {
          if (isSrc) delta -= tx.amount;
          if (isDest) delta += tx.amount;
        }

        if (delta !== 0) {
          const current = acc.currentBalance ?? acc.initialBalance;
          return { ...acc, currentBalance: current + delta };
        }
        return acc;
      });

      return {
        ...state,
        transactions: [tx, ...state.transactions],
        accounts: nextAccounts,
      };
    }
    case 'UPDATE_TRANSACTION':
      return {
        ...state,
        transactions: state.transactions.map((t) => (t.id === action.payload.id ? action.payload : t)),
      };
    case 'DELETE_TRANSACTION':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.payload) };
    case 'ADD_ACCOUNT':
      return { ...state, accounts: [...state.accounts, action.payload] };
    case 'UPDATE_ACCOUNT':
      return {
        ...state,
        accounts: state.accounts.map((a) => (a.id === action.payload.id ? action.payload : a)),
      };
    case 'DELETE_ACCOUNT':
      return { ...state, accounts: state.accounts.filter((a) => a.id !== action.payload) };
    case 'ADD_BUDGET':
      return { ...state, budgets: [...state.budgets, action.payload] };
    case 'UPDATE_BUDGET':
      return {
        ...state,
        budgets: state.budgets.map((b) => (b.id === action.payload.id ? action.payload : b)),
      };
    case 'DELETE_BUDGET':
      return { ...state, budgets: state.budgets.filter((b) => b.id !== action.payload) };
    case 'ADD_GOAL':
      return { ...state, goals: [...state.goals, action.payload] };
    case 'UPDATE_GOAL':
      return {
        ...state,
        goals: state.goals.map((g) => (g.id === action.payload.id ? action.payload : g)),
      };
    case 'DELETE_GOAL':
      return { ...state, goals: state.goals.filter((g) => g.id !== action.payload) };
    case 'ADD_SUBSCRIPTION':
      return { ...state, subscriptions: [...state.subscriptions, action.payload] };
    case 'UPDATE_SUBSCRIPTION':
      return {
        ...state,
        subscriptions: state.subscriptions.map((s) => (s.id === action.payload.id ? action.payload : s)),
      };
    case 'DELETE_SUBSCRIPTION':
      return {
        ...state,
        subscriptions: state.subscriptions.filter((s) => s.id !== action.payload),
      };
    case 'UPDATE_PREFERENCES':
      return { ...state, preferences: { ...state.preferences, ...action.payload } };
    default:
      return state;
  }
}

interface FinanceContextValue {
  state: FinanceState;
  dispatch: React.Dispatch<Action>;
  /* The month on screen, and the one before it. */
  month: { current: string; previous: string; label: string };
  series: MonthlyPoint[];
  spending: CategorySpend[];
  balances: AccountBalance[];
  due: UpcomingItem[];
  goals: GoalProgress[];
  /* Totals for the month on screen. */
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNet: number;
  savingsRate: number;
  totalBalance: number;
  netWorth: number;
  getAccountBalance: (accountName: string) => number;
  getBudgetSpent: (category: string, month: string) => number;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = useSession();
  const userId = session?.user?.id ?? null;
  const storageKey = userId ? storageKeyFor(userId) : null;
  const [state, dispatch] = useReducer(financeReducer, initialState);
  const [loadedKey, setLoadedKey] = React.useState<string | null>(null);
  const ready = !isPending && loadedKey === storageKey;

  useEffect(() => {
    if (isPending) return;
    const timer = setTimeout(() => {
      let next = initialState;
      if (storageKey) {
        try {
          const saved = localStorage.getItem(storageKey);
          if (saved) {
            const parsed = JSON.parse(saved) as FinanceState;
            // A stored ledger from an older shape has no bills; merge onto the defaults.
            next = { ...initialState, ...parsed, bills: parsed.bills ?? [] };
          }
        } catch {
          /* fall back to the empty ledger */
        }
      }
      dispatch({ type: 'SET_STATE', payload: next });
      setLoadedKey(storageKey);
    }, 0);
    return () => clearTimeout(timer);
  }, [isPending, storageKey]);

  useEffect(() => {
    if (loadedKey && loadedKey === storageKey) {
      localStorage.setItem(loadedKey, JSON.stringify(state));
    }
  }, [state, loadedKey, storageKey]);

  // Synchronize initial transactions from backend API
  useEffect(() => {
    async function syncBackend() {
      try {
        const res = await fetch('/api/transactions?limit=100');
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            interface ServerTxItem {
              id: string;
              type: 'income' | 'expense' | 'transfer';
              amount: number;
              description: string;
              date: string;
              paymentMethod: Transaction['paymentMethod'];
              notes?: string;
              status?: 'settled' | 'pending';
              receiptUrl?: string | null;
              account?: { id: string; name: string };
              destinationAccount?: { id: string; name: string } | null;
              category?: { id: string; name: string } | null;
            }
            const serverTxs: Transaction[] = (json.data as ServerTxItem[]).map((item) => ({
              id: item.id,
              type: item.type,
              amount: Number(item.amount),
              description: item.description,
              account: item.account?.name || 'BCA Utama',
              accountId: item.account?.id || null,
              destinationAccount: item.destinationAccount?.name || null,
              destinationAccountId: item.destinationAccount?.id || null,
              category: item.category?.name || (item.type === 'transfer' ? 'Transfer' : 'Lainnya'),
              categoryId: item.category?.id || null,
              paymentMethod: item.paymentMethod,
              date: item.date,
              notes: item.notes || '',
              status: item.status || 'settled',
              receiptUrl: item.receiptUrl || null,
            }));
            dispatch({ type: 'SYNC_TRANSACTIONS', payload: serverTxs });
          }
        }
      } catch {
        /* tolerant to offline / demo */
      }
    }

    if (userId && loadedKey === storageKey) {
      syncBackend();
    }
  }, [userId, loadedKey, storageKey]);

  const month = useMemo(() => monthWindow(), []);

  // Exclude transfer transactions from income vs expense monthly cash flow series
  const series = useMemo(
    () => monthlySeries(state.transactions.filter((t) => t.type !== 'transfer'), 12),
    [state.transactions]
  );

  const spending = useMemo(
    () => categorySpend(state.transactions, state.budgets, month.current),
    [state.transactions, state.budgets, month.current],
  );

  // Compute accurate account balances with transfer support
  const balances = useMemo(() => {
    const rows: AccountBalance[] = state.accounts.map((a) => {
      let inflow = 0;
      let outflow = 0;

      state.transactions.forEach((t) => {
        const isSrc =
          t.accountId === a.id ||
          (t.account && t.account.toLowerCase() === a.name.toLowerCase());
        const isDest =
          t.type === 'transfer' &&
          (t.destinationAccountId === a.id ||
            (t.destinationAccount &&
              t.destinationAccount.toLowerCase() === a.name.toLowerCase()));

        if (t.type === 'income' && isSrc) {
          inflow += t.amount;
        } else if (t.type === 'expense' && isSrc) {
          outflow += t.amount;
        } else if (t.type === 'transfer') {
          if (isSrc) outflow += t.amount;
          if (isDest) inflow += t.amount;
        }
      });

      const balance = a.initialBalance + inflow - outflow;
      return {
        account: {
          ...a,
          currentBalance: balance,
        },
        inflow,
        outflow,
        balance,
        share: 0,
      };
    });

    const total = rows.reduce((s, r) => s + r.balance, 0);
    rows.forEach((r) => {
      r.share = total > 0 ? r.balance / total : 0;
    });
    return rows.sort((a, b) => b.balance - a.balance);
  }, [state.accounts, state.transactions]);

  const due = useMemo(
    () => upcoming(state.bills, state.subscriptions),
    [state.bills, state.subscriptions],
  );

  const goals = useMemo(() => goalProgress(state.goals), [state.goals]);

  const monthlyIncome = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'income' && monthKey(t.date) === month.current)
        .reduce((s, t) => s + t.amount, 0),
    [state.transactions, month.current],
  );

  const monthlyExpenses = useMemo(
    () =>
      state.transactions
        .filter((t) => t.type === 'expense' && monthKey(t.date) === month.current)
        .reduce((s, t) => s + t.amount, 0),
    [state.transactions, month.current],
  );

  const monthlyNet = monthlyIncome - monthlyExpenses;

  const savingsRate = useMemo(
    () => (monthlyIncome > 0 ? (monthlyNet / monthlyIncome) * 100 : 0),
    [monthlyIncome, monthlyNet],
  );

  const totalBalance = useMemo(() => balances.reduce((s, r) => s + r.balance, 0), [balances]);

  const netWorth = useMemo(
    () => totalBalance + state.goals.reduce((s, g) => s + g.currentAmount, 0),
    [totalBalance, state.goals],
  );

  const getAccountBalance = useCallback(
    (accountName: string): number =>
      balances.find((r) => r.account.name === accountName)?.balance ?? 0,
    [balances],
  );

  const getBudgetSpent = useCallback(
    (category: string, m: string): number =>
      state.transactions
        .filter(
          (t) => t.type === 'expense' && t.category === category && monthKey(t.date) === m,
        )
        .reduce((s, t) => s + t.amount, 0),
    [state.transactions],
  );

  const value = useMemo(
    () => ({
      state, dispatch, month, series, spending, balances, due, goals,
      monthlyIncome, monthlyExpenses, monthlyNet, savingsRate, totalBalance, netWorth,
      getAccountBalance, getBudgetSpent,
    }),
    [state, month, series, spending, balances, due, goals, monthlyIncome, monthlyExpenses,
      monthlyNet, savingsRate, totalBalance, netWorth, getAccountBalance, getBudgetSpent],
  );

  if (!ready) return null;

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance(): FinanceContextValue {
  const context = useContext(FinanceContext);
  if (!context) throw new Error('useFinance must be used within a FinanceProvider');
  return context;
}
