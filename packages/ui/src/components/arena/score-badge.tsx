import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

export interface ScoreBadgeProps {
  score: number;
  delta?: number;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ScoreBadge: React.FC<ScoreBadgeProps> = ({
  score,
  delta,
  className,
  size = 'md',
}) => {
  const [showDelta, setShowDelta] = React.useState(false);

  React.useEffect(() => {
    if (delta && delta !== 0) {
      setShowDelta(true);
      const timer = setTimeout(() => setShowDelta(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [delta]);

  const sizeClasses = {
    sm: 'text-lg px-3 py-1',
    md: 'text-2xl px-4 py-2',
    lg: 'text-4xl px-6 py-3',
  };

  return (
    <div className={cn('relative inline-block', className)}>
      <motion.div
        className={cn(
          'rounded-full bg-gradient-to-r from-evoludream-violet to-evoludream-gold',
          'text-white font-bold tabular-nums',
          sizeClasses[size]
        )}
        animate={delta ? { scale: [1, 1.2, 1] } : undefined}
        transition={{ duration: 0.3 }}
      >
        {score.toLocaleString()}
      </motion.div>

      <AnimatePresence>
        {showDelta && delta !== undefined && delta !== 0 && (
          <motion.div
            className={cn(
              'absolute -top-8 left-1/2 -translate-x-1/2',
              'text-2xl font-bold',
              delta > 0 ? 'text-green-500' : 'text-red-500'
            )}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {delta > 0 ? '+' : ''}
            {delta}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
