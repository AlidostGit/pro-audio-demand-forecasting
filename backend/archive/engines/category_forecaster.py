#!/usr/bin/env python3
"""
Category-Based Forecasting Enhancement for New Products
Uses L1/L2/L3 hierarchy to forecast new products based on similar category performance
"""

import pandas as pd
import numpy as np
import logging
from typing import Dict, List, Tuple, Optional
from pathlib import Path


class CategoryBasedForecaster:
    """
    Enhanced forecasting for new products using L1/L2/L3 category hierarchies
    """
    
    def __init__(self, logger: logging.Logger):
        self.logger = logger
        self.category_stats = {}
        self.category_patterns = {}
        self.min_similar_products = 3  # Minimum similar products needed for category forecasting
    
    def analyze_category_performance(self, historical_data: pd.DataFrame) -> Dict:
        """
        Analyze historical performance by category hierarchy
        """
        try:
            self.logger.info("Analyzing category performance patterns...")
            
            # Ensure required columns exist
            required_cols = ['L1_CATEGORY', 'L2_CATEGORY', 'L3_CATEGORY', 'Sales Qty', 'Model Code']
            missing_cols = [col for col in required_cols if col not in historical_data.columns]
            
            if missing_cols:
                self.logger.warning(f"Missing category columns: {missing_cols}")
                return self._create_fallback_analysis()
            
            category_analysis = {}
            
            # L1 Category Analysis (Broadest)
            l1_stats = self._analyze_category_level(historical_data, 'L1_CATEGORY', 'L1')
            category_analysis['L1'] = l1_stats
            
            # L2 Category Analysis (Mid-level)
            l2_stats = self._analyze_category_level(historical_data, 'L2_CATEGORY', 'L2')
            category_analysis['L2'] = l2_stats
            
            # L3 Category Analysis (Most Specific)
            l3_stats = self._analyze_category_level(historical_data, 'L3_CATEGORY', 'L3')
            category_analysis['L3'] = l3_stats
            
            # Store for future use
            self.category_stats = category_analysis
            
            self.logger.info(f"Category analysis complete: {len(l1_stats)} L1, {len(l2_stats)} L2, {len(l3_stats)} L3 categories")
            return category_analysis
            
        except Exception as e:
            self.logger.error(f"Error in category analysis: {e}")
            return self._create_fallback_analysis()
    
    def _analyze_category_level(self, data: pd.DataFrame, category_col: str, level: str) -> Dict:
        """
        Analyze performance metrics for a specific category level
        """
        try:
            category_stats = {}
            
            # Group by category and analyze
            for category in data[category_col].unique():
                if pd.isna(category) or category == '':
                    continue
                
                category_data = data[data[category_col] == category]
                
                # Calculate key metrics
                stats = {
                    'total_skus': category_data['Model Code'].nunique(),
                    'avg_monthly_volume': category_data['Sales Qty'].mean(),
                    'median_monthly_volume': category_data['Sales Qty'].median(),
                    'total_volume': category_data['Sales Qty'].sum(),
                    'volume_std': category_data['Sales Qty'].std(),
                    'launch_pattern': self._analyze_launch_pattern(category_data),
                    'seasonality': self._detect_seasonality(category_data),
                    'growth_trend': self._calculate_growth_trend(category_data)
                }
                
                category_stats[category] = stats
            
            return category_stats
            
        except Exception as e:
            self.logger.warning(f"Error analyzing {level} category level: {e}")
            return {}
    
    def _analyze_launch_pattern(self, category_data: pd.DataFrame) -> Dict:
        """
        Analyze typical product launch patterns within a category
        """
        try:
            # Group by SKU and analyze first 6 months of sales
            sku_launch_patterns = []
            
            for sku in category_data['Model Code'].unique():
                sku_data = category_data[category_data['Model Code'] == sku]
                
                if len(sku_data) >= 6:  # Need at least 6 months of data
                    # Sort by date and take first 6 months
                    sku_data_sorted = sku_data.sort_values('Requested Receipt Date')
                    first_6_months = sku_data_sorted.head(6)['Sales Qty'].tolist()
                    sku_launch_patterns.append(first_6_months)
            
            if len(sku_launch_patterns) >= 3:  # Need minimum sample size
                # Calculate average launch pattern
                avg_pattern = np.mean(sku_launch_patterns, axis=0).tolist()
                pattern_std = np.std(sku_launch_patterns, axis=0).tolist()
                
                return {
                    'avg_launch_curve': avg_pattern,
                    'launch_variability': pattern_std,
                    'sample_size': len(sku_launch_patterns),
                    'confidence': 'High' if len(sku_launch_patterns) >= 10 else 'Medium'
                }
            
            return {'confidence': 'Low', 'reason': 'Insufficient launch data'}
            
        except Exception as e:
            self.logger.warning(f"Error analyzing launch pattern: {e}")
            return {'confidence': 'Low', 'reason': f'Analysis error: {e}'}
    
    def _detect_seasonality(self, category_data: pd.DataFrame) -> Dict:
        """
        Detect seasonal patterns in category data
        """
        try:
            if 'Requested Receipt Date' not in category_data.columns:
                return {'seasonal': False, 'reason': 'No date column'}
            
            # Extract month from date and calculate monthly averages
            category_data['Month'] = pd.to_datetime(category_data['Requested Receipt Date']).dt.month
            monthly_avg = category_data.groupby('Month')['Sales Qty'].mean()
            
            # Simple seasonality detection - check if peak/trough difference > 50%
            if len(monthly_avg) >= 12:
                peak_month = monthly_avg.idxmax()
                trough_month = monthly_avg.idxmin()
                peak_value = monthly_avg.max()
                trough_value = monthly_avg.min()
                
                seasonal_ratio = (peak_value - trough_value) / trough_value if trough_value > 0 else 0
                
                return {
                    'seasonal': seasonal_ratio > 0.5,
                    'peak_month': int(peak_month),
                    'trough_month': int(trough_month),
                    'seasonal_ratio': float(seasonal_ratio),
                    'monthly_pattern': monthly_avg.to_dict()
                }
            
            return {'seasonal': False, 'reason': 'Insufficient monthly data'}
            
        except Exception as e:
            self.logger.warning(f"Error detecting seasonality: {e}")
            return {'seasonal': False, 'reason': f'Analysis error: {e}'}
    
    def _calculate_growth_trend(self, category_data: pd.DataFrame) -> Dict:
        """
        Calculate growth trend for the category
        """
        try:
            if 'Requested Receipt Date' not in category_data.columns:
                return {'trend': 'stable', 'reason': 'No date column'}
            
            # Calculate quarterly totals
            category_data['Quarter'] = pd.to_datetime(category_data['Requested Receipt Date']).dt.to_period('Q')
            quarterly_totals = category_data.groupby('Quarter')['Sales Qty'].sum()
            
            if len(quarterly_totals) >= 4:
                # Calculate simple growth rate
                first_quarter = quarterly_totals.iloc[0]
                last_quarter = quarterly_totals.iloc[-1]
                
                if first_quarter > 0:
                    growth_rate = (last_quarter - first_quarter) / first_quarter
                    
                    if growth_rate > 0.2:
                        trend = 'growing'
                    elif growth_rate < -0.2:
                        trend = 'declining'
                    else:
                        trend = 'stable'
                    
                    return {
                        'trend': trend,
                        'growth_rate': float(growth_rate),
                        'quarterly_data': quarterly_totals.to_dict()
                    }
            
            return {'trend': 'stable', 'reason': 'Insufficient quarterly data'}
            
        except Exception as e:
            self.logger.warning(f"Error calculating growth trend: {e}")
            return {'trend': 'stable', 'reason': f'Analysis error: {e}'}
    
    def forecast_new_product_by_category(self, new_sku: str, l1_cat: str, l2_cat: str, l3_cat: str) -> Dict:
        """
        Generate forecast for new product based on category hierarchy
        """
        try:
            self.logger.info(f"Generating category-based forecast for {new_sku}")
            self.logger.info(f"Categories: L1={l1_cat}, L2={l2_cat}, L3={l3_cat}")
            
            # Try L3 first (most specific), fallback to L2, then L1
            forecast_result = self._try_category_forecast(new_sku, l3_cat, 'L3')
            
            if forecast_result['confidence'] == 'Low':
                self.logger.info(f"L3 category '{l3_cat}' insufficient, trying L2 '{l2_cat}'")
                forecast_result = self._try_category_forecast(new_sku, l2_cat, 'L2')
            
            if forecast_result['confidence'] == 'Low':
                self.logger.info(f"L2 category '{l2_cat}' insufficient, trying L1 '{l1_cat}'")
                forecast_result = self._try_category_forecast(new_sku, l1_cat, 'L1')
            
            # Add category context to result
            forecast_result.update({
                'new_sku': new_sku,
                'l1_category': l1_cat,
                'l2_category': l2_cat,
                'l3_category': l3_cat,
                'method': 'category_hierarchy'
            })
            
            return forecast_result
            
        except Exception as e:
            self.logger.error(f"Error in category-based forecasting for {new_sku}: {e}")
            return self._create_fallback_forecast(new_sku)
    
    def _try_category_forecast(self, sku: str, category: str, level: str) -> Dict:
        """
        Attempt to generate forecast based on specific category level
        """
        try:
            if level not in self.category_stats or category not in self.category_stats[level]:
                return {'confidence': 'Low', 'reason': f'{level} category not found'}
            
            cat_stats = self.category_stats[level][category]
            
            # Check if we have sufficient data
            if cat_stats['total_skus'] < self.min_similar_products:
                return {
                    'confidence': 'Low', 
                    'reason': f'Only {cat_stats["total_skus"]} similar products in {level} category'
                }
            
            # Generate forecast based on category patterns
            base_monthly = cat_stats['median_monthly_volume']  # Use median for stability
            
            # Apply launch pattern if available
            if ('launch_pattern' in cat_stats and 
                cat_stats['launch_pattern'].get('confidence') in ['High', 'Medium']):
                
                launch_curve = cat_stats['launch_pattern']['avg_launch_curve']
                # Scale launch curve to median volume
                scale_factor = base_monthly / np.mean(launch_curve) if np.mean(launch_curve) > 0 else 1
                monthly_forecast = [max(1, int(val * scale_factor)) for val in launch_curve]
                
                # Extend to 12 months if needed
                if len(monthly_forecast) < 12:
                    # Use last value for remaining months
                    last_value = monthly_forecast[-1]
                    monthly_forecast.extend([last_value] * (12 - len(monthly_forecast)))
                
                forecast_method = f'{level}_launch_pattern'
                confidence = cat_stats['launch_pattern']['confidence']
                
            else:
                # Fallback to average-based forecast
                monthly_forecast = [max(1, int(base_monthly))] * 12
                forecast_method = f'{level}_average'
                confidence = 'Medium'
            
            # Apply seasonality if detected
            if ('seasonality' in cat_stats and 
                cat_stats['seasonality'].get('seasonal', False)):
                
                monthly_pattern = cat_stats['seasonality']['monthly_pattern']
                seasonal_forecast = []
                
                for month in range(1, 13):
                    if month in monthly_pattern:
                        seasonal_multiplier = monthly_pattern[month] / base_monthly if base_monthly > 0 else 1
                        seasonal_value = monthly_forecast[(month-1) % len(monthly_forecast)] * seasonal_multiplier
                        seasonal_forecast.append(max(1, int(seasonal_value)))
                    else:
                        seasonal_forecast.append(monthly_forecast[(month-1) % len(monthly_forecast)])
                
                monthly_forecast = seasonal_forecast
                forecast_method += '_seasonal'
            
            # Apply growth trend
            if ('growth_trend' in cat_stats and 
                cat_stats['growth_trend'].get('trend') in ['growing', 'declining']):
                
                growth_rate = cat_stats['growth_trend'].get('growth_rate', 0)
                monthly_growth = growth_rate / 12  # Distribute growth over 12 months
                
                trend_forecast = []
                for i, value in enumerate(monthly_forecast):
                    trend_adjusted = value * (1 + (monthly_growth * i))
                    trend_forecast.append(max(1, int(trend_adjusted)))
                
                monthly_forecast = trend_forecast
                forecast_method += '_trend'
            
            return {
                'monthly_forecast': monthly_forecast,
                'total_forecast': sum(monthly_forecast),
                'confidence': confidence,
                'method': forecast_method,
                'category_level': level,
                'category_name': category,
                'similar_products': cat_stats['total_skus'],
                'base_monthly_volume': base_monthly,
                'reason': f'Based on {cat_stats["total_skus"]} similar products in {level} category'
            }
            
        except Exception as e:
            self.logger.warning(f"Error in {level} category forecast: {e}")
            return {'confidence': 'Low', 'reason': f'Forecast error: {e}'}
    
    def _create_fallback_analysis(self) -> Dict:
        """Create fallback analysis when category data is not available"""
        return {
            'L1': {},
            'L2': {},
            'L3': {},
            'fallback': True,
            'reason': 'Category hierarchy data not available'
        }
    
    def _create_fallback_forecast(self, sku: str) -> Dict:
        """Create fallback forecast when category analysis fails"""
        return {
            'monthly_forecast': [1] * 12,
            'total_forecast': 12,
            'confidence': 'Low',
            'method': 'fallback_minimum',
            'category_level': 'None',
            'reason': 'Category-based forecasting failed, using system minimum',
            'new_sku': sku
        }
    
    def get_category_recommendations(self, forecast_result: Dict) -> List[str]:
        """
        Generate human-readable recommendations based on category forecast
        """
        recommendations = []
        
        if forecast_result.get('confidence') == 'High':
            recommendations.append(f"[PASS] High confidence forecast based on {forecast_result.get('similar_products', 0)} similar products")
        
        if forecast_result.get('method', '').endswith('_seasonal'):
            recommendations.append("[INFO] Seasonal pattern applied - monitor peak/trough months")
        
        if forecast_result.get('method', '').endswith('_trend'):
            recommendations.append("[INFO] Growth trend applied - review quarterly performance")
        
        if 'launch_pattern' in forecast_result.get('method', ''):
            recommendations.append("[INFO] Launch curve applied - typical new product ramp-up expected")
        
        if forecast_result.get('confidence') == 'Low':
            recommendations.append("[WARNING] Low confidence - recommend manual review and market analysis")
        
        return recommendations


def main():
    """Test function for category-based forecasting"""
    logging.basicConfig(level=logging.INFO)
    logger = logging.getLogger(__name__)
    
    # Example usage
    forecaster = CategoryBasedForecaster(logger)
    
    # Mock historical data for testing
    mock_data = pd.DataFrame({
        'Model Code': ['SKU1', 'SKU2', 'SKU3'] * 12,
        'L1_CATEGORY': ['Electronics'] * 36,
        'L2_CATEGORY': ['Tablets'] * 36,
        'L3_CATEGORY': ['Gaming Tablets'] * 36,
        'Sales Qty': np.random.normal(100, 20, 36),
        'Requested Receipt Date': pd.date_range('2024-01-01', periods=36, freq='M')
    })
    
    # Analyze categories
    analysis = forecaster.analyze_category_performance(mock_data)
    print("Category Analysis:", analysis)
    
    # Generate forecast for new product
    forecast = forecaster.forecast_new_product_by_category(
        'NEW_GAMING_TABLET_2025', 
        'Electronics', 
        'Tablets', 
        'Gaming Tablets'
    )
    print("New Product Forecast:", forecast)
    
    # Get recommendations
    recommendations = forecaster.get_category_recommendations(forecast)
    print("Recommendations:", recommendations)


if __name__ == "__main__":
    main()
