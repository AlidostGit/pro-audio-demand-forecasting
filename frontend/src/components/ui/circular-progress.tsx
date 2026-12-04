'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface CircularProgressProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  children?: React.ReactNode;
  color?: 'green' | 'blue' | 'yellow' | 'red' | 'purple';
}

const CircularProgress = React.forwardRef<HTMLDivElement, CircularProgressProps>(
  ({ value, size = 120, strokeWidth = 8, className, children, color = 'blue' }, ref) => {
    const normalizedValue = Math.min(Math.max(value, 0), 100);
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const strokeDasharray = `${circumference} ${circumference}`;
    const strokeDashoffset = circumference - (normalizedValue / 100) * circumference;

    const getColorClasses = (color: string) => {
      switch (color) {
        case 'green':
          return {
            progress: 'stroke-green-500',
            background: 'stroke-green-100',
            shadow: 'drop-shadow-sm',
          };
        case 'blue':
          return {
            progress: 'stroke-blue-500',
            background: 'stroke-blue-100',
            shadow: 'drop-shadow-sm',
          };
        case 'yellow':
          return {
            progress: 'stroke-yellow-500',
            background: 'stroke-yellow-100',
            shadow: 'drop-shadow-sm',
          };
        case 'red':
          return {
            progress: 'stroke-red-500',
            background: 'stroke-red-100',
            shadow: 'drop-shadow-sm',
          };
        case 'purple':
          return {
            progress: 'stroke-purple-500',
            background: 'stroke-purple-100',
            shadow: 'drop-shadow-sm',
          };
        default:
          return {
            progress: 'stroke-blue-500',
            background: 'stroke-blue-100',
            shadow: 'drop-shadow-sm',
          };
      }
    };

    const colors = getColorClasses(color);

    return (
      <div ref={ref} className={cn('relative', className)} style={{ width: size, height: size }}>
        <svg
          className="transform -rotate-90"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
        >
          {/* Background circle */}
          <circle
            className={cn(colors.background)}
            strokeWidth={strokeWidth}
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
          {/* Progress circle */}
          <circle
            className={cn(colors.progress, colors.shadow, 'transition-all duration-1000 ease-out')}
            strokeWidth={strokeWidth}
            strokeDasharray={strokeDasharray}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
        </svg>
        {/* Content in center */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            {children}
          </div>
        </div>
      </div>
    );
  }
);

CircularProgress.displayName = 'CircularProgress';

export { CircularProgress };