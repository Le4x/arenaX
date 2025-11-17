import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export interface TimerDisplayProps {
  seconds: number;
  totalSeconds: number;
  className?: string;
  showProgress?: boolean;
  urgent?: boolean;
}

export const TimerDisplay: React.FC<TimerDisplayProps> = ({
  seconds,
  totalSeconds,
  className,
  showProgress = true,
  urgent = false,
}) => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const percentage = (seconds / totalSeconds) * 100;

  // Devient urgent quand < 10 secondes
  const isUrgent = urgent || seconds < 10;

  return (
    <div className={cn('relative', className)}>
      <motion.div
        className={cn(
          'text-6xl font-bold tabular-nums',
          isUrgent && 'text-red-500',
          !isUrgent && 'text-evoludream-violet'
        )}
        animate={isUrgent ? { scale: [1, 1.1, 1] } : undefined}
        transition={isUrgent ? { duration: 1, repeat: Infinity } : undefined}
      >
        {minutes > 0 && (
          <>
            {minutes}
            <span className="text-4xl">:</span>
          </>
        )}
        {secs.toString().padStart(2, '0')}
      </motion.div>

      {showProgress && (
        <div className="mt-4 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            className={cn(
              'h-full transition-colors duration-300',
              isUrgent ? 'bg-red-500' : 'bg-evoludream-violet'
            )}
            initial={{ width: '100%' }}
            animate={{ width: `${percentage}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      )}
    </div>
  );
};
