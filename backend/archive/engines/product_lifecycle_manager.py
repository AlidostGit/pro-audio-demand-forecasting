#!/usr/bin/env python3
"""
Enhanced Product Lifecycle Management Integration
Handles build-out models, end-of-life products, and lifecycle-based forecasting rules
"""

import pandas as pd
import numpy as np
import logging
from typing import Dict, List, Tuple, Optional
from datetime import datetime, timedelta


class ProductLifecycleManager:
    """
    Comprehensive product lifecycle management for demand forecasting
    Implements business rules for different lifecycle stages
    """
    
    def __init__(self, logger: logging.Logger):
        self.logger = logger
        self.lifecycle_rules = self._initialize_lifecycle_rules()
        self.excluded_count = 0
        self.build_out_count = 0
        self.end_of_life_count = 0
    
    def _initialize_lifecycle_rules(self) -> Dict:
        """
        Initialize lifecycle-based forecasting rules
        """
        return {
            # ACTIVE PRODUCTS - Full forecasting
            'In Production': {
                'forecast_enabled': True,
                'forecast_type': 'full',
                'qa_flag': False,
                'description': 'Active products with full forecasting'
            },
            
            # BUILD-OUT MODELS - NO FORECASTING
            'In Design': {
                'forecast_enabled': False,
                'forecast_type': 'none',
                'qa_flag': True,
                'description': 'Build-out models - no forecast recommended',
                'business_rule': 'Exclude from all forecasting until production release'
            },
            
            # END-OF-LIFE PRODUCTS - Limited/Declining forecasting
            'Obsolete': {
                'forecast_enabled': False,
                'forecast_type': 'none',
                'qa_flag': True,
                'description': 'Obsolete products - no new demand expected',
                'business_rule': 'Exclude from forecasting - manage remaining inventory only'
            },
            
            'Deprecated': {
                'forecast_enabled': True,
                'forecast_type': 'declining',
                'qa_flag': True,
                'description': 'Deprecated products - declining forecast only',
                'business_rule': 'Apply declining forecast pattern for phase-out planning'
            },
            
            'Abandoned': {
                'forecast_enabled': False,
                'forecast_type': 'none',
                'qa_flag': True,
                'description': 'Abandoned products - completely exclude',
                'business_rule': 'No forecasting - product line discontinued'
            },
            
            # UNDEFINED STATUS - Require classification
            '#N/A': {
                'forecast_enabled': False,
                'forecast_type': 'hold',
                'qa_flag': True,
                'description': 'Undefined lifecycle - requires classification',
                'business_rule': 'Hold forecasting until lifecycle status is defined'
            },
            
            'NULL': {
                'forecast_enabled': False,
                'forecast_type': 'hold',
                'qa_flag': True,
                'description': 'Missing lifecycle data - requires classification',
                'business_rule': 'Hold forecasting until lifecycle status is defined'
            }
        }
    
    def apply_lifecycle_filtering(self, data: pd.DataFrame) -> Tuple[pd.DataFrame, Dict]:
        """
        Apply lifecycle-based filtering to remove inappropriate products from forecasting
        """
        try:
            self.logger.info("Applying product lifecycle filtering...")
            
            initial_count = len(data)
            
            # Ensure lifecycle column exists
            if 'MT_PRODUCTLIFECYCLE' not in data.columns:
                self.logger.warning("MT_PRODUCTLIFECYCLE column not found - applying fallback logic")
                return self._apply_fallback_filtering(data)
            
            # Clean up lifecycle values
            data['MT_PRODUCTLIFECYCLE'] = data['MT_PRODUCTLIFECYCLE'].fillna('#N/A')
            data['MT_PRODUCTLIFECYCLE'] = data['MT_PRODUCTLIFECYCLE'].replace('', '#N/A')
            
            # Get lifecycle distribution before filtering
            lifecycle_distribution = data['MT_PRODUCTLIFECYCLE'].value_counts().to_dict()
            self.logger.info(f"Lifecycle distribution: {lifecycle_distribution}")
            
            # Identify products to exclude
            excluded_skus = []
            build_out_skus = []
            end_of_life_skus = []
            
            for lifecycle, rule in self.lifecycle_rules.items():
                lifecycle_products = data[data['MT_PRODUCTLIFECYCLE'] == lifecycle]
                
                if not rule['forecast_enabled']:
                    excluded_skus.extend(lifecycle_products['Model Code'].unique().tolist())
                    
                    if lifecycle == 'In Design':
                        build_out_skus.extend(lifecycle_products['Model Code'].unique().tolist())
                    elif lifecycle in ['Obsolete', 'Deprecated', 'Abandoned']:
                        end_of_life_skus.extend(lifecycle_products['Model Code'].unique().tolist())
            
            # Filter data to only include forecastable products
            forecastable_lifecycles = [lc for lc, rule in self.lifecycle_rules.items() if rule['forecast_enabled']]
            filtered_data = data[data['MT_PRODUCTLIFECYCLE'].isin(forecastable_lifecycles)].copy()
            
            # Update counts
            self.excluded_count = len(excluded_skus)
            self.build_out_count = len(build_out_skus)
            self.end_of_life_count = len(end_of_life_skus)
            
            final_count = len(filtered_data)
            
            # Create filtering report
            filtering_report = {
                'initial_products': initial_count,
                'final_products': final_count,
                'excluded_products': self.excluded_count,
                'build_out_models': self.build_out_count,
                'end_of_life_products': self.end_of_life_count,
                'lifecycle_distribution': lifecycle_distribution,
                'excluded_skus': excluded_skus,
                'build_out_skus': build_out_skus,
                'end_of_life_skus': end_of_life_skus,
                'forecastable_lifecycles': forecastable_lifecycles
            }
            
            self.logger.info(f"Lifecycle filtering complete:")
            self.logger.info(f"  Initial products: {initial_count}")
            self.logger.info(f"  Final products: {final_count}")
            self.logger.info(f"  Excluded products: {self.excluded_count}")
            self.logger.info(f"    - Build-out models: {self.build_out_count}")
            self.logger.info(f"    - End-of-life products: {self.end_of_life_count}")
            
            return filtered_data, filtering_report
            
        except Exception as e:
            self.logger.error(f"Error in lifecycle filtering: {e}")
            return data, {'error': str(e)}
    
    def _apply_fallback_filtering(self, data: pd.DataFrame) -> Tuple[pd.DataFrame, Dict]:
        """
        Fallback filtering when lifecycle column is not available
        """
        self.logger.warning("Applying fallback filtering without lifecycle data")
        
        # Use MT_STATUS if available
        if 'MT_STATUS' in data.columns:
            active_data = data[data['MT_STATUS'].isin(['In Product', 'Active'])].copy()
            report = {
                'fallback_filtering': True,
                'initial_products': len(data),
                'final_products': len(active_data),
                'filtering_method': 'MT_STATUS'
            }
            return active_data, report
        
        # No filtering possible
        report = {
            'fallback_filtering': True,
            'initial_products': len(data),
            'final_products': len(data),
            'filtering_method': 'none',
            'warning': 'No lifecycle or status columns found - no filtering applied'
        }
        return data, report
    
    def generate_declining_forecast(self, historical_data: pd.Series, sku_code: str) -> List[float]:
        """
        Generate declining forecast for deprecated products
        """
        try:
            if len(historical_data) == 0:
                return [0] * 12
            
            # Calculate base monthly average
            base_monthly = historical_data.mean()
            
            # Apply declining pattern - 10% decline per month
            declining_forecast = []
            decline_rate = 0.10
            
            for month in range(12):
                # Start with base and apply cumulative decline
                monthly_value = base_monthly * ((1 - decline_rate) ** month)
                # Ensure it doesn't go below 10% of original
                min_value = base_monthly * 0.1
                declining_forecast.append(max(min_value, monthly_value))
            
            self.logger.info(f"Generated declining forecast for deprecated SKU {sku_code}")
            return [int(np.round(val)) for val in declining_forecast]
            
        except Exception as e:
            self.logger.warning(f"Error generating declining forecast for {sku_code}: {e}")
            return [1] * 12  # Safe fallback
    
    def get_lifecycle_recommendations(self, sku_code: str, lifecycle: str) -> List[str]:
        """
        Get business recommendations based on product lifecycle
        """
        recommendations = []
        
        if lifecycle in self.lifecycle_rules:
            rule = self.lifecycle_rules[lifecycle]
            recommendations.append(f"📋 {rule['description']}")
            
            if 'business_rule' in rule:
                recommendations.append(f"[RULE] {rule['business_rule']}")
            
            # Specific recommendations by lifecycle
            if lifecycle == 'In Design':
                recommendations.extend([
                    "[SKIP] No forecasting recommended - product in development",
                    "[INFO] Monitor for production release date",
                    "[INFO] Coordinate with product development team"
                ])
            
            elif lifecycle == 'Deprecated':
                recommendations.extend([
                    "[INFO] Apply declining forecast pattern",
                    "[INFO] Plan inventory phase-out",
                    "[INFO] Monitor replacement product adoption"
                ])
            
            elif lifecycle == 'Obsolete':
                recommendations.extend([
                    "[EXCLUDE] Exclude from demand planning",
                    "[INFO] Manage remaining inventory only",
                    "[INFO] Consider obsolescence write-offs"
                ])
            
            elif lifecycle == '#N/A':
                recommendations.extend([
                    "[WARNING] Requires lifecycle classification",
                    "[INFO] Contact product management for status",
                    "[INFO] Hold forecasting until resolved"
                ])
        
        return recommendations
    
    def get_lifecycle_summary_report(self) -> Dict:
        """
        Generate summary report of lifecycle filtering
        """
        return {
            'lifecycle_rules_applied': len(self.lifecycle_rules),
            'total_excluded_products': self.excluded_count,
            'build_out_models_excluded': self.build_out_count,
            'end_of_life_products_excluded': self.end_of_life_count,
            'lifecycle_rules': self.lifecycle_rules,
            'filtering_timestamp': datetime.now().isoformat()
        }


def main():
    """Test the lifecycle management system"""
    logging.basicConfig(level=logging.INFO)
    logger = logging.getLogger(__name__)
    
    # Test with sample data matching your database structure
    test_data = pd.DataFrame({
        'Model Code': ['PROD_001', 'BUILD_002', 'OLD_003', 'DEPR_004', 'UNK_005'],
        'MT_PRODUCTLIFECYCLE': ['In Production', 'In Design', 'Obsolete', 'Deprecated', '#N/A'],
        'Sales Qty': [100, 0, 50, 25, 75],
        'Material_Name': ['Active Product', 'Build-out Model', 'Obsolete Product', 'Deprecated Product', 'Unknown Status']
    })
    
    lifecycle_manager = ProductLifecycleManager(logger)
    
    # Apply filtering
    filtered_data, report = lifecycle_manager.apply_lifecycle_filtering(test_data)
    
    print("Original data:")
    print(test_data[['Model Code', 'MT_PRODUCTLIFECYCLE']])
    
    print("\nFiltered data (forecastable products only):")
    print(filtered_data[['Model Code', 'MT_PRODUCTLIFECYCLE']])
    
    print("\nFiltering Report:")
    print(report)
    
    # Test recommendations
    print("\nLifecycle Recommendations:")
    for lifecycle in test_data['MT_PRODUCTLIFECYCLE'].unique():
        recommendations = lifecycle_manager.get_lifecycle_recommendations('TEST_SKU', lifecycle)
        print(f"\n{lifecycle}:")
        for rec in recommendations:
            print(f"  {rec}")


if __name__ == "__main__":
    main()
