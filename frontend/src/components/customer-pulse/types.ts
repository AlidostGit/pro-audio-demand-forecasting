export interface CustomerPulseFiltersState {
  timePeriod: '3m' | '6m' | '12m' | 'all';
  brand: string | null;
  category: string | null;
  region: string | null;
  customer: string | null;
  model: string | null;
}
