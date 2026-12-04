'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface MaseComplianceData {
  overall: {
    compliance_percentage: number;
  };
  flagship: {
    compliance_percentage: number;
  };
  core: {
    compliance_percentage: number;
  };
  longtail: {
    compliance_percentage: number;
  };
  phase_info: {
    phase: string;
    deployment_date: string;
    target_compliance: number;
  };
}

interface Phase1BSuccessBannerProps {
  maseData?: MaseComplianceData | null;
  loading?: boolean;
}

export default function Phase1BSuccessBanner({ maseData, loading }: Phase1BSuccessBannerProps) {
  // Don't render if loading or no data
  if (loading || !maseData) {
    return null;
  }

  const overallCompliance = maseData.overall.compliance_percentage;
  const targetCompliance = maseData.phase_info.target_compliance;
  const isSuccess = overallCompliance >= targetCompliance;

  return (
    <Card className="border-l-4 border-l-green-500 bg-gradient-to-r from-green-50 to-emerald-50 shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          
          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-semibold text-green-900">
                Forecast Compliance
              </h3>
              <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                {isSuccess ? 'Target met' : 'Below target'}
              </span>
            </div>
            
            <p className="text-sm text-green-800 mb-3">
              MASE compliance is <span className="font-bold text-green-900">{overallCompliance}%</span>
              {' '}against a target of <span className="font-semibold">{targetCompliance}%</span>.
            </p>

            {/* Tier Breakdown */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col">
                <span className="text-xs text-green-700 font-medium mb-1">Flagship</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-bold text-green-900">
                    {maseData.flagship.compliance_percentage}%
                  </span>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="text-xs text-green-700 font-medium mb-1">Core</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-bold text-green-900">
                    {maseData.core.compliance_percentage}%
                  </span>
                </div>
              </div>

              <div className="flex flex-col">
                <span className="text-xs text-green-700 font-medium mb-1">LongTail</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-bold text-green-900">
                    {maseData.longtail.compliance_percentage}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Achievement Badge */}
          <div className="flex-shrink-0">
            <div className="flex flex-col items-center gap-1 rounded-lg bg-green-100 px-3 py-2">
              <span className="text-xs font-semibold text-green-900">Target</span>
              <span className="text-sm font-bold text-green-700">{isSuccess ? 'Met' : 'Not met'}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
