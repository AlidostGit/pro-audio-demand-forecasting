"""
Dual Forecast Engine - Standalone Implementation
=================================================
Independent engine for demand vs fulfillment forecasting.
Does NOT depend on existing Demand Forecast Engine to avoid circular imports.

Purpose:
--------
- Demand Forecast: What customers want (capacity planning)
- Fulfillment Forecast: What we can ship (revenue planning)
- Backlog Projection: The gap requiring management

Date: November 4, 2025
Author: Demand Vision Analytics Team
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)


class DualForecastEngine:
    """
    Standalone dual forecast engine.
    Generates both demand and fulfillment forecasts independently.
    """
    
    def __init__(self):
        """Initialize the dual forecast engine."""
        self.horizon_months = 12
        self.lookback_months = 18
        logger.info("DualForecastEngine initialized")
    
    def generate_forecast(
        self, 
        sku: str,
        execution_id: str,
        historical_data: pd.DataFrame
    ) -> List[Dict]:
        """
        Generate 12-month rolling forecast for a single SKU.
        
        Args:
            sku: SKU identifier
            execution_id: Execution ID for tracking
            historical_data: In-memory historical data
            
        Returns:
            List of 12 dictionaries (one per forecast month)
        """
        if historical_data is None:
            raise ValueError("Historical data must be supplied")
        try:
            logger.info(f"Generating 12-month rolling forecast for SKU: {sku}")
            
            if historical_data.empty:
                logger.warning(f"No historical data for SKU: {sku}")
                return self._empty_forecast_monthly(sku, execution_id)
            
            # Calculate base monthly demand forecast
            demand_forecast_monthly = self._calculate_demand_forecast(historical_data)
            
            # Calculate base monthly fulfillment forecast
            fulfillment_forecast_monthly = self._calculate_fulfillment_forecast(historical_data)
            
            # Calculate volatility once for all months
            volatility_pct = self._calculate_volatility(historical_data)
            
            # Calculate data quality metrics
            data_quality = self._assess_data_quality(historical_data)
            
            # Generate 12 monthly forecast rows
            monthly_forecasts = []
            forecast_base_date = datetime.now()
            
            for month_offset in range(12):
                # Calculate forecast period
                forecast_date = forecast_base_date + timedelta(days=30 * (month_offset + 1))
                forecast_month = month_offset + 1
                
                # Monthly demand/fulfillment (base forecast - can be enhanced with seasonality later)
                monthly_demand = demand_forecast_monthly
                monthly_fulfillment = fulfillment_forecast_monthly
                
                # Calculate backlog for this month
                monthly_backlog = monthly_demand - monthly_fulfillment
                
                # Calculate utilization ratio
                utilization_ratio = (monthly_fulfillment / monthly_demand * 100) if monthly_demand > 0 else 0
                
                # Determine alert level
                alert_level = self._determine_alert_level(utilization_ratio, monthly_backlog)
                
                # Build monthly forecast result
                monthly_result = {
                    'SKU': sku,
                    'ExecutionID': execution_id,
                    'ForecastDate': forecast_base_date,
                    'ForecastMonth': forecast_month,
                    'ForecastPeriod': forecast_date,
                    'ForecastYear': forecast_date.year,
                    'ForecastMonthNumber': forecast_date.month,
                    'PeriodLabel': f"{forecast_date.year}-{forecast_date.month:02d}",
                    
                    # Demand Forecast for this month
                    'DemandForecast_Monthly': round(monthly_demand, 2),
                    
                    # Fulfillment Forecast for this month
                    'FulfillmentForecast_Monthly': round(monthly_fulfillment, 2),
                    
                    # Backlog & Gap Analysis for this month
                    'BacklogProjection_Monthly': round(monthly_backlog, 2),
                    'CapacityGap': round(monthly_backlog, 2),
                    
                    # Metrics
                    'UtilizationRatio_Pct': round(utilization_ratio, 2),
                    'FulfillmentRate_Pct': round(utilization_ratio, 2),
                    'Volatility_Pct': round(volatility_pct, 2),
                    
                    # Alerts
                    'AlertLevel': alert_level,
                    'IsUnstable': alert_level in ['CRITICAL', 'HIGH'],
                    
                    # Method & Quality (calculated once, same for all months)
                    'ForecastMethod': self._select_method(volatility_pct),
                    'DataQuality': data_quality,
                    'ConfidenceLevel': self._calculate_confidence(historical_data),
                    
                    # Metadata
                    'IsLatest': 1,
                    'CreatedDate': forecast_base_date
                }
                
                monthly_forecasts.append(monthly_result)
            
            logger.info(f"Generated 12-month forecast for {sku}: Avg Demand={demand_forecast_monthly:.2f}, Avg Fulfillment={fulfillment_forecast_monthly:.2f}")
            return monthly_forecasts
            
        except Exception as e:
            logger.error(f"Error generating forecast for {sku}: {e}")
            raise
    
    def _calculate_demand_forecast(self, df: pd.DataFrame) -> float:
        """
        Calculate demand forecast using adaptive method.
        Demand = All orders (SALESSTATUS 1, 2, 3)
        """
        try:
            # Filter for demand (all orders)
            demand_data = df[df['SALESSTATUS'].isin([1, 2, 3])].copy()
            
            if demand_data.empty:
                return 0.0
            
            # Aggregate by month
            demand_data['Month'] = pd.to_datetime(demand_data['OrderDate']).dt.to_period('M')
            monthly_demand = demand_data.groupby('Month')['Quantity'].sum()
            
            # Use last 3 months average (adaptive method)
            if len(monthly_demand) >= 3:
                recent_demand = monthly_demand.tail(3).mean()
            else:
                recent_demand = monthly_demand.mean()
            
            return float(recent_demand) if not pd.isna(recent_demand) else 0.0
            
        except Exception as e:
            logger.error(f"Error calculating demand forecast: {e}")
            return 0.0
    
    def _calculate_fulfillment_forecast(self, df: pd.DataFrame) -> float:
        """
        Calculate fulfillment forecast using adaptive method.
        Fulfillment = Shipped orders (SALESSTATUS 2, 3)
        """
        try:
            # Filter for fulfillment (shipped/invoiced)
            fulfillment_data = df[df['SALESSTATUS'].isin([2, 3])].copy()
            
            if fulfillment_data.empty:
                return 0.0
            
            # Aggregate by month
            fulfillment_data['Month'] = pd.to_datetime(fulfillment_data['OrderDate']).dt.to_period('M')
            monthly_fulfillment = fulfillment_data.groupby('Month')['Quantity'].sum()
            
            # Use last 3 months average (adaptive method)
            if len(monthly_fulfillment) >= 3:
                recent_fulfillment = monthly_fulfillment.tail(3).mean()
            else:
                recent_fulfillment = monthly_fulfillment.mean()
            
            return float(recent_fulfillment) if not pd.isna(recent_fulfillment) else 0.0
            
        except Exception as e:
            logger.error(f"Error calculating fulfillment forecast: {e}")
            return 0.0
    
    def _calculate_volatility(self, df: pd.DataFrame) -> float:
        """Calculate coefficient of variation for demand."""
        try:
            demand_data = df[df['SALESSTATUS'].isin([1, 2, 3])].copy()
            
            if demand_data.empty:
                return 0.0
            
            demand_data['Month'] = pd.to_datetime(demand_data['OrderDate']).dt.to_period('M')
            monthly_demand = demand_data.groupby('Month')['Quantity'].sum()
            
            if len(monthly_demand) < 2:
                return 0.0
            
            mean_demand = monthly_demand.mean()
            std_demand = monthly_demand.std()
            
            volatility = (std_demand / mean_demand * 100) if mean_demand > 0 else 0.0
            return float(volatility) if not pd.isna(volatility) else 0.0
            
        except Exception as e:
            logger.error(f"Error calculating volatility: {e}")
            return 0.0
    
    def _select_method(self, volatility_pct: float) -> str:
        """Select forecasting method based on volatility."""
        if volatility_pct > 50:
            return "Method 5 (Adaptive 3M - High Volatility)"
        elif volatility_pct > 30:
            return "Method 3 (Exp Smoothing - Medium Volatility)"
        elif volatility_pct > 20:
            return "Method 2 (WMA - Low-Medium Volatility)"
        else:
            return "Method 1 (SMA 12M - Stable)"
    
    def _determine_alert_level(self, utilization_ratio: float, backlog: float) -> str:
        """Determine alert level based on utilization and backlog."""
        if utilization_ratio < 20:
            return "CRITICAL"
        elif utilization_ratio < 40:
            return "HIGH"
        elif utilization_ratio < 60:
            return "MEDIUM"
        elif utilization_ratio < 80:
            return "LOW"
        else:
            return "STABLE"
    
    def _assess_data_quality(self, df: pd.DataFrame) -> str:
        """Assess data quality based on completeness."""
        if df.empty:
            return "INSUFFICIENT"
        
        # Count months with data
        df_copy = df.copy()
        df_copy['Month'] = pd.to_datetime(df_copy['OrderDate']).dt.to_period('M')
        unique_months = df_copy['Month'].nunique()
        
        if unique_months >= 12:
            return "EXCELLENT"
        elif unique_months >= 6:
            return "GOOD"
        elif unique_months >= 3:
            return "FAIR"
        else:
            return "POOR"
    
    def _calculate_confidence(self, df: pd.DataFrame) -> str:
        """Calculate confidence level."""
        quality = self._assess_data_quality(df)
        volatility = self._calculate_volatility(df)
        
        if quality in ["EXCELLENT", "GOOD"] and volatility < 30:
            return "HIGH"
        elif quality in ["GOOD", "FAIR"] and volatility < 50:
            return "MEDIUM"
        else:
            return "LOW"
    
    def _empty_forecast_monthly(self, sku: str, execution_id: str, error: str = None) -> List[Dict]:
        """Return 12 empty monthly forecast rows."""
        monthly_forecasts = []
        forecast_base_date = datetime.now()
        
        for month_offset in range(12):
            forecast_date = forecast_base_date + timedelta(days=30 * (month_offset + 1))
            forecast_month = month_offset + 1
            
            monthly_forecasts.append({
                'SKU': sku,
                'ExecutionID': execution_id,
                'ForecastDate': forecast_base_date,
                'ForecastMonth': forecast_month,
                'ForecastPeriod': forecast_date,
                'ForecastYear': forecast_date.year,
                'ForecastMonthNumber': forecast_date.month,
                'PeriodLabel': f"{forecast_date.year}-{forecast_date.month:02d}",
                'DemandForecast_Monthly': 0.0,
                'FulfillmentForecast_Monthly': 0.0,
                'BacklogProjection_Monthly': 0.0,
                'CapacityGap': 0.0,
                'UtilizationRatio_Pct': 0.0,
                'FulfillmentRate_Pct': 0.0,
                'Volatility_Pct': 0.0,
                'AlertLevel': 'NO_DATA',
                'IsUnstable': False,
                'ForecastMethod': 'N/A',
                'DataQuality': 'INSUFFICIENT',
                'ConfidenceLevel': 'NONE',
                'IsLatest': 1,
                'CreatedDate': forecast_base_date,
                'Error': error
            })
        
        return monthly_forecasts
    
    def _empty_forecast(self, sku: str, execution_id: str, error: str = None) -> Dict:
        """Return empty forecast result (legacy - for backward compatibility)."""
        return {
            'SKU': sku,
            'ExecutionID': execution_id,
            'ForecastDate': datetime.now(),
            'Horizon': self.horizon_months,
            'DemandForecast_Monthly': 0.0,
            'DemandForecast_12M': 0.0,
            'FulfillmentForecast_Monthly': 0.0,
            'FulfillmentForecast_12M': 0.0,
            'BacklogProjection_Monthly': 0.0,
            'BacklogProjection_12M': 0.0,
            'CapacityGap': 0.0,
            'UtilizationRatio_Pct': 0.0,
            'FulfillmentRate_Pct': 0.0,
            'Volatility_Pct': 0.0,
            'AlertLevel': 'NO_DATA',
            'IsUnstable': False,
            'ForecastMethod': 'N/A',
            'DataQuality': 'INSUFFICIENT',
            'ConfidenceLevel': 'NONE',
            'IsLatest': 1,
            'CreatedDate': datetime.now(),
            'Error': error
        }


def generate_dual_forecasts_for_sku(
    sku: str,
    execution_id: str,
    historical_data: pd.DataFrame,
    horizon: int = 12,
    lookback_months: int = 18
) -> Dict:
    """
    Standalone function to generate dual forecast for a SKU.
    
    Args:
        sku: SKU identifier
        execution_id: Execution tracking ID
        historical_data: In-memory historical data
        horizon: Forecast horizon in months
        lookback_months: Historical lookback period
        
    Returns:
        Forecast result dictionary
    """
    engine = DualForecastEngine()
    engine.horizon_months = horizon
    engine.lookback_months = lookback_months
    
    return engine.generate_forecast(sku, execution_id, historical_data)


def format_forecast_output(forecast: Dict) -> Dict:
    """Format forecast output for API response."""
    return {
        'sku': forecast.get('SKU'),
        'execution_id': forecast.get('ExecutionID'),
        'forecast_date': forecast.get('ForecastDate').isoformat() if forecast.get('ForecastDate') else None,
        'demand': {
            'monthly': forecast.get('DemandForecast_Monthly', 0),
            'annual': forecast.get('DemandForecast_12M', 0)
        },
        'fulfillment': {
            'monthly': forecast.get('FulfillmentForecast_Monthly', 0),
            'annual': forecast.get('FulfillmentForecast_12M', 0)
        },
        'backlog': {
            'monthly': forecast.get('BacklogProjection_Monthly', 0),
            'annual': forecast.get('BacklogProjection_12M', 0)
        },
        'metrics': {
            'utilization_ratio_pct': forecast.get('UtilizationRatio_Pct', 0),
            'fulfillment_rate_pct': forecast.get('FulfillmentRate_Pct', 0),
            'volatility_pct': forecast.get('Volatility_Pct', 0),
            'capacity_gap': forecast.get('CapacityGap', 0)
        },
        'alert': {
            'level': forecast.get('AlertLevel', 'UNKNOWN'),
            'is_unstable': forecast.get('IsUnstable', False)
        },
        'metadata': {
            'method': forecast.get('ForecastMethod', 'N/A'),
            'data_quality': forecast.get('DataQuality', 'UNKNOWN'),
            'confidence': forecast.get('ConfidenceLevel', 'UNKNOWN')
        }
    }
