#!/usr/bin/env python3
"""
Demand Forecast Engine V8.5.8 with Category-Based New Product Forecasting
Integration of L1/L2/L3 hierarchy forecasting for new products
"""

from .demand_forecast_engine_v858 import DemandForecastEngineV858Enhanced
from .category_forecaster import CategoryBasedForecaster
import pandas as pd
import logging
from typing import Dict, List, Any


class DemandForecastEngineV858CategoryEnhanced(DemandForecastEngineV858Enhanced):
    """
    Enhanced forecasting engine with category-based new product forecasting
    """
    
    def __init__(self, test_mode: bool = False, input_data: pd.DataFrame = None):
        """Initialize with category forecasting capabilities"""
        super().__init__(test_mode, input_data)
        
        # Initialize category forecaster
        self.category_forecaster = CategoryBasedForecaster(self.logger)
        self.category_analysis_complete = False
        self.new_product_forecasts = {}
    
    def prepare_sql_data(self, data: pd.DataFrame) -> pd.DataFrame:
        """Enhanced data preparation with category analysis"""
        try:
            # Call parent method first
            prepared_data = super().prepare_sql_data(data)
            
            # Perform category analysis for new products
            self.logger.info("Performing category hierarchy analysis...")
            self.category_analysis = self.category_forecaster.analyze_category_performance(data)
            self.category_analysis_complete = True
            
            self.logger.info(f"Category analysis complete: {len(self.category_analysis.get('L1', {}))} L1 categories")
            
            return prepared_data
            
        except Exception as e:
            self.logger.error(f"Error in enhanced data preparation: {e}")
            return super().prepare_sql_data(data)
    
    def process_sku(self, sku_code: str, sku_data: pd.DataFrame) -> Dict[str, Any]:
        """Enhanced SKU processing with category-based new product handling"""
        try:
            # Get basic SKU info
            material_name = sku_data['Material_Name'].iloc[0] if 'Material_Name' in sku_data.columns else sku_code
            
            # Monthly aggregation (FIXED: Use actual order creation dates for historical analysis)
            date_column = 'Order Created Date' if 'Order Created Date' in sku_data.columns else 'Requested Receipt Date'
            sku_data['Year_Month'] = sku_data[date_column].dt.to_period('M')
            monthly_data = sku_data.groupby('Year_Month')['Sales Qty'].sum().sort_index()
            
            # Check if this is a new product (very low historical data)
            total_volume = monthly_data.sum()
            months_with_sales = len(monthly_data[monthly_data > 0])
            
            # Enhanced new product detection
            is_new_product = (total_volume <= 12 or months_with_sales <= 2)
            
            if is_new_product and self.category_analysis_complete:
                self.logger.info(f"Detected new product: {sku_code}, attempting category-based forecast")
                
                # Try category-based forecasting
                category_forecast = self._generate_category_based_forecast(sku_code, sku_data)
                
                if category_forecast['confidence'] in ['High', 'Medium']:
                    self.logger.info(f"Using category-based forecast for {sku_code}")
                    return self._build_category_forecast_result(sku_code, material_name, category_forecast)
                else:
                    self.logger.info(f"Category forecast failed for {sku_code}, using standard method")
            
            # Fall back to standard processing
            return super().process_sku(sku_code, sku_data)
            
        except Exception as e:
            self.logger.warning(f"Error in enhanced SKU processing for {sku_code}: {e}")
            return super().process_sku(sku_code, sku_data)
    
    def _generate_category_based_forecast(self, sku_code: str, sku_data: pd.DataFrame) -> Dict:
        """Generate category-based forecast for new product"""
        try:
            # Extract category information from SKU data
            l1_category = self._extract_category(sku_data, 'L1_CATEGORY')
            l2_category = self._extract_category(sku_data, 'L2_CATEGORY')  
            l3_category = self._extract_category(sku_data, 'L3_CATEGORY')
            
            if not any([l1_category, l2_category, l3_category]):
                # Try to infer categories from SKU code or material name
                l1_category, l2_category, l3_category = self._infer_categories_from_sku(sku_code, sku_data)
            
            # Generate category-based forecast
            forecast_result = self.category_forecaster.forecast_new_product_by_category(
                sku_code, l1_category, l2_category, l3_category
            )
            
            return forecast_result
            
        except Exception as e:
            self.logger.warning(f"Error generating category forecast for {sku_code}: {e}")
            return {'confidence': 'Low', 'reason': f'Category extraction failed: {e}'}
    
    def _extract_category(self, sku_data: pd.DataFrame, category_col: str) -> str:
        """Extract category from SKU data"""
        try:
            if category_col in sku_data.columns:
                categories = sku_data[category_col].dropna().unique()
                if len(categories) > 0:
                    return str(categories[0])
            return ''
        except Exception:
            return ''
    
    def _infer_categories_from_sku(self, sku_code: str, sku_data: pd.DataFrame) -> tuple:
        """Infer categories from SKU code patterns or material name"""
        try:
            material_name = sku_data['Material_Name'].iloc[0] if 'Material_Name' in sku_data.columns else ''
            
            # Simple pattern matching - extend this based on your SKU naming conventions
            category_patterns = {
                'Electronics': {
                    'patterns': ['TABLET', 'PHONE', 'LAPTOP', 'MONITOR'],
                    'L2': {
                        'TABLET': 'Tablets',
                        'PHONE': 'Smartphones', 
                        'LAPTOP': 'Computers',
                        'MONITOR': 'Displays'
                    }
                },
                'Accessories': {
                    'patterns': ['CASE', 'CHARGER', 'CABLE', 'STAND'],
                    'L2': {
                        'CASE': 'Protective',
                        'CHARGER': 'Power',
                        'CABLE': 'Connectivity',
                        'STAND': 'Mounts'
                    }
                }
            }
            
            sku_upper = sku_code.upper()
            material_upper = material_name.upper()
            
            for l1_cat, l1_data in category_patterns.items():
                for pattern in l1_data['patterns']:
                    if pattern in sku_upper or pattern in material_upper:
                        l2_cat = l1_data['L2'].get(pattern, 'General')
                        l3_cat = 'Standard'  # Default L3
                        return l1_cat, l2_cat, l3_cat
            
            # Default fallback
            return 'General', 'Unclassified', 'Standard'
            
        except Exception as e:
            self.logger.warning(f"Error inferring categories for {sku_code}: {e}")
            return 'General', 'Unclassified', 'Standard'
    
    def _build_category_forecast_result(self, sku_code: str, material_name: str, category_forecast: Dict) -> Dict:
        """Build forecast result from category-based forecast"""
        try:
            monthly_forecast = category_forecast.get('monthly_forecast', [1] * 12)
            total_forecast = category_forecast.get('total_forecast', sum(monthly_forecast))
            
            # Calculate basic metrics
            confidence_score = self._map_confidence_to_score(category_forecast.get('confidence', 'Low'))
            
            # Build result similar to standard processing
            result = {
                'Model_Code': sku_code,
                'Material_Name': material_name,
                'Tier': 'LongTail',  # New products start as LongTail
                'Method': f"category_{category_forecast.get('method', 'unknown')}",
                'Total_Volume': 0,  # New product, no historical volume
                'Total_Demand_Forecast': int(total_forecast),
                'MAPE': 0.0,  # No historical data for MAPE
                'WAPE_Score': 0.0,
                'Confidence_Score': confidence_score,
                'MAPE_Status': 'NEW_PRODUCT',
                'Flat_Forecast': len(set(monthly_forecast)) <= 2,  # Check if forecast is mostly flat
                'QA_Flag': True,  # Always flag new products for review
                'Forecast_Status': 'NEW_PRODUCT_CATEGORY_BASED',
                # Category-specific fields
                'Category_Method': category_forecast.get('method', 'unknown'),
                'Category_Level': category_forecast.get('category_level', 'None'),
                'Category_Name': category_forecast.get('category_name', 'Unknown'),
                'Similar_Products': category_forecast.get('similar_products', 0),
                'Category_Confidence': category_forecast.get('confidence', 'Low'),
                'L1_Category': category_forecast.get('l1_category', ''),
                'L2_Category': category_forecast.get('l2_category', ''),
                'L3_Category': category_forecast.get('l3_category', '')
            }
            
            # Add monthly forecasts
            month_names = ['Aug_2025', 'Sep_2025', 'Oct_2025', 'Nov_2025', 'Dec_2025', 'Jan_2026',
                          'Feb_2026', 'Mar_2026', 'Apr_2026', 'May_2026', 'Jun_2026', 'Jul_2026']
            
            for i, month_name in enumerate(month_names):
                if i < len(monthly_forecast):
                    result[month_name] = int(monthly_forecast[i])
                else:
                    result[month_name] = int(monthly_forecast[-1])  # Use last value
            
            return result
            
        except Exception as e:
            self.logger.error(f"Error building category forecast result for {sku_code}: {e}")
            return self._create_safe_result(sku_code)
    
    def _map_confidence_to_score(self, confidence: str) -> float:
        """Map confidence level to numeric score"""
        confidence_mapping = {
            'High': 85.0,
            'Medium': 65.0,
            'Low': 35.0
        }
        return confidence_mapping.get(confidence, 35.0)
    
    def generate_category_forecast_report(self) -> Dict:
        """Generate summary report of category-based forecasts"""
        try:
            report = {
                'category_analysis_performed': self.category_analysis_complete,
                'new_products_identified': len(self.new_product_forecasts),
                'category_forecasts_used': 0,
                'fallback_forecasts_used': 0,
                'confidence_distribution': {'High': 0, 'Medium': 0, 'Low': 0},
                'category_level_usage': {'L1': 0, 'L2': 0, 'L3': 0, 'None': 0}
            }
            
            for sku, forecast in self.new_product_forecasts.items():
                if forecast.get('Category_Confidence') in ['High', 'Medium']:
                    report['category_forecasts_used'] += 1
                else:
                    report['fallback_forecasts_used'] += 1
                
                # Update confidence distribution
                conf = forecast.get('Category_Confidence', 'Low')
                if conf in report['confidence_distribution']:
                    report['confidence_distribution'][conf] += 1
                
                # Update category level usage
                level = forecast.get('Category_Level', 'None')
                if level in report['category_level_usage']:
                    report['category_level_usage'][level] += 1
            
            return report
            
        except Exception as e:
            self.logger.error(f"Error generating category forecast report: {e}")
            return {'error': str(e)}


def main():
    """Test the enhanced category-based forecasting"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Demand Forecasting with Category Enhancement')
    parser.add_argument('--test-categories', action='store_true', help='Test category-based forecasting')
    
    args = parser.parse_args()
    
    if args.test_categories:
        print("Testing Category-Based Forecasting Enhancement...")
        
        # Create test data with categories
        test_data = pd.DataFrame({
            'Model Code': ['TEST_TABLET_001', 'TEST_PHONE_002', 'NEW_TABLET_2025'],
            'Material_Name': ['Test Gaming Tablet', 'Test Smartphone', 'New Gaming Tablet Pro'],
            'L1_CATEGORY': ['Electronics', 'Electronics', 'Electronics'],
            'L2_CATEGORY': ['Tablets', 'Smartphones', 'Tablets'],
            'L3_CATEGORY': ['Gaming Tablets', 'Premium Phones', 'Gaming Tablets'],
            'Sales Qty': [5, 8, 1],  # Very low volumes to trigger new product logic
            'Requested Receipt Date': pd.to_datetime(['2025-01-01', '2025-01-01', '2025-08-01'])
        })
        
        # Initialize enhanced forecaster
        forecaster = DemandForecastEngineV858CategoryEnhanced(test_mode=True, input_data=test_data)
        
        # Run forecasting
        try:
            output_file = forecaster.run_forecasting()
            print(f"Enhanced forecasting completed: {output_file}")
            
            # Generate category report
            report = forecaster.generate_category_forecast_report()
            print("Category Forecast Report:", report)
            
        except Exception as e:
            print(f"Error in enhanced forecasting: {e}")
    else:
        print("Use --test-categories to test the category enhancement")


if __name__ == "__main__":
    main()
