export type Currency = 'GBP' | 'USD' | 'EUR' | 'NGN';

export type ProjectStatus = 'Active' | 'On Hold' | 'Completed' | 'Cancelled';

export type TransactionCategory =
  | 'Development'
  | 'Design'
  | 'Infrastructure'
  | 'Marketing'
  | 'Operations'
  | 'Other';

export type TransactionType = 'Income' | 'Expense';

export interface Project {
  id: string;
  name: string;
  clientName: string;
  description: string;
  startDate: string;
  endDate: string;
  budget: number;
  currency: Currency;
  status: ProjectStatus;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  projectId: string;
  description: string;
  amount: number;
  date: string;
  category: TransactionCategory;
  type: TransactionType;
  receiptUrl: string;
  notes: string;
  createdAt: string;
}

export const CURRENCIES: Record<Currency, { symbol: string; name: string }> = {
  GBP: { symbol: '£', name: 'British Pound' },
  USD: { symbol: '$', name: 'US Dollar' },
  EUR: { symbol: '€', name: 'Euro' },
  NGN: { symbol: '₦', name: 'Nigerian Naira' },
};

export const TRANSACTION_CATEGORIES: TransactionCategory[] = [
  'Development',
  'Design',
  'Infrastructure',
  'Marketing',
  'Operations',
  'Other',
];

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Active',
  'On Hold',
  'Completed',
  'Cancelled',
];

export const STATUS_COLORS: Record<ProjectStatus, string> = {
  Active: 'bg-emerald-500/20 text-emerald-400',
  'On Hold': 'bg-warning/20 text-warning',
  Completed: 'bg-info/20 text-info',
  Cancelled: 'bg-danger/20 text-danger',
};

export const CATEGORY_COLORS: Record<TransactionCategory, string> = {
  Development: '#10b981',
  Design: '#8b5cf6',
  Infrastructure: '#3b82f6',
  Marketing: '#f59e0b',
  Operations: '#ef4444',
  Other: '#6b7280',
};
