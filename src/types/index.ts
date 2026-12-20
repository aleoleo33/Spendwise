export type TransactionType = 'income' | 'expense' | 'transfer';

export type IncomeCategory = 'Gaji' | 'Freelance' | 'Dividen' | 'Bonus';

export type ExpenseCategory =
  | 'Makan & Minum'
  | 'Transportasi'
  | 'Belanja'
  | 'Tagihan'
  | 'Hiburan'
  | 'Kesehatan'
  | 'Pendidikan'
  | 'Travel'
  | 'Lainnya';

export type Category = IncomeCategory | ExpenseCategory;

export type PaymentMethod =
  | 'Tunai'
  | 'Debit Card'
  | 'Credit Card'
  | 'QRIS'
  | 'Transfer Bank'
  | 'E-Wallet';

export type BillingCycle = 'Bulanan' | 'Triwulan' | 'Tahunan';

export type AccountType = 'Bank' | 'E-Wallet' | 'Tunai';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category | string;
  description: string;
  account: string;
  accountId?: string | null;
  destinationAccountId?: string | null;
  destinationAccount?: string | null;
  paymentMethod: PaymentMethod;
  date: string; // ISO date string
  notes: string;
  status: 'settled' | 'pending';
  receiptUrl?: string | null;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  institution: string;
  lastFour?: string;
  initialBalance: number;
  currentBalance?: number;
}

export interface Budget {
  id: string;
  category: ExpenseCategory;
  monthlyLimit: number;
  month: string; // YYYY-MM
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // ISO date string
  monthlyContribution: number;
}

export interface Subscription {
  id: string;
  serviceName: string;
  price: number;
  billingCycle: BillingCycle;
  nextBillingDate: string; // ISO date string
  category: string;
}

/** A standing commitment that is not a subscription: rent, utilities, insurance, a loan instalment. */
export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // day of month
  category: ExpenseCategory;
  payee: string;
  autopay: boolean;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  currency: string;
  dateFormat: string;
  sidebarCollapsed: boolean;
}

export interface FinanceState {
  transactions: Transaction[];
  accounts: Account[];
  budgets: Budget[];
  goals: SavingsGoal[];
  subscriptions: Subscription[];
  bills: RecurringBill[];
  preferences: UserPreferences;
}
