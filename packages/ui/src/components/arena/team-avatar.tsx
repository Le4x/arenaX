import * as React from 'react';
import { cn } from '../../lib/utils';

export interface TeamAvatarProps {
  name: string;
  color: string;
  avatar?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export const TeamAvatar: React.FC<TeamAvatarProps> = ({
  name,
  color,
  avatar,
  size = 'md',
  className,
}) => {
  const sizeClasses = {
    sm: 'h-8 w-8 text-sm',
    md: 'h-12 w-12 text-base',
    lg: 'h-16 w-16 text-xl',
    xl: 'h-24 w-24 text-3xl',
  };

  const initials = name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center font-bold',
        'ring-2 ring-white shadow-lg',
        sizeClasses[size],
        className
      )}
      style={{ backgroundColor: color }}
    >
      {avatar ? (
        <img src={avatar} alt={name} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span className="text-white">{initials}</span>
      )}
    </div>
  );
};
