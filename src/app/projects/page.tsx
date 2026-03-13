'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Plus, Search, Download } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectForm } from '@/components/project-form';
import {
  Project,
  ProjectStatus,
  PROJECT_STATUSES,
  STATUS_COLORS,
} from '@/lib/types';
import {
  getProjects,
  addProject,
  getProjectFinancials,
  exportAllCSV,
} from '@/lib/store';
import { formatCurrency, formatDate, percentOf } from '@/lib/utils';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'All'>(
    'All'
  );

  useEffect(() => {
    setProjects(getProjects());
  }, []);

  const handleAddProject = useCallback((project: Project) => {
    addProject(project);
    setProjects(getProjects());
  }, []);

  const handleExportAll = () => {
    const csv = exportAllCSV();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fintrack-all-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = projects.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.clientName.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === 'All' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted text-sm mt-0.5">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {projects.length > 0 && (
            <Button variant="gold" onClick={handleExportAll}>
              <Download size={16} /> Export
            </Button>
          )}
          <Button onClick={() => setShowForm(true)}>
            <Plus size={16} /> New
          </Button>
        </div>
      </div>

      {projects.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ProjectStatus | 'All')
            }
            className="sm:w-40"
          >
            <option value="All">All Status</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}

      {projects.length === 0 ? (
        <EmptyState />
      ) : filtered.length === 0 ? (
        <EmptyState message="No projects match your filters." />
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-3"
        >
          {filtered.map((project, i) => {
            const fin = getProjectFinancials(project.id);
            const spent = fin.expenses;
            const budgetPct = percentOf(spent, project.budget);
            const remaining = project.budget - spent;
            const variant =
              budgetPct > 90
                ? 'danger'
                : budgetPct > 70
                  ? 'warning'
                  : 'default';

            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link href={`/projects/${project.id}`}>
                  <Card hover>
                    <div className="flex flex-col gap-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold">{project.name}</h3>
                            <Badge className={STATUS_COLORS[project.status]}>
                              {project.status}
                            </Badge>
                          </div>
                          {project.clientName && (
                            <p className="text-sm text-muted">
                              {project.clientName}
                            </p>
                          )}
                          {project.tags.length > 0 && (
                            <div className="flex gap-1 mt-1.5">
                              {project.tags.map((tag) => (
                                <Badge
                                  key={tag}
                                  className="bg-emerald-900/30 text-emerald-400"
                                >
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="text-right text-sm">
                          <p className="text-muted text-xs">Budget</p>
                          <p className="font-bold text-lg">
                            {formatCurrency(project.budget, project.currency)}
                          </p>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-muted mb-1">
                          <span>
                            Spent: {formatCurrency(spent, project.currency)} (
                            {budgetPct}%)
                          </span>
                          <span>
                            Remaining:{' '}
                            {formatCurrency(remaining, project.currency)}
                          </span>
                        </div>
                        <ProgressBar value={budgetPct} size="sm" variant={variant} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted">
                        <span>
                          {formatDate(project.startDate)}
                          {project.endDate &&
                            ` → ${formatDate(project.endDate)}`}
                        </span>
                        <span>
                          {fin.transactions.length} transaction
                          {fin.transactions.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <ProjectForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSave={handleAddProject}
      />
    </div>
  );
}
