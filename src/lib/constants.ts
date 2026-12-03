import type {
  IncomeCategory, ExpenseCategory, PaymentMethod, BillingCycle,
} from '@/types';

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Gaji',
  'Freelance',
  'Dividen',
  'Bonus',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Makan & Minum',
  'Transportasi',
  'Belanja',
  'Tagihan',
  'Hiburan',
  'Kesehatan',
  'Pendidikan',
  'Travel',
  'Lainnya',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Tunai',
  'Debit Card',
  'Credit Card',
  'QRIS',
  'Transfer Bank',
  'E-Wallet',
];

export const BILLING_CYCLES: BillingCycle[] = ['Bulanan', 'Triwulan', 'Tahunan'];

/**
 * The achromatic-ledger palette: one ground, one ink, one accent (#1d5fbf).
 * The accent is reserved for the screen's main data element and the primary
 * action. Nothing else in the chrome carries colour.
 */
export const ACCENT = '#1d5fbf';
export const INK = '#0a0a0c';

export const NAV_ITEMS = [
  { label: 'Ringkasan', href: '/', icon: 'LayoutDashboard', group: 'uang' },
  { label: 'Transaksi', href: '/transactions', icon: 'ArrowLeftRight', group: 'uang' },
  { label: 'Analitik', href: '/analytics', icon: 'BarChart3', group: 'uang' },
  { label: 'Anggaran', href: '/budgets', icon: 'PieChart', group: 'rencana' },
  { label: 'Target', href: '/goals', icon: 'Target', group: 'rencana' },
  { label: 'Tagihan', href: '/calendar', icon: 'Calendar', group: 'rencana' },
  { label: 'Langganan', href: '/subscriptions', icon: 'CreditCard', group: 'rencana' },
  { label: 'Rekening', href: '/accounts', icon: 'Wallet', group: 'akun' },
  { label: 'Pengaturan', href: '/settings', icon: 'Settings', group: 'akun' },
] as const;

export const NAV_GROUPS: { id: string; label: string }[] = [
  { id: 'uang', label: 'Uang' },
  { id: 'rencana', label: 'Rencana' },
  { id: 'akun', label: 'Akun' },
];

/* ─── Formatting ───────────────────────────────────────────────────────────────
   Indonesian rupiah with a thousands separator and no decimals: Rp1.250.000.
   Every figure on the screen goes through one of these, so two places that
   show the same number show it the same way.
   ──────────────────────────────────────────────────────────────────────────── */

const rp = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Rp1.250.000 */
export const formatCurrency = (amount: number): string => rp.format(amount);

/** Rp1.250.000, with a sign on every change. */
export const formatSigned = (amount: number): string =>
  `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${rp.format(Math.abs(amount))}`;

/** Compact, for axis ticks: Rp1,2jt / Rp850rb */
export const formatCompact = (amount: number): string => {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1_000_000) return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  if (abs >= 1_000) return `${sign}Rp${Math.round(abs / 1_000)}rb`;
  return `${sign}Rp${abs}`;
};

/** 15 Nov 2026 */
export const formatDate = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

/** 15 Nov */
export const formatShortDate = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

/** Nov 2026 */
export const formatMonth = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });

/** Nov */
export const formatMonthShort = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('id-ID', { month: 'short' });

/** A percentage with one decimal, no sign. */
export const formatPercent = (value: number): string =>
  `${value.toFixed(1).replace('.', ',')}%`;
