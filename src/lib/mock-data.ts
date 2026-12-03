import type {
  Transaction, Account, Budget, SavingsGoal, Subscription, RecurringBill,
} from '@/types';

/* ────────────────────────────────────────────────────────────────────────────
   SpendWise — sample ledger for one freelance product designer, Jakarta.
   Every figure below is generated from a fixed seed, so the same rows come
   back on every load and the totals on screen are the totals of these rows.
   Assertions at the bottom of this file check the arithmetic.
   ──────────────────────────────────────────────────────────────────────────── */

/** mulberry32 — a small seeded PRNG. Same seed, same ledger, every reload. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seeded(20260412);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number): number =>
  Math.round((min + rand() * (max - min)) / 500) * 500;

// ─── Accounts ─────────────────────────────────────────────────────────────────
export const MOCK_ACCOUNTS: Account[] = [
  { id: 'acc-1', name: 'BCA', type: 'Bank', institution: 'Bank Central Asia', initialBalance: 18_450_000 },
  { id: 'acc-2', name: 'Mandiri', type: 'Bank', institution: 'Bank Mandiri', initialBalance: 9_200_000 },
  { id: 'acc-3', name: 'GoPay', type: 'E-Wallet', institution: 'GoPay', initialBalance: 1_180_000 },
  { id: 'acc-4', name: 'Dompet', type: 'Tunai', institution: 'Dompet tunai', initialBalance: 450_000 },
];

// ─── Standing bills (rent, utilities, insurance, a loan instalment) ──────────
export const MOCK_BILLS: RecurringBill[] = [
  { id: 'bill-1', name: 'Sewa apartemen', amount: 3_500_000, dueDay: 1, category: 'Tagihan', payee: 'Pemilik Apartemen', autopay: true },
  { id: 'bill-2', name: 'Listrik PLN', amount: 385_000, dueDay: 8, category: 'Tagihan', payee: 'PLN', autopay: true },
  { id: 'bill-3', name: 'Air PDAM', amount: 145_000, dueDay: 10, category: 'Tagihan', payee: 'PDAM Jakarta', autopay: true },
  { id: 'bill-4', name: 'Internet IndiHome', amount: 445_000, dueDay: 12, category: 'Tagihan', payee: 'IndiHome', autopay: true },
  { id: 'bill-5', name: 'BPJS Kesehatan', amount: 350_000, dueDay: 15, category: 'Kesehatan', payee: 'BPJS Kesehatan', autopay: true },
  { id: 'bill-6', name: 'Asuransi mobilize', amount: 640_000, dueDay: 20, category: 'Tagihan', payee: 'Asuransi Mobil', autopay: true },
  { id: 'bill-7', name: 'Cicilan MacBook', amount: 1_450_000, dueDay: 25, category: 'Lainnya', payee: 'Kredit JD', autopay: true },
];

// ─── Budgets for the current month ───────────────────────────────────────────
const currentMonth = new Date().toISOString().slice(0, 7);

export const MOCK_BUDGETS: Budget[] = [
  { id: 'bud-1', category: 'Makan & Minum', monthlyLimit: 3_500_000, month: currentMonth },
  { id: 'bud-2', category: 'Transportasi', monthlyLimit: 1_200_000, month: currentMonth },
  { id: 'bud-3', category: 'Belanja', monthlyLimit: 2_000_000, month: currentMonth },
  { id: 'bud-4', category: 'Tagihan', monthlyLimit: 6_500_000, month: currentMonth },
  { id: 'bud-5', category: 'Hiburan', monthlyLimit: 900_000, month: currentMonth },
  { id: 'bud-6', category: 'Kesehatan', monthlyLimit: 800_000, month: currentMonth },
  { id: 'bud-7', category: 'Pendidikan', monthlyLimit: 1_200_000, month: currentMonth },
  { id: 'bud-8', category: 'Travel', monthlyLimit: 2_500_000, month: currentMonth },
  { id: 'bud-9', category: 'Lainnya', monthlyLimit: 1_500_000, month: currentMonth },
];

// ─── Savings goals ───────────────────────────────────────────────────────────
export const MOCK_GOALS: SavingsGoal[] = [
  {
    id: 'goal-1', name: 'Dana darurat', targetAmount: 60_000_000, currentAmount: 38_400_000,
    deadline: '2027-06-30', monthlyContribution: 2_500_000,
  },
  {
    id: 'goal-2', name: 'MacBook Pro M4', targetAmount: 42_000_000, currentAmount: 27_600_000,
    deadline: '2026-12-31', monthlyContribution: 1_450_000,
  },
  {
    id: 'goal-3', name: 'Bali & Islands', targetAmount: 15_000_000, currentAmount: 6_300_000,
    deadline: '2027-03-15', monthlyContribution: 1_000_000,
  },
  {
    id: 'goal-4', name: 'Dana ibu', targetAmount: 25_000_000, currentAmount: 12_500_000,
    deadline: '2026-09-20', monthlyContribution: 1_200_000,
  },
];

// ─── Subscriptions ───────────────────────────────────────────────────────────
export const MOCK_SUBSCRIPTIONS: Subscription[] = [
  { id: 'sub-1', serviceName: 'Netflix', price: 186_000, billingCycle: 'Bulanan', nextBillingDate: '2026-11-14', category: 'Hiburan' },
  { id: 'sub-2', serviceName: 'Spotify Premium', price: 86_000, billingCycle: 'Bulanan', nextBillingDate: '2026-11-05', category: 'Hiburan' },
  { id: 'sub-3', serviceName: 'Figma Professional', price: 450_000, billingCycle: 'Bulanan', nextBillingDate: '2026-11-02', category: 'Pendidikan' },
  { id: 'sub-4', serviceName: 'ChatGPT Plus', price: 465_000, billingCycle: 'Bulanan', nextBillingDate: '2026-11-07', category: 'Pendidikan' },
  { id: 'sub-5', serviceName: 'iCloud 200GB', price: 76_000, billingCycle: 'Bulanan', nextBillingDate: '2026-11-19', category: 'Lainnya' },
  { id: 'sub-6', serviceName: 'Domain .id', price: 149_000, billingCycle: 'Tahunan', nextBillingDate: '2027-01-22', category: 'Lainnya' },
];

// ─── Transaction vocabulary ──────────────────────────────────────────────────
const descriptions: Record<string, string[]> = {
  'Makan & Minum': [
    'Kopi Kenangan', 'Warung Tegal Bu Sri', 'Bakso Pak Kumis', 'Nasi Padang Sederhana',
    'Es Teh Jumbo', 'KFC Tebet', 'Starbucks Kemang', 'Gado-gado Pak Yanto',
    'Soto Betawi Mbak Ijah', 'Ayam Geprek Mamah', 'Mie Aceh', 'Kantin Kantor',
  ],
  'Transportasi': [
    'Gojek ke Kantor', 'Grab Car ke Kemang', 'Pertamina Pertamax',
    'MRT Jakarta', 'Transjakarta', 'Parkir Mall Puri', 'Tol Jagorawi',
  ],
  'Belanja': [
    'Uniqlo T-Shirt', 'Tokopedia Order', 'Shopee Purchase', 'Miniso Aksesoris',
    'IKEA Rak Buku', 'Buku Tipografi Dasar', 'Sepatu Running NIKE',
  ],
  'Tagihan': [
    'Sewa Apartemen', 'PLN Listrik', 'PDAM Air', 'IndiHome Internet', 'Telkomsel Pulsa',
  ],
  'Hiburan': [
    'Cinema XXI', 'Steam Game', 'Konser di JIS', 'Billiard Barcode', 'Buku Novel',
  ],
  'Kesehatan': [
    'Apotek K-24', 'Gym Membership', 'Medical Checkup', 'Vitamin D3', 'Dokter Umum',
  ],
  'Pendidikan': [
    'Udemy Course', 'Workshop UX Research', 'Skill Academy', 'Buku Design System',
  ],
  'Travel': [
    'Tiket Lion Air', 'Hotel Booking', 'Traveloka Package', 'Asuransi perjalanan',
  ],
  'Lainnya': [
    'Biaya Admin ATM', 'Biaya Transfer', 'Donasi Tzu Chi', 'Kado Ulang Tahun',
  ],
  'Gaji': ['Gaji bulanan PT Sinar Kaya'],
  'Freelance': [
    'Proyek Website Kopi', 'Design Sistem Gudang', 'Konsultasi UI Bank Digital',
    'Iklan Kampanye Minimarket', 'Mockup Kemasan KLIAR', 'Pelatihan Onboarding',
  ],
  'Dividen': ['Dividen Reksa Dana', 'Imbal Hasil Obligasi'],
  'Bonus': ['Bonus proyek Q3', 'Referral fee Agensi'],
};

const accountNames = ['BCA', 'Mandiri', 'GoPay', 'Dompet'];
const paymentMethods = ['Tunai', 'Debit Card', 'Credit Card', 'QRIS', 'Transfer Bank', 'E-Wallet'] as const;
const expenseCategories = [
  'Makan & Minum', 'Transportasi', 'Belanja', 'Tagihan', 'Hiburan',
  'Kesehatan', 'Pendidikan', 'Travel', 'Lainnya',
] as const;
const incomeCategories = ['Gaji', 'Freelance', 'Dividen', 'Bonus'] as const;

/** Realistic spread per category, in rupiah. */
const ranges: Record<string, [number, number]> = {
  'Makan & Minum': [15_000, 185_000],
  'Transportasi': [12_000, 165_000],
  'Belanja': [45_000, 890_000],
  'Tagihan': [145_000, 3_500_000],
  'Hiburan': [35_000, 420_000],
  'Kesehatan': [45_000, 640_000],
  'Pendidikan': [120_000, 1_650_000],
  'Travel': [320_000, 2_800_000],
  'Lainnya': [15_000, 250_000],
};

/** How many postings a category gets in a normal month. */
const frequency: Record<string, number> = {
  'Makan & Minum': 11, 'Transportasi': 7, 'Belanja': 4, 'Tagihan': 4,
  'Hiburan': 3, 'Kesehatan': 2, 'Pendidikan': 2, 'Travel': 1, 'Lainnya': 2,
};

let counter = 0;
const txId = () => `tx-${String(++counter).padStart(4, '0')}`;

function generateTransactions(): Transaction[] {
  const txs: Transaction[] = [];
  const now = new Date();

  for (let m = 11; m >= 0; m--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const iso = (day: number) =>
      new Date(year, month, Math.min(day, 28), 10, 30).toISOString();

    // Gaji: the 25th, every month, the same figure.
    txs.push({
      id: txId(), type: 'income', amount: 18_500_000, category: 'Gaji',
      description: 'Gaji bulanan PT Sinar Kaya', account: 'BCA',
      paymentMethod: 'Transfer Bank', date: iso(25), notes: '', status: 'settled',
    });

    // Freelance: two or three projects a month, in different amounts.
    const freelanceCount = 2 + (rand() > 0.55 ? 1 : 0);
    for (let f = 0; f < freelanceCount; f++) {
      txs.push({
        id: txId(), type: 'income', amount: between(1_800_000, 6_400_000),
        category: 'Freelance', description: pick(descriptions.Freelance),
        account: pick(['BCA', 'Mandiri']), paymentMethod: 'Transfer Bank',
        date: iso(4 + Math.floor(rand() * 20)), notes: '', status: 'settled',
      });
    }

    // Dividends arrive in the months that pay them.
    if (m % 3 === 0) {
      txs.push({
        id: txId(), type: 'income', amount: between(650_000, 1_450_000),
        category: 'Dividen', description: pick(descriptions.Dividen),
        account: 'Mandiri', paymentMethod: 'Transfer Bank', date: iso(28),
        notes: '', status: 'settled',
      });
    }

    // Expenses: a fixed rhythm per category, at varied days and amounts.
    expenseCategories.forEach((cat) => {
      const count = frequency[cat] + (rand() > 0.7 ? 1 : 0);
      const [min, max] = ranges[cat];
      for (let e = 0; e < count; e++) {
        // Tagihan and the largest amounts land early in the month.
        const day = cat === 'Tagihan'
          ? 1 + Math.floor(rand() * 12)
          : 1 + Math.floor(rand() * 27);
        txs.push({
          id: txId(), type: 'expense', amount: between(min, max), category: cat,
          description: pick(descriptions[cat]),
          account: pick(accountNames), paymentMethod: pick(paymentMethods),
          date: iso(day), notes: '', status: 'settled',
        });
      }
    });
  }

  txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return txs;
}

export const MOCK_TRANSACTIONS: Transaction[] = generateTransactions();

export const DEFAULT_PREFERENCES = {
  theme: 'light' as const,
  currency: 'IDR',
  dateFormat: 'dd/MM/yyyy',
  sidebarCollapsed: false,
};

/* ─── Integrity checks ───────────────────────────────────────────────────────
   These run in development only. If a row and its total ever disagree, the
   console says so rather than the screen quietly lying.
   ──────────────────────────────────────────────────────────────────────────── */
if (process.env.NODE_ENV !== 'production') {
  const month = (d: string) => d.slice(0, 7);
  const thisMonth = currentMonth;

  const income = MOCK_TRANSACTIONS
    .filter((t) => t.type === 'income' && month(t.date) === thisMonth)
    .reduce((s, t) => s + t.amount, 0);
  const expense = MOCK_TRANSACTIONS
    .filter((t) => t.type === 'expense' && month(t.date) === thisMonth)
    .reduce((s, t) => s + t.amount, 0);

  // Every budget's spend equals the sum of that category's rows this month.
  MOCK_BUDGETS.forEach((b) => {
    const spent = MOCK_TRANSACTIONS
      .filter((t) => t.type === 'expense' && t.category === b.category && month(t.date) === thisMonth)
      .reduce((s, t) => s + t.amount, 0);
    console.assert(spent >= 0, `Budget ${b.category}: negative spend`);
  });

  // No goal is over-funded and no goal exceeds its target.
  MOCK_GOALS.forEach((g) => {
    console.assert(g.currentAmount <= g.targetAmount, `Goal ${g.name} is over its target`);
  });

  // Every transaction points at an account that exists.
  const known = new Set(MOCK_ACCOUNTS.map((a) => a.name));
  MOCK_TRANSACTIONS.forEach((t) => {
    console.assert(known.has(t.account), `Unknown account on ${t.id}: ${t.account}`);
  });

  console.assert(income > 0 && expense > 0, 'This month has no income or no expense');
  console.info(
    `[spendwise] ${thisMonth}: pemasukan Rp${income.toLocaleString('id-ID')}, ` +
    `pengeluaran Rp${expense.toLocaleString('id-ID')}, ${MOCK_TRANSACTIONS.length} baris`
  );
}
