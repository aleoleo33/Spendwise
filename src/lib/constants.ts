import type { IncomeCategory, ExpenseCategory, PaymentMethod, BillingCycle } from '@/types';

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salary',
  'Freelance',
  'Investment',
  'Bonus',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Drinks',
  'Transportation',
  'Shopping',
  'Bills',
  'Entertainment',
  'Health',
  'Education',
  'Travel',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'Debit Card',
  'Credit Card',
  'QRIS',
  'Bank Transfer',
  'E-Wallet',
];

export const BILLING_CYCLES: BillingCycle[] = ['Monthly', 'Quarterly', 'Yearly'];

/* Restrained palette: achromatic baseline with one hue (#1d5fbf) and natural earth/financial tones */
export const CATEGORY_COLORS: Record<string, string> = {
  'Salary': '#1d5fbf',
  'Freelance': '#0284c7',
  'Investment': '#1b7a42',
  'Bonus': '#b45309',
  'Food & Drinks': '#b91c1c',
  'Transportation': '#1d5fbf',
  'Shopping': '#92400e',
  'Bills': '#475569',
  'Entertainment': '#0f766e',
  'Health': '#059669',
  'Education': '#334155',
  'Travel': '#0891b2',
  'Other': '#64748b',
};

export const ACCOUNT_COLORS = [
  '#0f1013',
  '#1d5fbf',
  '#1b7a42',
  '#b45309',
  '#0f766e',
  '#475569',
  '#0891b2',
  '#64748b',
];

export const CHART_COLORS = [
  '#1d5fbf',
  '#0f1013',
  '#64748b',
  '#1b7a42',
  '#b45309',
  '#0f766e',
  '#b91c1c',
];

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (dateStr: string): string => {
  return new Date(dateStr).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatShortDate = (dateStr: string): string => {
  return new Date(dateStr).toLocaleDateString('id-ID', {
    month: 'short',
    day: 'numeric',
  });
};

export const NAV_ITEMS = [
  { label: 'Overview', href: '/', icon: 'LayoutDashboard' },
  { label: 'Transactions', href: '/transactions', icon: 'ArrowLeftRight' },
  { label: 'Analytics', href: '/analytics', icon: 'BarChart3' },
  { label: 'Accounts', href: '/accounts', icon: 'Wallet' },
  { label: 'Budgets', href: '/budgets', icon: 'PieChart' },
  { label: 'Goals', href: '/goals', icon: 'Target' },
  { label: 'Subscriptions', href: '/subscriptions', icon: 'CreditCard' },
  { label: 'Calendar', href: '/calendar', icon: 'Calendar' },
  { label: 'Settings', href: '/settings', icon: 'Settings' },
] as const;
