import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface SkeletonCardProps {
  title?: string;
  description?: string;
  height?: string;
}

export default function SkeletonCard({ 
  title = 'Loading...', 
  description = 'Fetching data from server',
  height = 'h-[400px]'
}: SkeletonCardProps) {
  return (
    <Card className={`${height} flex flex-col`}>
      <CardHeader className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-[180px]" />
            <Skeleton className="h-4 w-[240px]" />
          </div>
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col items-center justify-center space-y-4">
        <div className="flex items-center gap-3 text-muted-foreground">
          <div className="h-4 w-4 rounded-full bg-blue-500/20 animate-pulse" />
          <span className="text-sm">{title}</span>
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
        
        {/* Skeleton content */}
        <div className="w-full space-y-3 pt-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-8 w-3/4 mx-auto" />
          <Skeleton className="h-8 w-1/2 mx-auto" />
        </div>
      </CardContent>
    </Card>
  );
}
