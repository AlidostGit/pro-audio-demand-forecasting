#!/usr/bin/env python3
"""
Category Baseline Forecasting Module - Phase 2 Implementation
Handles forecasting for new products using established SKUs in the same product family
"""

import pandas as pd
import numpy as np
import logging
from typing import Dict, List, Tuple, Optional, Any
from datetime import datetime


class CategoryBaselineForecaster:
    """
    Phase 2: Category-level baseline forecasting for new products
    Uses established SKUs (12+ months) to forecast very new SKUs (<6 months)
    """
    
    def __init__(self, logger: logging.Logger, config: Dict = None,
                 family_statistics: Optional[Dict] = None,
                 established_skus: Optional[Dict] = None):
        """Initialize from family statistics and established SKU data in memory."""
        if family_statistics is None or established_skus is None:
            raise ValueError("Family statistics and established SKUs must be supplied")
        self.logger = logger
        self.config = config or {}
        self.min_established_skus = self.config.get('min_established_skus', 3)
        self.min_months_for_established = self.config.get('min_months_established', 12)
        self.min_family_volume = self.config.get('min_family_volume', 1000)
        self.family_cache = dict(family_statistics)
        self.established_skus_cache = dict(established_skus)
        self.preload_completed = True
        self.logger.info("Category Baseline Forecaster initialized from in-memory data")
    
    def preload_all_family_data(self):
        """Family inputs are already loaded in memory."""
        self.logger.info("[CB] Using supplied in-memory family data")
    
    def should_use_category_baseline(self, sku_code: str, months_history: int, 
                                    total_volume: float) -> bool:
        """
        Determine if SKU should use category baseline forecasting
        
        Criteria:
        - Very New (<6 months) or New (6-12 months) SKUs
        - Product family has 3+ established SKUs (12+ months)
        - Family has sufficient volume
        
        Args:
            sku_code: SKU identifier
            months_history: Months of historical data
            total_volume: Historical volume for this SKU
            
        Returns:
            bool: True if should use category baseline
        """
        # Only for new products
        if months_history >= 12:
            return False
        
        # Check if family has enough established SKUs
        family_prefix = self._get_family_prefix(sku_code)
        family_stats = self._get_family_statistics(family_prefix)
        
        if not family_stats:
            return False
        
        # Criteria checks
        has_enough_established = family_stats['established_count'] >= self.min_established_skus
        has_enough_volume = family_stats['family_volume'] >= self.min_family_volume
        
        eligible = has_enough_established and has_enough_volume
        
        if eligible:
            self.logger.info(f"[CB] {sku_code} ({months_history}mo) eligible for category baseline - "
                           f"Family {family_prefix}: {family_stats['established_count']} established SKUs, "
                           f"{family_stats['family_volume']:.0f} volume")
        
        return eligible
    
    def generate_category_baseline_forecast(self, sku_code: str, sku_monthly_data: pd.Series,
                                           months_history: int) -> Dict[str, Any]:
        """
        Generate forecast using category baseline method
        
        Process:
        1. Get all established SKUs in same family
        2. Calculate category aggregate forecast
        3. Extract seasonality pattern from category
        4. Apply to individual SKU using size ratio
        
        Args:
            sku_code: SKU identifier
            sku_monthly_data: Historical monthly sales data
            months_history: Months of history
            
        Returns:
            Dict with forecast and metadata
        """
        try:
            family_prefix = self._get_family_prefix(sku_code)
            
            # Step 1: Get established SKUs in family
            established_skus = self._get_established_skus_in_family(family_prefix)
            
            if not established_skus:
                self.logger.warning(f"[CB] No established SKUs found for family {family_prefix}")
                return None
            
            self.logger.info(f"[CB] Category baseline for {sku_code}: Using {len(established_skus)} established SKUs")
            
            # Step 2: Calculate category aggregate
            category_monthly = self._calculate_category_aggregate(established_skus)
            
            # Step 3: Extract seasonality pattern
            seasonality_factors = self._calculate_seasonality_factors(category_monthly)
            
            # Step 4: Calculate SKU size ratio
            sku_avg = sku_monthly_data.mean() if len(sku_monthly_data) > 0 else 1.0
            category_avg = category_monthly.mean() if len(category_monthly) > 0 else 1.0
            
            # Size ratio: how large is this SKU compared to average in category?
            size_ratio = sku_avg / category_avg if category_avg > 0 else 0.01
            
            # Limit extreme ratios (new SKU can't be more than 50% of category average)
            size_ratio = min(0.5, max(0.001, size_ratio))
            
            # Step 5: Generate forecast
            category_base_forecast = category_monthly.mean() if len(category_monthly) > 0 else sku_avg
            
            forecast = []
            for i in range(12):
                month_forecast = category_base_forecast * seasonality_factors[i] * size_ratio
                month_forecast = max(0, month_forecast)  # No negative forecasts
                # Ensure integer forecast, handle NaN/inf values
                if np.isnan(month_forecast) or np.isinf(month_forecast):
                    month_forecast = 0
                forecast.append(int(round(month_forecast)))
            
            # Calculate confidence based on data quality
            confidence = self._calculate_category_confidence(
                len(established_skus), 
                len(category_monthly),
                months_history
            )
            
            result = {
                'forecast': forecast,
                'method': 'category_baseline',
                'family_prefix': family_prefix,
                'established_skus_used': len(established_skus),
                'category_months': len(category_monthly),
                'size_ratio': size_ratio,
                'confidence': confidence,
                'seasonality_strength': self._measure_seasonality_strength(seasonality_factors)
            }
            
            self.logger.info(f"[CB] Category baseline forecast generated for {sku_code}: "
                           f"confidence={confidence:.1f}%, size_ratio={size_ratio:.3f}")
            
            return result
            
        except Exception as e:
            self.logger.error(f"[CB-ERROR] Error generating category baseline for {sku_code}: {str(e)}")
            return None
    
    def _get_family_prefix(self, sku_code: str, prefix_length: int = 4) -> str:
        """
        Extract family prefix (MODEL) from SKU code
        Hierarchy: Brand > Model > SKU
        Example: BRAND-MODEL-VARIANT returns "BRAND-MODEL".
        Fallback: If no hyphens, use first 8 characters
        """
        try:
            parts = str(sku_code).split('-')
            if len(parts) >= 2:
                # Return Brand-Model (first two parts)
                return f"{parts[0]}-{parts[1]}"
            else:
                # No hyphens, use first 8 characters as fallback
                return sku_code[:8] if len(sku_code) >= 8 else sku_code
        except Exception:
            # Error handling: use first 8 characters
            return sku_code[:8] if len(sku_code) >= 8 else sku_code
    
    def _get_family_statistics(self, family_prefix: str) -> Optional[Dict]:
        """Return supplied statistics for a product family."""
        return self.family_cache.get(family_prefix)
    
    def _get_established_skus_in_family(self, family_prefix: str) -> List[Dict]:
        """Return supplied established SKU data for a product family."""
        return self.established_skus_cache.get(family_prefix, [])
    
    def _calculate_category_aggregate(self, established_skus: List[Dict]) -> pd.Series:
        """
        Aggregate monthly sales across all established SKUs in category
        
        Returns:
            pd.Series with category-level monthly totals
        """
        # Combine all SKU monthly data
        all_monthly_data = {}
        
        for sku in established_skus:
            for year_month, volume in sku['monthly_sales'].items():
                if year_month not in all_monthly_data:
                    all_monthly_data[year_month] = 0
                all_monthly_data[year_month] += volume
        
        # Convert to sorted Series
        if all_monthly_data:
            category_series = pd.Series(all_monthly_data).sort_index()
            return category_series
        else:
            return pd.Series([])
    
    def _calculate_seasonality_factors(self, monthly_data: pd.Series) -> List[float]:
        """
        Calculate monthly seasonality factors from category aggregate
        
        Returns:
            List of 12 seasonality factors (one per month)
        """
        if len(monthly_data) < 12:
            return [1.0] * 12  # No seasonality if insufficient data
        
        # Group by calendar month
        monthly_groups = {i: [] for i in range(1, 13)}
        
        for year_month_str, value in monthly_data.items():
            # Extract month from 'YYYY-MM' string
            month_num = int(year_month_str.split('-')[1])
            monthly_groups[month_num].append(value)
        
        # Calculate average for each calendar month
        overall_mean = monthly_data.mean()
        seasonality_factors = []
        
        for month in range(1, 13):
            if len(monthly_groups[month]) > 0:
                month_avg = np.mean(monthly_groups[month])
                factor = month_avg / overall_mean if overall_mean > 0 else 1.0
                # Limit seasonality factors to reasonable range
                factor = max(0.5, min(2.0, factor))
                seasonality_factors.append(factor)
            else:
                seasonality_factors.append(1.0)
        
        return seasonality_factors
    
    def _measure_seasonality_strength(self, factors: List[float]) -> float:
        """Measure how strong the seasonality pattern is (0=flat, 1=strong)"""
        if not factors or len(factors) == 0:
            return 0.0
        
        variation = np.std(factors)
        mean_factor = np.mean(factors)
        
        # Coefficient of variation as seasonality strength
        strength = (variation / mean_factor) if mean_factor > 0 else 0.0
        return min(1.0, strength)
    
    def _calculate_category_confidence(self, num_established_skus: int, 
                                      category_months: int, sku_months_history: int) -> float:
        """
        Calculate confidence score for category baseline forecast
        
        Higher confidence when:
        - More established SKUs in category
        - More months of category history
        - SKU has some initial history (not brand new)
        """
        # Base confidence
        confidence = 50.0
        
        # Bonus for number of established SKUs
        if num_established_skus >= 10:
            confidence += 25.0
        elif num_established_skus >= 5:
            confidence += 15.0
        elif num_established_skus >= 3:
            confidence += 10.0
        
        # Bonus for category history length
        if category_months >= 18:
            confidence += 15.0
        elif category_months >= 12:
            confidence += 10.0
        
        # Bonus for SKU having some initial data
        if sku_months_history >= 6:
            confidence += 10.0
        elif sku_months_history >= 3:
            confidence += 5.0
        
        return min(95.0, confidence)
    
    def get_category_baseline_statistics(self) -> Dict[str, Any]:
        """Get statistics about category baseline usage"""
        return {
            'families_in_cache': len(self.family_cache),
            'min_established_skus': self.min_established_skus,
            'min_months_established': self.min_months_for_established,
            'min_family_volume': self.min_family_volume
        }
