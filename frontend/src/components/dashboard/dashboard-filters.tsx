import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { API_BASE } from '@/lib/apiBase';

interface DashboardFiltersProps {
  brand: string;
  setBrand: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
}

interface Brand {
  value: string;
  label: string;
  count?: number;
}

interface Category {
  value: string;
  label: string;
  itemCount?: number;
  skuCount?: number;
}

export default function DashboardFilters({ brand, setBrand, category, setCategory }: DashboardFiltersProps) {
  // Fetch brands from backend
  const { data: brandsData, isLoading: brandsLoading } = useQuery<{ brands: Brand[] }>({
    queryKey: ['dashboard-filter-brands'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/dashboard/order-status-brands`);
      if (!response.ok) throw new Error('Failed to fetch brands');
      return response.json();
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });

  // Fetch categories from backend (cascading - depends on brand selection)
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery<{ categories: Category[] }>({
    queryKey: ['dashboard-filter-categories', brand],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brand && brand !== 'All') {
        params.append('brand', brand);
      }
      const url = `${API_BASE}/dashboard/filters/categories${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch categories');
      return response.json();
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });

  const brands = brandsData?.brands || [];
  const categories = categoriesData?.categories || [];

  // Reset category to "All" when brand changes (cascading filter behavior)
  useEffect(() => {
    if (brand && categories.length > 0) {
      // Check if current category is still valid for this brand
      const categoryExists = categories.some(cat => cat.value === category);
      if (!categoryExists && category !== 'All') {
        setCategory('All');
      }
    }
  }, [brand, categories, category, setCategory]);

  return (
    <div className="flex items-center gap-4">
      {/* Brand Filter */}
      <Select value={brand} onValueChange={setBrand} disabled={brandsLoading}>
        <SelectTrigger className="w-[200px] h-9">
          <SelectValue placeholder={brandsLoading ? "Loading..." : "Select Brand"} />
        </SelectTrigger>
        <SelectContent>
          {brands.map((brandItem) => (
            <SelectItem key={brandItem.value} value={brandItem.value}>
              {brandItem.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Category Filter */}
      <Select value={category} onValueChange={setCategory} disabled={categoriesLoading}>
        <SelectTrigger className="w-[200px] h-9">
          <SelectValue placeholder={categoriesLoading ? "Loading..." : "Select Category"} />
        </SelectTrigger>
        <SelectContent>
          {categories.map((categoryItem) => (
            <SelectItem key={categoryItem.value} value={categoryItem.value}>
              {categoryItem.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
