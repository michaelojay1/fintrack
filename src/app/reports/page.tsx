'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardTitle } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { BarChart3 } from 'lucide-react';
import { Project, Transaction, CATEGORY_COLORS, TransactionCategory } from '@/lib/types';
import { getProjects, getTransactions, getProjectFinancials } from '@/lib/store';
import { formatCurrency, percentOf, getMonthYear } from '@/lib/utils';

interface MonthlyRow {
  month: string;
  income: number;
  expenses: number;
}

interface ProjectComparison {
  project: Project;
  income: number;
  expenses: number;
  profit: number;
  profitPct: number;
}

export default function ReportsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    setProjects(getProjects());
    setTransactions(getTransactions());
  }, []);

  if (projects.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-2">Reports</h1>
        <EmptyState
          message="Add projects and transactions to see reports."
          icon={<BarChart3 size={48} className="text-emerald-500/50" />}
        />
      </div>
    );
  }

  // Monthly breakdown (all projects)
  const monthlyMap = transactions.reduce(
    (acc, t) => {
      const month = getMonthYear(t.date);
      if (!acc[month]) acc[month] = { income: 0, expenses: 0 };
      if (t.type === 'Income') acc[month].income += t.amount;
      else acc[month].expenses += t.amount;
      return acc;
    },
    {} as Record<string, { income: number; expenses: number }>
  );

  const monthlyRows: MonthlyRow[] = Object.entries(monthlyMap)
    .map(([month, data]) => ({ month, ...data }))
    .sort((a, b) => {
      const da = new Date(a.month);
      const db = new Date(b.month);
      return db.getTime() - da.getTime();
    });

  // Category breakdown (all)
  const categoryMap = transactions
    .filter((t) => t.type === 'Expense')
    .reduce(
      (acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      },
      {} as Record<string, number>
    );

  const totalExpenses = Object.values(categoryMap).reduce((s, v) => s + v, 0);
  const sortedCategories = Object.entries(categoryMap).sort(
    (a, b) => b[1] - a[1]
  );

  // Project comparison
  const comparisons: ProjectComparison[] = projects
    .map((p) => {
      const fin = getProjectFinancials(p.id);
      const profit = fin.income - fin.expenses;
      return {
        project: p,
        income: fin.income,
        expenses: fin.expenses,
        profit,
        profitPct: fin.income > 0 ? percentOf(profit, fin.income) : 0,
      };
    })
    .sort((a, b) => b.profit - a.profit);

  const maxExpense = Math.max(...comparisons.map((c) => c.expenses), 1);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-muted text-sm mt-0.5">
          Financial insights across all projects
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Monthly Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardTitle>Monthly Income vs Expenses</CardTitle>
            {monthlyRows.length === 0 ? (
              <p className="text-muted text-sm">No data yet.</p>
            ) : (
              <div className="space-y-4">
                {monthlyRows.map((row) => {
                  const maxVal = Math.max(row.income, row.expenses, 1);
                  return (
                    <div key={row.month}>
                      <p className="text-sm font-medium mb-2">{row.month}</p>
                      <div className="space-y-1.5">
                        <div>
                          <div className="flex justify-between text-xs mb-0.5">
                            <span className="text-emerald-400">Income</span>
                            <span className="text-muted">
                              {formatCurrency(row.income, 'GBP')}
                            </span>
                          </div>
                          <ProgressBar
                            value={row.income}
                            max={maxVal}
                            size="sm"
                            barClassName="!bg-emerald-500"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-0.5">
                            <span className="text-danger">Expenses</span>
                            <span className="text-muted">
                              {formatCurrency(row.expenses, 'GBP')}
                            </span>
                          </div>
                          <ProgressBar
                            value={row.expenses}
                            max={maxVal}
                            size="sm"
                            variant="danger"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </motion.div>

        {/* Category Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardTitle>Spending by Category</CardTitle>
            {sortedCategories.length === 0 ? (
              <p className="text-muted text-sm">No expenses recorded.</p>
            ) : (
              <div className="space-y-4">
                {sortedCategories.map(([cat, amount]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full inline-block"
                          style={{
                            backgroundColor:
                              CATEGORY_COLORS[cat as TransactionCategory],
                          }}
                        />
                        {cat}
                      </span>
                      <span className="text-muted">
                        {formatCurrency(amount, 'GBP')} ({percentOf(amount, totalExpenses)}
                        %)
                      </span>
                    </div>
                    <ProgressBar
                      value={amount}
                      max={totalExpenses}
                      size="sm"
                      barClassName="!bg-gold-400"
                    />
                  </div>
                ))}
                <div className="pt-2 border-t border-border text-sm flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatCurrency(totalExpenses, 'GBP')}</span>
                </div>
              </div>
            )}
          </Card>
        </motion.div>

        {/* Project Comparison */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-2"
        >
          <Card>
            <CardTitle>Project Comparison</CardTitle>
            <div className="overflow-x-auto">
              <div className="space-y-3 min-w-[500px]">
                {/* Header */}
                <div className="grid grid-cols-12 text-xs text-muted font-medium pb-2 border-b border-border">
                  <div className="col-span-3">Project</div>
                  <div className="col-span-2 text-right">Budget</div>
                  <div className="col-span-2 text-right">Income</div>
                  <div className="col-span-2 text-right">Expenses</div>
                  <div className="col-span-3 text-right">Profit / Margin</div>
                </div>
                {comparisons.map((c) => (
                  <div
                    key={c.project.id}
                    className="grid grid-cols-12 items-center text-sm"
                  >
                    <div className="col-span-3 truncate font-medium">
                      {c.project.name}
                    </div>
                    <div className="col-span-2 text-right text-muted">
                      {formatCurrency(c.project.budget, c.project.currency)}
                    </div>
                    <div className="col-span-2 text-right text-emerald-400">
                      {formatCurrency(c.income, c.project.currency)}
                    </div>
                    <div className="col-span-2 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <ProgressBar
                          value={c.expenses}
                          max={maxExpense}
                          size="sm"
                          className="w-16"
                        />
                        <span className="text-muted text-xs">
                          {formatCurrency(c.expenses, c.project.currency)}
                        </span>
                      </div>
                    </div>
                    <div className="col-span-3 text-right">
                      <span
                        className={`font-semibold ${
                          c.profit >= 0 ? 'text-emerald-400' : 'text-danger'
                        }`}
                      >
                        {formatCurrency(c.profit, c.project.currency)}
                      </span>
                      {c.income > 0 && (
                        <span className="text-xs text-muted ml-1">
                          ({c.profitPct}%)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
