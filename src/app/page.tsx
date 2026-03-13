'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Plus, TrendingUp, TrendingDown, Wallet, FolderKanban } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectForm } from '@/components/project-form';
import { Project, STATUS_COLORS, CURRENCIES } from '@/lib/types';
import { getProjects, addProject, getProjectFinancials } from '@/lib/store';
import { formatCurrency, percentOf } from '@/lib/utils';

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function Dashboard() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  const handleAddProject = useCallback((project: Project) => {
    addProject(project);
    setProjects(getProjects());
  }, []);

  // Aggregate stats (convert all to a "display" currency — just sum raw for simplicity)
  const stats = projects.reduce(
    (acc, p) => {
      const fin = getProjectFinancials(p.id);
      acc.totalBudget += p.budget;
      acc.totalIncome += fin.income;
      acc.totalExpenses += fin.expenses;
      return acc;
    },
    { totalBudget: 0, totalIncome: 0, totalExpenses: 0 }
  );

  const statCards = [
    {
      label: 'Total Budget',
      value: stats.totalBudget,
      icon: Wallet,
      color: 'text-emerald-400',
    },
    {
      label: 'Total Income',
      value: stats.totalIncome,
      icon: TrendingUp,
      color: 'text-emerald-400',
    },
    {
      label: 'Total Expenses',
      value: stats.totalExpenses,
      icon: TrendingDown,
      color: 'text-danger',
    },
    {
      label: 'Projects',
      value: projects.length,
      icon: FolderKanban,
      color: 'text-gold-400',
      raw: true,
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted text-sm mt-0.5">Your financial overview</p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus size={16} /> New Project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Stat cards */}
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8"
          >
            {statCards.map(({ label, value, icon: Icon, color, raw }) => (
              <motion.div key={label} variants={fadeUp}>
                <Card>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-muted mb-1">{label}</p>
                      <p className="text-xl font-bold">
                        {raw ? value : formatCurrency(value, 'GBP')}
                      </p>
                    </div>
                    <Icon size={20} className={color} />
                  </div>
                </Card>
              </motion.div>
            ))}
          </motion.div>

          {/* Project list */}
          <h2 className="text-lg font-semibold mb-3">Projects</h2>
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="space-y-3"
          >
            {projects.map((project) => {
              const fin = getProjectFinancials(project.id);
              const spent = fin.expenses;
              const budgetPct = percentOf(spent, project.budget);
              const variant =
                budgetPct > 90
                  ? 'danger'
                  : budgetPct > 70
                    ? 'warning'
                    : 'default';

              return (
                <motion.div key={project.id} variants={fadeUp}>
                  <Link href={`/projects/${project.id}`}>
                    <Card hover>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold truncate">
                              {project.name}
                            </h3>
                            <Badge
                              className={STATUS_COLORS[project.status]}
                            >
                              {project.status}
                            </Badge>
                          </div>
                          {project.clientName && (
                            <p className="text-sm text-muted truncate">
                              {project.clientName}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-6 text-sm">
                          <div>
                            <p className="text-muted text-xs">Budget</p>
                            <p className="font-medium">
                              {formatCurrency(
                                project.budget,
                                project.currency
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted text-xs">Spent</p>
                            <p className="font-medium">
                              {formatCurrency(spent, project.currency)}
                            </p>
                          </div>
                          <div className="w-24">
                            <p className="text-muted text-xs mb-1">
                              {budgetPct}%
                            </p>
                            <ProgressBar
                              value={budgetPct}
                              size="sm"
                              variant={variant}
                            />
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </>
      )}

      <ProjectForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleAddProject}
      />
    </div>
  );
}
