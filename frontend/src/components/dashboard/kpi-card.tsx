'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';

type KpiCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  tooltip?: string;
  change?: React.ReactNode;
  changeColor?: string;
  icon: LucideIcon;
  iconColor?: string;
  className?: string;
};

export default function KpiCard({ 
  title, 
  value, 
  subtitle,
  tooltip,
  change, 
  changeColor, 
  icon: Icon, 
  iconColor, 
  className 
}: KpiCardProps) {
  const isPlaceholder = value === 'Placeholder';
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});
  const [showTooltip, setShowTooltip] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  
  const handleMouseEnter = () => {
    if (cardRef.current && tooltip) {
      const rect = cardRef.current.getBoundingClientRect();
      const tooltipWidth = 384; // w-96 = 384px
      const tooltipHeight = 150; // approximate
      
      // Calculate left position, ensuring tooltip stays within viewport
      let left = rect.left + rect.width / 2;
      
      // Check if tooltip would overflow on the right
      if (left + tooltipWidth / 2 > window.innerWidth) {
        left = window.innerWidth - tooltipWidth / 2 - 16; // 16px padding from edge
      }
      
      // Check if tooltip would overflow on the left
      if (left - tooltipWidth / 2 < 0) {
        left = tooltipWidth / 2 + 16; // 16px padding from edge
      }
      
      // Determine if tooltip should be above or below
      const spaceAbove = rect.top;
      const spaceBelow = window.innerHeight - rect.bottom;
      
      let top;
      if (spaceAbove > tooltipHeight || spaceAbove > spaceBelow) {
        // Show above
        top = rect.top - 12; // 12px gap
      } else {
        // Show below
        top = rect.bottom + 12;
      }
      
      setTooltipStyle({
        left: `${left}px`,
        top: `${top}px`,
        transform: spaceAbove > tooltipHeight || spaceAbove > spaceBelow 
          ? 'translate(-50%, -100%)' 
          : 'translate(-50%, 0)',
      });
      setShowTooltip(true);
    }
  };
  
  const handleMouseLeave = () => {
    setShowTooltip(false);
  };
  
  return (
    <>
      <div 
        ref={cardRef} 
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative"
      >
        <Card className={cn("shadow-sm hover:shadow-md transition-shadow text-left w-full cursor-help", className)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground leading-tight">{title}</CardTitle>
            <Icon className={cn("h-5 w-5 flex-shrink-0 text-muted-foreground", iconColor)} />
          </CardHeader>
          <CardContent className="space-y-1">
            <div className={cn(
              "text-2xl font-bold",
              isPlaceholder && "text-muted-foreground/40 italic text-lg"
            )}>
              {value}
            </div>
            {subtitle && (
              <p className="text-xs text-muted-foreground leading-snug line-clamp-2">{subtitle}</p>
            )}
            {change && (
              <div className={cn('text-xs text-muted-foreground', changeColor)}>
                {change}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Tooltip with fixed positioning - always visible */}
      {tooltip && showTooltip && (
        <div 
          className="fixed z-[9999] w-96 max-w-[90vw] p-4 bg-gray-900 text-white rounded-lg shadow-2xl pointer-events-none"
          style={tooltipStyle}
        >
          <div className="font-bold text-sm mb-2">{title}</div>
          <div className="text-xs leading-relaxed whitespace-normal">{tooltip}</div>
        </div>
      )}
    </>
  );
}
