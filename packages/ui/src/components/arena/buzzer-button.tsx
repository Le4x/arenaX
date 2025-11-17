import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

export interface BuzzerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  pressed?: boolean;
  teamColor?: string;
}

const BuzzerButton = React.forwardRef<HTMLButtonElement, BuzzerButtonProps>(
  ({ className, active = true, pressed = false, teamColor = '#9D4EDD', ...props }, ref) => {
    return (
      <motion.button
        ref={ref}
        disabled={!active || pressed}
        className={cn(
          'relative h-48 w-48 rounded-full font-bold text-2xl uppercase tracking-wider',
          'transition-all duration-200 shadow-2xl',
          'focus:outline-none focus:ring-4 focus:ring-offset-4',
          active && !pressed && 'cursor-pointer hover:scale-105',
          pressed && 'scale-95 opacity-50',
          !active && 'opacity-30 cursor-not-allowed',
          className
        )}
        style={{
          backgroundColor: teamColor,
          color: 'white',
        }}
        whileTap={active && !pressed ? { scale: 0.9 } : undefined}
        {...props}
      >
        <div className="absolute inset-0 rounded-full bg-white opacity-20" />
        <div className="relative z-10">
          {pressed ? 'Buzzé!' : active ? 'Buzzer' : 'Attendez...'}
        </div>
        {active && !pressed && (
          <motion.div
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: teamColor }}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.5, 0, 0.5],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}
      </motion.button>
    );
  }
);
BuzzerButton.displayName = 'BuzzerButton';

export { BuzzerButton };
