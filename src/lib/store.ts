import { Project, Transaction } from './types';

const PROJECTS_KEY = 'fintrack_projects';
const TRANSACTIONS_KEY = 'fintrack_transactions';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function getProjects(): Project[] {
  if (!isBrowser()) return [];
  try {
    const data = localStorage.getItem(PROJECTS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export function getProject(id: string): Project | undefined {
  return getProjects().find((p) => p.id === id);
}

export function addProject(project: Project): void {
  const projects = getProjects();
  projects.push(project);
  saveProjects(projects);
}

export function updateProject(project: Project): void {
  const projects = getProjects().map((p) =>
    p.id === project.id ? project : p
  );
  saveProjects(projects);
}

export function deleteProject(id: string): void {
  saveProjects(getProjects().filter((p) => p.id !== id));
  // Also delete related transactions
  saveTransactions(getTransactions().filter((t) => t.projectId !== id));
}

export function getTransactions(): Transaction[] {
  if (!isBrowser()) return [];
  try {
    const data = localStorage.getItem(TRANSACTIONS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
}

export function getProjectTransactions(projectId: string): Transaction[] {
  return getTransactions()
    .filter((t) => t.projectId === projectId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function addTransaction(transaction: Transaction): void {
  const transactions = getTransactions();
  transactions.push(transaction);
  saveTransactions(transactions);
}

export function deleteTransaction(id: string): void {
  saveTransactions(getTransactions().filter((t) => t.id !== id));
}

export function getProjectFinancials(projectId: string) {
  const transactions = getProjectTransactions(projectId);
  const income = transactions
    .filter((t) => t.type === 'Income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === 'Expense')
    .reduce((sum, t) => sum + t.amount, 0);
  return { income, expenses, net: income - expenses, transactions };
}

export function exportProjectCSV(projectId: string): string {
  const project = getProject(projectId);
  if (!project) return '';
  const transactions = getProjectTransactions(projectId);

  const headers = [
    'Date',
    'Description',
    'Category',
    'Type',
    'Amount',
    'Notes',
    'Receipt URL',
  ];
  const rows = transactions.map((t) => [
    t.date,
    `"${t.description.replace(/"/g, '""')}"`,
    t.category,
    t.type,
    t.amount.toFixed(2),
    `"${t.notes.replace(/"/g, '""')}"`,
    t.receiptUrl,
  ]);

  return [
    `Project: ${project.name}`,
    `Client: ${project.clientName}`,
    `Budget: ${project.budget}`,
    `Currency: ${project.currency}`,
    '',
    headers.join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\n');
}

export function exportAllCSV(): string {
  const projects = getProjects();
  const allTransactions = getTransactions();

  const headers = [
    'Project',
    'Client',
    'Date',
    'Description',
    'Category',
    'Type',
    'Amount',
    'Currency',
  ];
  const rows = allTransactions.map((t) => {
    const p = projects.find((proj) => proj.id === t.projectId);
    return [
      `"${p?.name || 'Unknown'}"`,
      `"${p?.clientName || ''}"`,
      t.date,
      `"${t.description.replace(/"/g, '""')}"`,
      t.category,
      t.type,
      t.amount.toFixed(2),
      p?.currency || '',
    ];
  });

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
