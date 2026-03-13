'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Download,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Activity,
  Edit,
  ExternalLink,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { TransactionForm } from '@/components/transaction-form';
import { ProjectForm } from '@/components/project-form';
import {
  Project,
  Transaction,
  STATUS_COLORS,
  CATEGORY_COLORS,
} from '@/lib/types';
import {
  getProject,
  getProjectTransactions,
  addTransaction,
  deleteTransaction,
  deleteProject,
  updateProject,
  exportProjectCSV,
} from '@/lib/store';
import { formatCurrency, formatDate, percentOf, getMonthYear } from '@/lib/utils';

export default function ProjectDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showTxForm, setShowTxForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);

  const refresh = useCallback(() => {
    const p = getProject(id);
    if (!p) {
      router.push('/projects');
      return;
    }
    setProject(p);
    setTransactions(getProjectTransactions(id));
  }, [id, router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!project) return null;

  const income = transactions
    .filter((t) => t.type === 'Income')
    .reduce((s, t) => s + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === 'Expense')
    .reduce((s, t) => s + t.amount, 0);
  const net = income - expenses;
  const budgetPct = percentOf(expenses, project.budget);
  const remaining = project.budget - expenses;

  // Burn rate: average daily expense
  const expenseTxs = transactions.filter((t) => t.type === 'Expense');
  let burnRate = 0;
  if (expenseTxs.length >= 2) {
    const dates = expenseTxs.map((t) => new Date(t.date).getTime());
    const daySpan =
      (Math.max(...dates) - Math.min(...dates)) / (1000 * 60 * 60 * 24);
    if (daySpan > 0) burnRate = expenses / daySpan;
  }

  const projectedTotal =
    burnRate > 0 && project.endDate
      ? burnRate *
        ((new Date(project.endDate).getTime() - new Date(project.startDate).getTime()) /
          (1000 * 60 * 60 * 24))
      : expenses;
  const projectedOverUnder = project.budget - projectedTotal;

  // Category breakdown
  const categoryBreakdown = transactions
    .filter((t) => t.type === 'Expense')
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>
    );

  const sortedCategories = Object.entries(categoryBreakdown).sort(
    (a, b) => b[1] - a[1]
  );

  // Monthly breakdown
  const monthlyData = transactions.reduce(
    (acc, t) => {
      const month = getMonthYear(t.date);
      if (!acc[month]) acc[month] = { income: 0, expenses: 0 };
      if (t.type === 'Income') acc[month].income += t.amount;
      else acc[month].expenses += t.amount;
      return acc;
    },
    {} as Record<string, { income: number; expenses: number }>
  );

  const handleAddTx = (tx: Transaction) => {
    addTransaction(tx);
    refresh();
  };

  const handleDeleteTx = (txId: string) => {
    deleteTransaction(txId);
    refresh();
  };

  const handleDeleteProject = () => {
    if (confirm('Delete this project and all its transactions?')) {
      deleteProject(id);
      router.push('/projects');
    }
  };

  const handleEditProject = (p: Project) => {
    updateProject(p);
    refresh();
  };

  const handleExport = () => {
    const csv = exportProjectCSV(id);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, '-').toLowerCase()}-finances.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const budgetVariant =
    budgetPct > 90 ? 'danger' : budgetPct > 70 ? 'warning' : 'default';

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <button
            onClick={() => router.push('/projects')}
            className="flex items-center gap-1 text-muted hover:text-foreground text-sm mb-2 transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} /> Back to Projects
          </button>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{project.name}</h1>
            <Badge className={STATUS_COLORS[project.status]}>
              {project.status}
            </Badge>
          </div>
          {project.clientName && (
            <p className="text-muted text-sm mt-0.5">{project.clientName}</p>
          )}
          {project.description && (
            <p className="text-muted text-sm mt-1 max-w-lg">
              {project.description}
            </p>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="ghost" size="sm" onClick={() => setShowEditForm(true)}>
            <Edit size={14} />
          </Button>
          <Button variant="gold" size="sm" onClick={handleExport}>
            <Download size={14} />
          </Button>
          <Button variant="danger" size="sm" onClick={handleDeleteProject}>
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {/* Financial Summary */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6"
      >
        {[
          {
            label: 'Income',
            value: formatCurrency(income, project.currency),
            icon: TrendingUp,
            color: 'text-emerald-400',
          },
          {
            label: 'Expenses',
            value: formatCurrency(expenses, project.currency),
            icon: TrendingDown,
            color: 'text-danger',
          },
          {
            label: 'Remaining Budget',
            value: formatCurrency(remaining, project.currency),
            icon: PiggyBank,
            color: remaining >= 0 ? 'text-emerald-400' : 'text-danger',
          },
          {
            label: 'Burn Rate',
            value: burnRate > 0 ? `${formatCurrency(burnRate, project.currency)}/day` : '—',
            icon: Activity,
            color: 'text-gold-400',
          },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted mb-1">{label}</p>
                <p className="text-lg font-bold">{value}</p>
              </div>
              <Icon size={18} className={color} />
            </div>
          </Card>
        ))}
      </motion.div>

      {/* Budget Progress */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-sm">Budget Usage</h3>
            <span className="text-sm font-medium">
              {formatCurrency(expenses, project.currency)} /{' '}
              {formatCurrency(project.budget, project.currency)}
            </span>
          </div>
          <ProgressBar value={budgetPct} size="lg" variant={budgetVariant} showLabel />
          {projectedOverUnder !== 0 && burnRate > 0 && (
            <p
              className={`text-xs mt-2 ${
                projectedOverUnder >= 0 ? 'text-emerald-400' : 'text-danger'
              }`}
            >
              Projected {projectedOverUnder >= 0 ? 'underspend' : 'overspend'}:{' '}
              {formatCurrency(Math.abs(projectedOverUnder), project.currency)}
            </p>
          )}
        </Card>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Transactions */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Transactions</h2>
            <Button size="sm" onClick={() => setShowTxForm(true)}>
              <Plus size={14} /> Add
            </Button>
          </div>
          {transactions.length === 0 ? (
            <EmptyState message="No transactions yet. Add your first one." />
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-2"
            >
              {transactions.map((tx, i) => {
                // Running total up to this transaction
                const txsUpTo = transactions.slice(0, i + 1);
                const runningIncome = txsUpTo
                  .filter((t) => t.type === 'Income')
                  .reduce((s, t) => s + t.amount, 0);
                const runningExpenses = txsUpTo
                  .filter((t) => t.type === 'Expense')
                  .reduce((s, t) => s + t.amount, 0);
                const runningNet = runningIncome - runningExpenses;

                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <Card className="!p-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-1 h-10 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor:
                              tx.type === 'Income'
                                ? '#10b981'
                                : CATEGORY_COLORS[tx.category],
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm truncate">
                              {tx.description}
                            </p>
                            <Badge className="bg-emerald-900/30 text-emerald-400 text-[10px]">
                              {tx.category}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted">
                            <span>{formatDate(tx.date)}</span>
                            {tx.receiptUrl && (
                              <a
                                href={tx.receiptUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-info hover:underline flex items-center gap-0.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                Receipt <ExternalLink size={10} />
                              </a>
                            )}
                            {tx.notes && (
                              <span className="truncate max-w-[150px]">
                                {tx.notes}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p
                            className={`font-semibold text-sm ${
                              tx.type === 'Income'
                                ? 'text-emerald-400'
                                : 'text-foreground'
                            }`}
                          >
                            {tx.type === 'Income' ? '+' : '-'}
                            {formatCurrency(tx.amount, project.currency)}
                          </p>
                          <p className="text-[10px] text-muted">
                            Net: {formatCurrency(runningNet, project.currency)}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteTx(tx.id)}
                          className="text-muted hover:text-danger transition-colors cursor-pointer p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>

        {/* Sidebar: Category + Monthly breakdown */}
        <div className="space-y-6">
          {/* Category Breakdown */}
          {sortedCategories.length > 0 && (
            <Card>
              <h3 className="font-semibold text-sm mb-3">
                Spending by Category
              </h3>
              <div className="space-y-3">
                {sortedCategories.map(([cat, amount]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full inline-block"
                          style={{
                            backgroundColor:
                              CATEGORY_COLORS[
                                cat as keyof typeof CATEGORY_COLORS
                              ],
                          }}
                        />
                        {cat}
                      </span>
                      <span className="text-muted">
                        {formatCurrency(amount, project.currency)} (
                        {percentOf(amount, expenses)}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={amount}
                      max={expenses}
                      size="sm"
                      barClassName="!bg-emerald-600"
                    />
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Monthly Breakdown */}
          {Object.keys(monthlyData).length > 0 && (
            <Card>
              <h3 className="font-semibold text-sm mb-3">Monthly Breakdown</h3>
              <div className="space-y-3">
                {Object.entries(monthlyData).map(([month, data]) => (
                  <div key={month} className="text-sm">
                    <p className="font-medium text-xs text-muted mb-1">
                      {month}
                    </p>
                    <div className="flex justify-between">
                      <span className="text-emerald-400">
                        +{formatCurrency(data.income, project.currency)}
                      </span>
                      <span className="text-danger">
                        -{formatCurrency(data.expenses, project.currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Net Summary */}
          <Card>
            <h3 className="font-semibold text-sm mb-2">Net Position</h3>
            <p
              className={`text-2xl font-bold ${
                net >= 0 ? 'text-emerald-400' : 'text-danger'
              }`}
            >
              {formatCurrency(net, project.currency)}
            </p>
            <p className="text-xs text-muted mt-1">
              {income > 0
                ? `${percentOf(expenses, income)}% of income spent`
                : 'No income recorded'}
            </p>
          </Card>
        </div>
      </div>

      <TransactionForm
        open={showTxForm}
        onClose={() => setShowTxForm(false)}
        onSave={handleAddTx}
        projectId={id}
      />

      {showEditForm && (
        <ProjectForm
          open={showEditForm}
          onClose={() => setShowEditForm(false)}
          onSave={handleEditProject}
          project={project}
        />
      )}
    </div>
  );
}
