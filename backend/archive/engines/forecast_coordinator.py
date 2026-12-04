"""
Dual Forecast Coordinator Module
==================================
Orchestrates demand forecasting and capacity-constrained fulfillment forecasting.

Purpose:
--------
Models demand and fulfillment when capacity is constrained.
Provides two complementary forecasts:
1. Demand Forecast - What customers want (for capacity planning)
2. Fulfillment Forecast - What we can ship (for revenue planning)
3. Backlog Projection - The gap requiring management

Date: November 4, 2025
Author: Demand Vision Analytics Team
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional
from datetime import datetime, timedelta
import logging

# Import existing forecast engine
from .demand_forecast_engine_v858 import DemandForecastEngineV858Enhanced

logger = logging.getLogger(__name__)


class DualForecastCoordinator:
    """
    Coordinates dual forecast generation with capacity constraints.
    
    Workflow:
    1. Generate unconstrained demand forecast using statistical methods
    2. Apply capacity constraints to generate realistic fulfillment forecast
    3. Calculate backlog projection (gap between demand and fulfillment)
    4. Provide risk metrics and alerts
    """
    
    def __init__(self, capacity_config: Dict):
        """
        Initialize the dual forecast coordinator.
        
        Args:
            capacity_config: Dictionary containing capacity limits by product/customer
        """
        if not capacity_config:
            raise ValueError("A capacity configuration must be supplied")
        self.demand_forecast_engine = DemandForecastEngineV858Enhanced()
        self.capacity_config = capacity_config
    
    def generate_dual_forecasts(
        self,
        sku_data_demand: pd.DataFrame,
        sku_data_fulfillment: pd.DataFrame,
        sku: str,
        current_backlog: float,
        horizon: int = 12,
        product_category: str = 'Default',
        customer_segment: str = 'Default'
    ) -> Dict:
        """
        Generate dual forecasts for a SKU.
        
        Args:
            sku_data_demand: Historical data including backorders (SALESSTATUS 1,2,3)
            sku_data_fulfillment: Historical data fulfilled only (SALESSTATUS 2,3)
            sku: SKU identifier
            current_backlog: Current backlog units for this SKU
            horizon: Forecast horizon in months
            product_category: Product category for capacity constraints
            customer_segment: Customer segment for priority allocation
            
        Returns:
            Dictionary containing:
            - demand_forecast: Unconstrained demand forecast
            - fulfillment_forecast: Capacity-constrained forecast
            - backlog_projection: Projected backlog trajectory
            - metrics: Key performance indicators
            - alerts: Risk alerts and warnings
        """
        
        logger.info(f"Generating dual forecasts for SKU: {sku}")
        
        # Step 1: Generate demand forecast (unconstrained)
        demand_forecast, demand_result = self._generate_demand_forecast(
            sku_data_demand, 
            sku, 
            horizon
        )
        
        # Step 2: Generate fulfillment baseline from historical fulfillment data
        fulfillment_baseline, fulfillment_result = self._generate_demand_forecast(
            sku_data_fulfillment,
            sku,
            horizon
        )
        
        # Step 3: Estimate capacity constraints
        capacity_limits = self._estimate_capacity_constraints(
            sku_data_fulfillment,
            product_category,
            customer_segment
        )
        
        # Step 4: Apply capacity constraints to demand forecast
        fulfillment_forecast = self._apply_capacity_constraints(
            demand_forecast,
            capacity_limits,
            product_category,
            customer_segment
        )
        
        # Step 5: Calculate backlog projection
        backlog_projection = self._calculate_backlog_trajectory(
            current_backlog,
            demand_forecast,
            fulfillment_forecast,
            horizon
        )
        
        # Step 6: Calculate metrics and generate alerts
        metrics = self._calculate_metrics(
            demand_forecast,
            fulfillment_forecast,
            backlog_projection
        )
        
        alerts = self._generate_alerts(metrics, backlog_projection)
        
        return {
            'sku': sku,
            'demand_forecast': demand_forecast,
            'demand_method': demand_result.get('Method', 'unknown'),
            'demand_mape': demand_result.get('MAPE', None),
            'fulfillment_forecast': fulfillment_forecast,
            'fulfillment_method': fulfillment_result.get('Method', 'unknown'),
            'fulfillment_mape': fulfillment_result.get('MAPE', None),
            'backlog_projection': backlog_projection,
            'capacity_limits': capacity_limits,
            'metrics': metrics,
            'alerts': alerts,
            'generated_at': datetime.now().isoformat()
        }
    
    def _generate_demand_forecast(
        self,
        sku_data: pd.DataFrame,
        sku: str,
        horizon: int
    ) -> Tuple[pd.DataFrame, Dict]:
        """
        Generate unconstrained demand forecast using existing Demand Forecast Engine.
        
        Args:
            sku_data: Historical demand data (includes backorders)
            sku: SKU identifier
            horizon: Forecast horizon
            
        Returns:
            Tuple of (forecast DataFrame, raw Demand Forecast Engine result dict)
        """
        try:
            # Use existing Demand Forecast Engine v858 for statistical forecasting
            forecast_result = self.demand_forecast_engine.process_sku(
                sku_code=sku,
                sku_data=sku_data
            )
            
            # Extract monthly forecast columns (Month1_Forecast through Month12_Forecast)
            demand_values = []
            method_used = forecast_result.get('Method', 'unknown')
            
            for i in range(1, horizon + 1):
                month_key = f'Month{i}_Forecast'
                if month_key in forecast_result:
                    demand_values.append(forecast_result[month_key])
                else:
                    demand_values.append(0)
            
            # Create forecast DataFrame
            forecast_periods = pd.date_range(
                start=datetime.now(),
                periods=horizon,
                freq='MS'  # Month start
            )
            
            demand_df = pd.DataFrame({
                'period': forecast_periods,
                'month': [f"Month{i+1}" for i in range(horizon)],
                'quantity': demand_values,
                'forecast_type': 'unconstrained_demand',
                'method': method_used
            })
            
            logger.info(f"Demand forecast generated for {sku}: {len(demand_df)} periods, method={method_used}")
            return demand_df, forecast_result
            
        except Exception as e:
            logger.error(f"Error generating demand forecast for {sku}: {e}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            # Return zero forecast as fallback
            fallback_df = pd.DataFrame({
                'period': pd.date_range(start=datetime.now(), periods=horizon, freq='MS'),
                'month': [f"Month{i+1}" for i in range(horizon)],
                'quantity': [0] * horizon,
                'forecast_type': 'unconstrained_demand',
                'method': 'error_fallback'
            })
            return fallback_df, {'error': str(e)}
    
    def _estimate_capacity_constraints(
        self,
        sku_data_fulfillment: pd.DataFrame,
        product_category: str,
        customer_segment: str
    ) -> Dict:
        """
        Estimate capacity constraints from historical fulfillment rates.
        
        Args:
            sku_data_fulfillment: Historical fulfillment data
            product_category: Product category
            customer_segment: Customer segment
            
        Returns:
            Dictionary with capacity limits
        """
        if self.capacity_config['use_dynamic_estimation']:
            # Calculate recent fulfillment rate
            lookback_months = self.capacity_config['lookback_months']
            recent_data = sku_data_fulfillment.tail(lookback_months * 30)  # Approx days
            
            if len(recent_data) > 0:
                avg_fulfillment = recent_data['ORDEREDSALESQUANTITY'].mean()
                dynamic_rate = min(avg_fulfillment / 100, 1.0) if avg_fulfillment > 0 else 0.1
            else:
                dynamic_rate = self.capacity_config['product_capacity'].get(
                    product_category,
                    self.capacity_config['product_capacity']['Default']
                )
        else:
            dynamic_rate = self.capacity_config['product_capacity'].get(
                product_category,
                self.capacity_config['product_capacity']['Default']
            )
        
        # Apply customer priority multiplier
        priority_multiplier = self.capacity_config['customer_priority'].get(
            customer_segment,
            self.capacity_config['customer_priority']['Default']
        )
        
        # Calculate effective capacity rate (capped at 100%)
        effective_rate = min(dynamic_rate * priority_multiplier, 1.0)
        
        return {
            'base_fulfillment_rate': dynamic_rate,
            'priority_multiplier': priority_multiplier,
            'effective_fulfillment_rate': effective_rate,
            'product_category': product_category,
            'customer_segment': customer_segment
        }
    
    def _apply_capacity_constraints(
        self,
        demand_forecast: pd.DataFrame,
        capacity_limits: Dict,
        product_category: str,
        customer_segment: str
    ) -> pd.DataFrame:
        """
        Apply capacity constraints to demand forecast.
        
        Args:
            demand_forecast: Unconstrained demand forecast
            capacity_limits: Capacity constraint parameters
            product_category: Product category
            customer_segment: Customer segment
            
        Returns:
            DataFrame with capacity-constrained fulfillment forecast
        """
        fulfillment_df = demand_forecast.copy()
        
        # Apply capacity constraint rate
        effective_rate = capacity_limits['effective_fulfillment_rate']
        
        fulfillment_df['quantity'] = (
            fulfillment_df['quantity'] * effective_rate
        ).round().astype(int)
        
        # Apply global capacity limit if specified
        global_limit = self.capacity_config.get('global_capacity_limit')
        if global_limit:
            fulfillment_df['quantity'] = fulfillment_df['quantity'].clip(
                upper=global_limit
            )
        
        fulfillment_df['forecast_type'] = 'capacity_constrained'
        fulfillment_df['capacity_utilization'] = (
            fulfillment_df['quantity'] / demand_forecast['quantity']
        ).replace([np.inf, -np.inf], 0).fillna(0)
        
        return fulfillment_df
    
    def _calculate_backlog_trajectory(
        self,
        current_backlog: float,
        demand_forecast: pd.DataFrame,
        fulfillment_forecast: pd.DataFrame,
        horizon: int
    ) -> pd.DataFrame:
        """
        Calculate backlog trajectory using queue theory.
        
        Formula: B(t) = B(t-1) + D(t) - F(t)
        
        Args:
            current_backlog: Starting backlog
            demand_forecast: Demand forecast DataFrame
            fulfillment_forecast: Fulfillment forecast DataFrame
            horizon: Number of periods
            
        Returns:
            DataFrame with backlog projection
        """
        backlog_trajectory = []
        backlog = current_backlog
        
        for i in range(horizon):
            demand = demand_forecast.iloc[i]['quantity']
            fulfillment = fulfillment_forecast.iloc[i]['quantity']
            
            # Queue dynamics: New backlog = Old backlog + Demand - Fulfillment
            backlog = max(backlog + demand - fulfillment, 0)
            
            backlog_trajectory.append({
                'period': demand_forecast.iloc[i]['period'],
                'month': demand_forecast.iloc[i]['month'],
                'backlog_start': current_backlog if i == 0 else backlog_trajectory[i-1]['backlog_end'],
                'demand': demand,
                'fulfillment': fulfillment,
                'backlog_growth': demand - fulfillment,
                'backlog_end': backlog
            })
        
        backlog_df = pd.DataFrame(backlog_trajectory)
        
        return backlog_df
    
    def _calculate_metrics(
        self,
        demand_forecast: pd.DataFrame,
        fulfillment_forecast: pd.DataFrame,
        backlog_projection: pd.DataFrame
    ) -> Dict:
        """
        Calculate key performance metrics.
        
        Args:
            demand_forecast: Demand forecast
            fulfillment_forecast: Fulfillment forecast
            backlog_projection: Backlog projection
            
        Returns:
            Dictionary with metrics
        """
        # Average metrics over forecast horizon
        avg_demand = demand_forecast['quantity'].mean()
        avg_fulfillment = fulfillment_forecast['quantity'].mean()
        avg_capacity_utilization = fulfillment_forecast['capacity_utilization'].mean()
        
        # Queue theory utilization (ρ = λ/μ)
        if avg_fulfillment > 0:
            utilization_ratio = avg_demand / avg_fulfillment
        else:
            utilization_ratio = float('inf')
        
        # System stability
        is_stable = utilization_ratio < 1.0
        
        # Backlog metrics
        final_backlog = backlog_projection.iloc[-1]['backlog_end']
        max_backlog = backlog_projection['backlog_end'].max()
        avg_backlog_growth = backlog_projection['backlog_growth'].mean()
        
        # Clearance time (months to clear backlog at current rate)
        if avg_fulfillment > 0:
            clearance_time = final_backlog / avg_fulfillment
        else:
            clearance_time = float('inf')
        
        return {
            'avg_demand_per_period': round(avg_demand, 2),
            'avg_fulfillment_per_period': round(avg_fulfillment, 2),
            'avg_capacity_utilization': round(avg_capacity_utilization, 4),
            'utilization_ratio_rho': round(utilization_ratio, 2),
            'system_stable': is_stable,
            'final_backlog': round(final_backlog, 2),
            'max_backlog': round(max_backlog, 2),
            'avg_backlog_growth': round(avg_backlog_growth, 2),
            'estimated_clearance_months': round(clearance_time, 1) if clearance_time != float('inf') else None
        }
    
    def _generate_alerts(
        self,
        metrics: Dict,
        backlog_projection: pd.DataFrame
    ) -> List[Dict]:
        """
        Generate risk alerts based on metrics.
        
        Args:
            metrics: Performance metrics
            backlog_projection: Backlog trajectory
            
        Returns:
            List of alert dictionaries
        """
        alerts = []
        
        # Alert 1: System instability
        if not metrics['system_stable']:
            alerts.append({
                'level': 'critical',
                'type': 'system_unstable',
                'message': f"System unstable: Demand/Fulfillment ratio = {metrics['utilization_ratio_rho']} (>1.0). Backlog will grow continuously.",
                'recommendation': 'Increase capacity or reduce demand to restore stability.'
            })
        
        # Alert 2: Growing backlog
        if metrics['avg_backlog_growth'] > 0:
            alerts.append({
                'level': 'warning',
                'type': 'backlog_growing',
                'message': f"Backlog growing by average {metrics['avg_backlog_growth']:.0f} units/period.",
                'recommendation': 'Implement backlog clearing strategy or increase fulfillment capacity.'
            })
        
        # Alert 3: Long clearance time
        if metrics['estimated_clearance_months'] and metrics['estimated_clearance_months'] > 12:
            alerts.append({
                'level': 'warning',
                'type': 'long_clearance_time',
                'message': f"Backlog clearance time: {metrics['estimated_clearance_months']:.1f} months.",
                'recommendation': 'Customer cancellation risk high for aged backorders. Proactive communication needed.'
            })
        
        # Alert 4: Low capacity utilization
        if metrics['avg_capacity_utilization'] < 0.20:
            alerts.append({
                'level': 'critical',
                'type': 'low_capacity',
                'message': f"Capacity utilization only {metrics['avg_capacity_utilization']*100:.1f}% of demand.",
                'recommendation': 'Significant capacity expansion required or demand management needed.'
            })
        
        return alerts


def format_forecast_output(dual_forecast_result: Dict) -> str:
    """
    Format dual forecast result for display.
    
    Args:
        dual_forecast_result: Result from generate_dual_forecasts()
        
    Returns:
        Formatted string output
    """
    output = []
    output.append(f"\n{'='*70}")
    output.append(f"DUAL FORECAST REPORT - SKU: {dual_forecast_result['sku']}")
    output.append(f"{'='*70}\n")
    
    # Metrics
    metrics = dual_forecast_result['metrics']
    output.append("KEY METRICS:")
    output.append(f"  Average Demand/Period:       {metrics['avg_demand_per_period']:,.0f} units")
    output.append(f"  Average Fulfillment/Period:  {metrics['avg_fulfillment_per_period']:,.0f} units")
    output.append(f"  Capacity Utilization:        {metrics['avg_capacity_utilization']*100:.1f}%")
    output.append(f"  Utilization Ratio (ρ):       {metrics['utilization_ratio_rho']}")
    output.append(f"  System Stable:               {'✓ YES' if metrics['system_stable'] else '✗ NO'}")
    output.append(f"  Final Backlog Projection:    {metrics['final_backlog']:,.0f} units")
    output.append(f"  Backlog Clearance Time:      {metrics['estimated_clearance_months']:.1f} months\n")
    
    # Alerts
    if dual_forecast_result['alerts']:
        output.append("ALERTS:")
        for alert in dual_forecast_result['alerts']:
            symbol = "🔴" if alert['level'] == 'critical' else "⚠️"
            output.append(f"  {symbol} [{alert['level'].upper()}] {alert['type']}")
            output.append(f"     {alert['message']}")
            output.append(f"     → {alert['recommendation']}\n")
    else:
        output.append("ALERTS: None\n")
    
    output.append(f"{'='*70}\n")
    
    return "\n".join(output)


def generate_dual_forecasts_for_sku(
    coordinator: DualForecastCoordinator,
    sku: str,
    data: Dict,
    horizon: int = 12,
    lookback_months: int = 18,
    customer_segment: Optional[str] = None
) -> Dict:
    """
    Generate dual forecasts for a SKU from supplied in-memory datasets.
    
    This is the main entry point for generating forecasts from a SKU code.
    
    Args:
        coordinator: Initialized DualForecastCoordinator instance
        sku: SKU/Model code (e.g., 'SKU12345')
        data: Demand, fulfillment, backlog, category, and metadata inputs
        horizon: Number of months to forecast (default 12)
        lookback_months: Months of historical data to use (default 18)
        customer_segment: Optional customer segment for priority
        
    Returns:
        Dictionary containing dual forecasts, backlog projection, metrics, and alerts
        
    Example:
        >>> coordinator = DualForecastCoordinator(capacity_config)
        >>> result = generate_dual_forecasts_for_sku(coordinator, 'SKU12345', data, horizon=12)
        >>> print(format_forecast_output(result))
    """
    logger.info(f"Generating dual forecasts for SKU: {sku}")
    
    demand_data = data['demand_data']
    fulfillment_data = data['fulfillment_data']
    current_backlog = data['current_backlog']
    product_category = data['product_category']
    
    logger.info(f"  Demand records: {len(demand_data)}")
    logger.info(f"  Fulfillment records: {len(fulfillment_data)}")
    logger.info(f"  Current backlog: {current_backlog:.0f} units")
    logger.info(f"  Product category: {product_category}")
    
    # Step 2: Check if we have enough data
    if len(demand_data) < 6:
        logger.warning(f"Insufficient demand data for SKU {sku} (only {len(demand_data)} records)")
        return {
            'error': 'insufficient_data',
            'message': f'Need at least 6 months of demand data, found {len(demand_data)} records',
            'sku': sku,
            'demand_records': len(demand_data),
            'fulfillment_records': len(fulfillment_data)
        }
    
    # Step 3: Generate dual forecasts
    result = coordinator.generate_dual_forecasts(
        sku_data_demand=demand_data,
        sku_data_fulfillment=fulfillment_data,
        sku=sku,
        current_backlog=current_backlog,
        horizon=horizon,
        product_category=product_category,
        customer_segment=customer_segment
    )
    
    # Step 4: Add metadata
    result['sku'] = sku
    result['product_category'] = product_category
    result['metadata'] = data['metadata']
    result['data_quality'] = {
        'demand_records': len(demand_data),
        'fulfillment_records': len(fulfillment_data),
        'lookback_months': lookback_months,
        'current_backlog': current_backlog,
        'backlog_count': data['backlog_count'],
        'avg_backlog_age_days': data['avg_backlog_age_days'],
        'fetched_at': data['fetched_at']
    }
    
    logger.info(f"Dual forecasts generated successfully for {sku}")
    return result



