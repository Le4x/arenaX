import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';
import { TeamAvatar } from './team-avatar';
import { ScoreBadge } from './score-badge';
import type { LeaderboardEntry } from '@arena/shared';

export interface LeaderboardProps {
  entries: LeaderboardEntry[];
  className?: string;
  topN?: number;
  animated?: boolean;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  entries,
  className,
  topN,
  animated = true,
}) => {
  const displayEntries = topN ? entries.slice(0, topN) : entries;

  return (
    <div className={cn('space-y-2', className)}>
      {displayEntries.map((entry, index) => (
        <motion.div
          key={entry.teamId}
          layout={animated}
          initial={animated ? { opacity: 0, x: -20 } : undefined}
          animate={animated ? { opacity: 1, x: 0 } : undefined}
          transition={{ delay: index * 0.1 }}
          className={cn(
            'flex items-center gap-4 p-4 rounded-lg',
            'bg-white shadow-md hover:shadow-lg transition-shadow',
            entry.rank === 1 && 'ring-2 ring-evoludream-gold bg-gradient-to-r from-yellow-50',
            entry.rank === 2 && 'ring-2 ring-gray-400',
            entry.rank === 3 && 'ring-2 ring-orange-400'
          )}
        >
          {/* Rank */}
          <div
            className={cn(
              'flex-shrink-0 w-12 h-12 rounded-full',
              'flex items-center justify-center',
              'font-bold text-xl',
              entry.rank === 1 && 'bg-evoludream-gold text-white',
              entry.rank === 2 && 'bg-gray-400 text-white',
              entry.rank === 3 && 'bg-orange-400 text-white',
              entry.rank > 3 && 'bg-gray-200 text-gray-700'
            )}
          >
            {entry.rank}
          </div>

          {/* Avatar */}
          <TeamAvatar name={entry.teamName} color={entry.color} avatar={entry.avatar} size="md" />

          {/* Team Name */}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-lg truncate">{entry.teamName}</div>
            {entry.change !== 0 && (
              <div
                className={cn(
                  'text-sm font-medium',
                  entry.change > 0 && 'text-green-500',
                  entry.change < 0 && 'text-red-500'
                )}
              >
                {entry.change > 0 ? '↑' : '↓'} {Math.abs(entry.change)}
              </div>
            )}
          </div>

          {/* Score */}
          <ScoreBadge score={entry.score} size="sm" />
        </motion.div>
      ))}
    </div>
  );
};
