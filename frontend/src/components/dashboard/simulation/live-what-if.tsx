'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { DollarSign, Package, Percent, TrendingUp, ArrowRight, Info } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

// Type definitions
interface ScenarioLever {
    key: string;
    name: string;
    value: number;
    min: number;
    max: number;
    step: number;
    disabled?: boolean;
    disabledReason?: string;
}

interface ScenarioResult {
    revenueImpact: number;
    marginImpact: number;
    quotaAttainmentPct: number;
    inventoryBurnPct: number;
}

// KPI Card Component
function KpiCard({ 
    title, 
    value, 
    icon: Icon, 
    iconColor 
}: { 
    title: string; 
    value: string; 
    icon: any; 
    iconColor?: string;
}) {
    return (
        <Card>
            <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-muted-foreground">{title}</p>
                    <Icon className={`h-4 w-4 ${iconColor || 'text-muted-foreground'}`} />
                </div>
                <p className="text-2xl font-bold">{value}</p>
            </CardContent>
        </Card>
    );
}

// Initial levers configuration (based on assumptions)
const initialLevers: ScenarioLever[] = [
    {
        key: 'promoUplift',
        name: 'Promo Uplift',
        value: 5,
        min: 0,
        max: 20,
        step: 1,
    },
    {
        key: 'leadTimeDays',
        name: 'Lead Time Days',
        value: 28,
        min: 7,
        max: 90,
        step: 1,
        disabled: true,
        disabledReason: 'Based on historical assumptions - not available in current dataset',
    },
    {
        key: 'supplierFillRate',
        name: 'Supplier Fill Rate',
        value: 92,
        min: 70,
        max: 100,
        step: 1,
    },
    {
        key: 'priceChangePct',
        name: 'Price Change %',
        value: 0,
        min: -20,
        max: 20,
        step: 1,
    },
];

export default function LiveWhatIf() {
    const [levers, setLevers] = useState<ScenarioLever[]>(initialLevers);
    const [results, setResults] = useState<ScenarioResult | null>(null);
    const [isSimulating, setIsSimulating] = useState(false);

    // Simulate scenario based on lever values
    const runScenario = useCallback((currentLevers: ScenarioLever[]): ScenarioResult => {
        // Get lever values
        const promoUplift = currentLevers.find(l => l.key === 'promoUplift')?.value ?? 0;
        const leadTime = currentLevers.find(l => l.key === 'leadTimeDays')?.value ?? 28;
        const fillRate = currentLevers.find(l => l.key === 'supplierFillRate')?.value ?? 92;
        const priceChange = currentLevers.find(l => l.key === 'priceChangePct')?.value ?? 0;

        // Business logic calculations (simplified model)
        // Revenue Impact: Promo increases demand, price changes affect revenue directly
        const revenueImpact = (promoUplift * 0.3) + (priceChange * 0.8);
        
        // Margin Impact: Promos reduce margin, price changes affect margin
        const marginImpact = (promoUplift * -0.1) + (priceChange * 0.6);
        
        // Quota Attainment: Affected by fill rate and promo uplift
        const baseQuota = 94;
        const quotaAttainmentPct = Math.min(100, baseQuota + (fillRate - 92) * 0.5 + promoUplift * 0.4);
        
        // Inventory Burn: Affected by promo and fill rate
        const baseInventoryBurn = 96;
        const inventoryBurnPct = Math.min(100, baseInventoryBurn + promoUplift * 0.3 - (100 - fillRate) * 0.2);

        return {
            revenueImpact: Number(revenueImpact.toFixed(1)),
            marginImpact: Number(marginImpact.toFixed(1)),
            quotaAttainmentPct: Number(quotaAttainmentPct.toFixed(0)),
            inventoryBurnPct: Number(inventoryBurnPct.toFixed(0)),
        };
    }, []);

    // Run simulation when levers change
    useEffect(() => {
        setIsSimulating(true);
        const timer = setTimeout(() => {
            const result = runScenario(levers);
            setResults(result);
            setIsSimulating(false);
        }, 200);

        return () => clearTimeout(timer);
    }, [levers, runScenario]);

    const handleSliderChange = (key: string, value: number[]) => {
        setLevers(prevLevers =>
            prevLevers.map(lever =>
                lever.key === key ? { ...lever, value: value[0] } : lever
            )
        );
    };

    const getBenefitAndRisk = () => {
        const promoUplift = levers.find(l => l.key === 'promoUplift')?.value ?? 0;
        const priceChange = levers.find(l => l.key === 'priceChangePct')?.value ?? 0;
        const fillRate = levers.find(l => l.key === 'supplierFillRate')?.value ?? 92;

        if (promoUplift > 5) {
            return `Benefit: Increased demand forecast by ${(promoUplift * 40).toFixed(0)} units. Risk: Raised margin at risk by $${((promoUplift - 5) * 30).toFixed(0)}K.`;
        }
        if (priceChange < -5) {
            return `Benefit: Increased unit velocity by ${(Math.abs(priceChange) * 2).toFixed(0)}%. Risk: Reduced total margin by $${(Math.abs(priceChange) * 15).toFixed(0)}K.`;
        }
        if (fillRate < 85) {
            return `Risk: Low fill rate may cause stockouts. Benefit: Opportunity to improve supplier performance.`;
        }
        return "Adjust levers to see potential trade-offs.";
    };

    return (
        <Card className="flex-shrink-0">
            <CardHeader>
                <CardTitle>Live "What-If" Scenario Planner</CardTitle>
                <CardDescription>Instantly simulate the impact of business decisions on key outcomes.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                    {/* Levers */}
                    <div className="space-y-6">
                        {levers.map(lever => (
                            <div key={lever.key} className={lever.disabled ? 'opacity-50' : ''}>
                                <div className="flex justify-between items-baseline mb-2">
                                    <div className="flex items-center gap-2">
                                        <label className="text-sm font-medium">{lever.name}</label>
                                        {lever.disabled && (
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger>
                                                        <Info className="h-3 w-3 text-muted-foreground" />
                                                    </TooltipTrigger>
                                                    <TooltipContent className="max-w-xs">
                                                        <p className="text-xs">{lever.disabledReason}</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        )}
                                    </div>
                                    <span className="text-sm font-bold text-primary">
                                        {lever.value}
                                        {lever.key.includes('Pct') ? '%' : lever.key.includes('Days') ? 'd' : ''}
                                    </span>
                                </div>
                                <Slider
                                    value={[lever.value]}
                                    min={lever.min}
                                    max={lever.max}
                                    step={lever.step}
                                    onValueChange={(val) => handleSliderChange(lever.key, val)}
                                    disabled={lever.disabled}
                                    className={lever.disabled ? 'cursor-not-allowed' : ''}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Results */}
                    <div className={`grid grid-cols-2 gap-4 transition-opacity duration-300 ${isSimulating ? 'opacity-50' : 'opacity-100'}`}>
                        {isSimulating && !results ? (
                            <>
                                <Skeleton className="h-[90px]" />
                                <Skeleton className="h-[90px]" />
                                <Skeleton className="h-[90px]" />
                                <Skeleton className="h-[90px]" />
                            </>
                        ) : (
                            <>
                                <KpiCard 
                                    title="Revenue Impact" 
                                    value={`${results?.revenueImpact ?? 0}%`} 
                                    icon={DollarSign} 
                                    iconColor={(results?.revenueImpact ?? 0) >= 0 ? 'text-green-600' : 'text-red-500'} 
                                />
                                <KpiCard 
                                    title="Margin Impact" 
                                    value={`${results?.marginImpact ?? 0}%`} 
                                    icon={TrendingUp} 
                                    iconColor={(results?.marginImpact ?? 0) >= 0 ? 'text-green-600' : 'text-red-500'}
                                />
                                <KpiCard 
                                    title="Quota Attainment" 
                                    value={`${results?.quotaAttainmentPct ?? 0}%`} 
                                    icon={Percent} 
                                />
                                <KpiCard 
                                    title="Inventory Burn" 
                                    value={`${results?.inventoryBurnPct ?? 0}%`} 
                                    icon={Package} 
                                />
                            </>
                        )}
                    </div>
                </div>
                
                {/* Trade-Off Analysis */}
                <div className="mt-6 border-t pt-4">
                    <h4 className="text-sm font-semibold mb-2">Trade-Off Analysis</h4>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary/50 p-3 rounded-lg">
                        <ArrowRight className="h-4 w-4 text-primary flex-shrink-0"/>
                        <p>{getBenefitAndRisk()}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
