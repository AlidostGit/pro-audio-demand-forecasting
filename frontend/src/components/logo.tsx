'use client';

import { cn } from '@/lib/utils';
import React from 'react';

export function Logo({ className }: { className?: string }) {
  const logoTextStyle: React.CSSProperties = {
    fontFamily: "'Arial', 'Helvetica', sans-serif",
    fontSize: '72px',
    fontWeight: 600,
    textAnchor: 'start',
    dominantBaseline: 'central',
  };

  return (
    <svg
      viewBox="0 0 900 200"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(className)}
    >
      <text x="200" y="100" style={logoTextStyle}>
        <tspan fill="hsl(var(--sidebar-foreground))">Pro Audio Forecast</tspan>
      </text>
    </svg>
  );
}
