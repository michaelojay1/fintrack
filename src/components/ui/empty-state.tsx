'use client';

import { motion } from 'framer-motion';
import { FolderOpen } from 'lucide-react';

interface EmptyStateProps {
  message?: string;
  icon?: React.ReactNode;
}

export function EmptyState({
  message = 'Your projects deserve financial clarity. Start tracking.',
  icon,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="mb-6 rounded-full bg-emerald-900/30 p-6">
        {icon || <FolderOpen size={48} className="text-emerald-500/50" />}
      </div>
      <p className="text-muted text-lg max-w-md leading-relaxed">{message}</p>
    </motion.div>
  );
}
