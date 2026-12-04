'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface ChartSkeletonProps {
  title: string;
  description: string;
  showStats?: boolean;
}

export default function ChartSkeleton({ title, description, showStats = false }: ChartSkeletonProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {title}
          <div className="ml-auto">
            <Skeleton className="h-4 w-4 rounded-full animate-pulse" />
          </div>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {showStats && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-6 w-24" />
              </div>
            ))}
          </div>
        )}
        
        <div className="h-[280px] w-full flex flex-col items-center justify-center border border-dashed rounded-lg bg-muted/10">
          {/* Animated chart skeleton */}
          <div className="flex items-end justify-center gap-2 h-40 w-full px-8">
            {[40, 60, 45, 70, 55, 80, 65, 50, 75, 60].map((height, i) => (
              <div
                key={i}
                className="flex-1 bg-gradient-to-t from-primary/20 to-primary/5 rounded-t animate-pulse"
                style={{
                  height: `${height}%`,
                  animationDelay: `${i * 0.1}s`,
                  animationDuration: '1.5s'
                }}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground mt-4 animate-pulse">
            Loading data from database...
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
