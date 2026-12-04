import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart as BarChartIcon } from 'lucide-react';

interface PlaceholderCardProps {
  title: string;
  description: string;
  height?: string;
}

export default function PlaceholderCard({ title, description, height = 'h-64' }: PlaceholderCardProps) {
  return (
    <Card className={height}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription className="text-xs">{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center h-full">
        <BarChartIcon className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-sm text-muted-foreground text-center">
          Component coming soon
        </p>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Will be populated with real data from API
        </p>
      </CardContent>
    </Card>
  );
}
