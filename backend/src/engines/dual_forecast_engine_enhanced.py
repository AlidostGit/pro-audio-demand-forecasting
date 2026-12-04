"""
In-memory demand and fulfillment forecasts with backlog projection.

Forecasting methods include weighted averages, Croston, and ensembles.
The selected method depends on volume and demand intermittency.
"""

ENGINE_VERSION = "V9.1"  # Version identifier for logging
ENGINE_DATE = "2025-12-26"

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta
import logging
import re
from sklearn.linear_model import LinearRegression
from scipy import stats

logger = logging.getLogger(__name__)


# ============================================================================
# HELPER CLASSES FROM DEMAND FORECAST ENGINE V8.5.8
# ============================================================================

class SeasonalityDetector:
    """Detect and calculate seasonal patterns - from Demand Forecast Engine V8.5.8"""
    
    def __init__(self):
        self.logger = logger
    
    def detect_patterns(self, monthly_data: pd.Series, sku_code: str) -> Dict:
        """
        Detect seasonal patterns in monthly data.
        
        Args:
            monthly_data: Series of monthly values
            sku_code: SKU identifier for logging
        
        Returns:
            Dictionary with seasonal factors and pattern strength
        """
        if len(monthly_data) < 6:
            return self._no_pattern_result()
        
        patterns = {
            'monthly_factors': self._calculate_monthly_factors(monthly_data),
            'seasonal_strength': self._measure_strength(monthly_data),
            'pattern_confidence': self._assess_confidence(monthly_data),
            'has_seasonality': False
        }
        
        # Determine if significant seasonality exists
        patterns['has_seasonality'] = patterns['seasonal_strength'] > 0.15
        
        self.logger.debug(f"{sku_code}: Seasonality strength={patterns['seasonal_strength']:.2f}, "
                         f"confidence={patterns['pattern_confidence']:.2f}")
        
        return patterns
    
    def _calculate_monthly_factors(self, monthly_data: pd.Series) -> List[float]:
        """Calculate 12-month seasonal factors using 70/30 weighting"""
        if len(monthly_data) < 12:
            return [1.0] * 12
        
        # Group by month position (1-12)
        monthly_groups = {}
        for i, value in enumerate(monthly_data):
            month_pos = (i % 12) + 1
            if month_pos not in monthly_groups:
                monthly_groups[month_pos] = []
            monthly_groups[month_pos].append(value)
        
        overall_mean = monthly_data.mean()
        seasonal_factors = []
        
        for month in range(1, 13):
            if month in monthly_groups and len(monthly_groups[month]) > 0:
                month_values = pd.Series(monthly_groups[month])
                # Apply 70/30 weighting (recent vs older)
                month_avg = self._apply_70_30_weighting(month_values)
                factor = month_avg / overall_mean if overall_mean > 0 else 1.0
                # Limit extreme factors
                factor = max(0.5, min(2.0, factor))
                seasonal_factors.append(factor)
            else:
                seasonal_factors.append(1.0)
        
        return seasonal_factors
    
    def _apply_70_30_weighting(self, values: pd.Series) -> float:
        """Apply 70% weight to recent, 30% to older values"""
        if len(values) == 1:
            return values.iloc[0]
        elif len(values) == 2:
            return 0.7 * values.iloc[-1] + 0.3 * values.iloc[0]
        else:
            recent = values.tail(2).mean()
            older = values.head(len(values) - 2).mean()
            return 0.7 * recent + 0.3 * older
    
    def _measure_strength(self, monthly_data: pd.Series) -> float:
        """Measure seasonal pattern strength (0-1)"""
        try:
            if len(monthly_data) < 12:
                return 0.0
            
            factors = self._calculate_monthly_factors(monthly_data)
            cv = np.std(factors) / np.mean(factors) if np.mean(factors) > 0 else 0
            strength = min(1.0, cv / 0.3)  # Normalize to 0-1
            return float(strength)
        except:
            return 0.0
    
    def _assess_confidence(self, monthly_data: pd.Series) -> float:
        """Assess confidence in seasonal pattern (0-1)"""
        data_length = len(monthly_data)
        if data_length >= 24:
            return 0.9
        elif data_length >= 18:
            return 0.7
        elif data_length >= 12:
            return 0.5
        else:
            return 0.3
    
    def _no_pattern_result(self) -> Dict:
        """Return result indicating no seasonal pattern"""
        return {
            'monthly_factors': [1.0] * 12,
            'seasonal_strength': 0.0,
            'pattern_confidence': 0.0,
            'has_seasonality': False
        }


class CrisisDetector:
    """
    V9.0 CRISIS DETECTION & ADJUSTMENT SYSTEM (Dec 24, 2025)
    =========================================================
    Automatically detects demand anomalies and applies dynamic corrections.
    
    SOLUTION:
    - Automatic detection of 5 crisis levels
    - Dynamic adjustment factors (0.20-1.30x)
    - Dampening overrides (0.80-0.92)
    - No manual intervention required
    
    CRISIS LEVELS:
    1. SEVERE_CRISIS: Recent < 20% of historical → 0.20x adjustment
    2. MODERATE_CRISIS: Recent 20-50% → 0.40x adjustment
    3. RECOVERING: Recent 20-80% + improving → 0.50-0.90x adjustment
    4. BOOM: Recent >150% → 1.20-1.30x adjustment
    5. NONE: Recent 80-150% → 1.0x (normal)
    """
    
    def __init__(self, lookback_months: int = 12, recent_months: int = 3):
        """
        Initialize crisis detector.
        
        Args:
            lookback_months: Historical baseline period (default: 12)
            recent_months: Recent period to compare (default: 3)
        """
        self.lookback_months = lookback_months
        self.recent_months = recent_months
    
    def detect_crisis(self, monthly_series: pd.Series, sku: str = "UNKNOWN") -> Dict:
        """
        Detect if SKU is in crisis, recovery, or boom state.
        
        Args:
            monthly_series: Historical monthly sales data
            sku: SKU identifier for logging
        
        Returns:
            Dict with crisis_level, adjustment_factor, dampening_override, etc.
        """
        try:
            if len(monthly_series) < self.recent_months + 3:
                return self._no_crisis_result("Insufficient data for crisis detection")
            
            # CRITICAL FIX (Dec 25): Exclude incomplete current month from crisis detection
            # If we're on Dec 25, monthly_series includes partial December data which biases the ratio
            # Solution: Use only COMPLETE months for crisis detection
            current_date = datetime.now()
            last_complete_month = (current_date.replace(day=1) - timedelta(days=1)).month
            
            # Filter to complete months only (exclude current incomplete month)
            if len(monthly_series) > 0 and hasattr(monthly_series.index[-1], 'month'):
                last_data_month = monthly_series.index[-1].month
                if last_data_month == current_date.month:
                    # Current month is incomplete, exclude it
                    monthly_series = monthly_series.iloc[:-1]
                    logger.debug(f"{sku}: Excluded incomplete current month from crisis detection")
            
            if len(monthly_series) < self.recent_months + 3:
                return self._no_crisis_result("Insufficient complete months for crisis detection")
            
            # Split data: historical baseline vs current state (using complete months only)
            recent_data = monthly_series.iloc[-self.recent_months:]
            historical_data = monthly_series.iloc[:-self.recent_months]
            
            if len(historical_data) == 0:
                return self._no_crisis_result("No historical baseline available")
            
            # Calculate indicators
            indicators = self._calculate_indicators(historical_data, recent_data)
            
            # Determine crisis level
            crisis_level, adjustment_factor, dampening_override, explanation = \
                self._determine_crisis_level(indicators)
            
            return {
                'crisis_level': crisis_level,
                'adjustment_factor': adjustment_factor,
                'dampening_override': dampening_override,
                'confidence_flag': crisis_level,
                'indicators': indicators,
                'explanation': explanation,
                'sku': sku
            }
            
        except Exception as e:
            return self._no_crisis_result(f"Error in crisis detection: {str(e)}")
    
    def _calculate_indicators(self, historical_data: pd.Series, recent_data: pd.Series) -> Dict:
        """Calculate all crisis indicators."""
        # Indicator 1: Recent vs Historical Ratio
        hist_avg = historical_data.mean()
        recent_avg = recent_data.mean()
        ratio = recent_avg / hist_avg if hist_avg > 0 else 1.0
        
        # Indicator 2: Trend Direction
        recent_list = recent_data.tolist()
        if len(recent_list) >= 3:
            is_declining = recent_list[-1] < recent_list[-2] < recent_list[-3]
            is_recovering = recent_list[-1] > recent_list[-2] > recent_list[-3]
            trend = 'DECLINING' if is_declining else ('RECOVERING' if is_recovering else 'STABLE')
        else:
            trend = 'UNKNOWN'
        
        # Indicator 3: Volatility Spike
        hist_cv = historical_data.std() / hist_avg if hist_avg > 0 else 0
        recent_cv = recent_data.std() / recent_avg if recent_avg > 0 else 0
        volatility_ratio = recent_cv / hist_cv if hist_cv > 0 else 1.0
        
        # Indicator 4: Zero-Demand Months
        hist_zeros = len(historical_data[historical_data == 0])
        recent_zeros = len(recent_data[recent_data == 0])
        hist_zero_pct = hist_zeros / len(historical_data) if len(historical_data) > 0 else 0
        recent_zero_pct = recent_zeros / len(recent_data) if len(recent_data) > 0 else 0
        
        return {
            'historical_avg': hist_avg,
            'recent_avg': recent_avg,
            'ratio': ratio,
            'trend': trend,
            'hist_cv': hist_cv,
            'recent_cv': recent_cv,
            'volatility_ratio': volatility_ratio,
            'hist_zero_pct': hist_zero_pct,
            'recent_zero_pct': recent_zero_pct
        }
    
    def _determine_crisis_level(self, indicators: Dict) -> tuple:
        """
        Determine crisis level and adjustment parameters.
        
        Returns:
            (crisis_level, adjustment_factor, dampening_override, explanation)
        """
        ratio = indicators['ratio']
        trend = indicators['trend']
        volatility_ratio = indicators['volatility_ratio']
        
        # SEVERE CRISIS: Recent < 20% of Historical
        if ratio < 0.20:
            return (
                'SEVERE_CRISIS',
                0.20,
                0.80,
                f"Severe crisis: Recent demand is {ratio*100:.1f}% of historical. Applying 80% reduction."
            )
        
        # MODERATE CRISIS: Recent 20-50% of Historical
        elif ratio < 0.50:
            if trend == 'RECOVERING':
                adj_factor = 0.50 + (ratio - 0.20) * 0.67  # 0.50-0.70 range
                return (
                    'RECOVERING',
                    adj_factor,
                    0.88,
                    f"Recovering from crisis: Recent is {ratio*100:.1f}% and improving. "
                    f"Applying {(1-adj_factor)*100:.0f}% reduction."
                )
            else:
                return (
                    'MODERATE_CRISIS',
                    0.40,
                    0.85,
                    f"Moderate crisis: Recent is {ratio*100:.1f}% of historical. Applying 60% reduction."
                )
        
        # RECOVERY: Recent 50-80% + Improving
        elif ratio < 0.80:
            if trend == 'RECOVERING':
                adj_factor = 0.70 + (ratio - 0.50) * 0.67  # 0.70-0.90 range
                return (
                    'RECOVERING',
                    adj_factor,
                    0.88,
                    f"Recovering: Recent is {ratio*100:.1f}% and improving. "
                    f"Applying {(1-adj_factor)*100:.0f}% reduction."
                )
            else:
                return (
                    'MODERATE_CRISIS',
                    0.60,
                    0.85,
                    f"Weak demand: Recent is {ratio*100:.1f}% of historical. Applying 40% reduction."
                )
        
        # BOOM: Recent >150% of Historical
        elif ratio > 1.50:
            if volatility_ratio > 2.0:
                # High volatility = spike, be conservative
                return (
                    'BOOM',
                    1.20,
                    0.92,
                    f"Demand spike: Recent is {ratio*100:.1f}% but volatile. Applying 20% increase."
                )
            else:
                # Low volatility = sustained boom
                return (
                    'BOOM',
                    1.30,
                    0.92,
                    f"Sustained boom: Recent is {ratio*100:.1f}% of historical. Applying 30% increase."
                )
        
        # NORMAL: Recent 80-150% of Historical
        else:
            return (
                'NONE',
                1.0,
                0.88,
                f"Normal demand: Recent is {ratio*100:.1f}% of historical."
            )
    
    def _no_crisis_result(self, reason: str) -> Dict:
        """Return default result when crisis detection can't run."""
        return {
            'crisis_level': 'NONE',
            'adjustment_factor': 1.0,
            'dampening_override': 0.88,
            'confidence_flag': 'NORMAL',
            'indicators': {},
            'explanation': reason,
            'sku': 'UNKNOWN'
        }


class SKUParser:
    """Parse SKU code to extract brand/category - from Demand Forecast Engine V8.5.8"""
    
    @staticmethod
    def parse_sku(sku_code: str) -> Dict:
        """
        Parse SKU code to extract brand information.
        
        Args:
            sku_code: SKU identifier
        
        Returns:
            Dictionary with parsed SKU components
        """
        try:
            # SKU Format: XXXX-XXXXX-XXX
            parts = sku_code.split('-')
            
            if len(parts) >= 2:
                product_code = parts[0]
                model_code = parts[1]
                region = parts[2] if len(parts) > 2 else 'GLOBAL'
                
                return {
                    'product_code': product_code,
                    'model_code': model_code,
                    'region': region,
                    'is_strategic': product_code.startswith('06'),  # Mixers
                    'sku_code': sku_code
                }
            else:
                return {
                    'product_code': sku_code,
                    'model_code': sku_code,
                    'region': 'UNKNOWN',
                    'is_strategic': False,
                    'sku_code': sku_code
                }
        except:
            return {
                'product_code': sku_code,
                'model_code': sku_code,
                'region': 'UNKNOWN',
                'is_strategic': False,
                'sku_code': sku_code
            }


class IntermittencyDetector:
    """Detect intermittent demand patterns - from Demand Forecast Engine V8.5.8"""
    
    @staticmethod
    def calculate_adi(monthly_data: pd.Series) -> float:
        """
        Calculate Average Demand Interval (ADI).
        
        ADI = Average number of periods between non-zero demands
        """
        if len(monthly_data) == 0:
            return 0.0
        
        non_zero_indices = np.where(monthly_data > 0)[0]
        
        if len(non_zero_indices) <= 1:
            return len(monthly_data)
        
        intervals = np.diff(non_zero_indices)
        adi = np.mean(intervals) if len(intervals) > 0 else 1.0
        
        return float(adi)
    
    @staticmethod
    def calculate_cv(monthly_data: pd.Series) -> float:
        """
        Calculate Coefficient of Variation (CV).
        
        CV = Std Dev / Mean
        """
        if len(monthly_data) == 0:
            return 0.0
        
        non_zero_data = monthly_data[monthly_data > 0]
        
        if len(non_zero_data) == 0:
            return 0.0
        
        mean_val = non_zero_data.mean()
        std_val = non_zero_data.std()
        
        cv = std_val / mean_val if mean_val > 0 else 0.0
        
        return float(cv)
    
    @classmethod
    def is_intermittent(cls, monthly_data: pd.Series) -> bool:
        """
        Determine if demand is intermittent.
        
        Criteria: ADI > 1.32 (Syntetos et al., 2005)
        """
        adi = cls.calculate_adi(monthly_data)
        return adi > 1.32


class CrostonForecaster:
    """Croston's method for intermittent demand - from Demand Forecast Engine V8.5.8"""
    
    @staticmethod
    def forecast(monthly_data: pd.Series, horizon: int = 12, alpha: float = 0.1) -> List[float]:
        """
        Apply Croston's method for intermittent demand forecasting.
        
        Args:
            monthly_data: Historical monthly demand
            horizon: Forecast horizon in months
            alpha: Smoothing parameter (0-1)
        
        Returns:
            List of forecasted values for each month
        """
        if len(monthly_data) == 0:
            return [0.0] * horizon
        
        # Separate demand size and inter-arrival time
        non_zero_demands = []
        intervals = []
        
        last_demand_idx = -1
        for i, value in enumerate(monthly_data):
            if value > 0:
                non_zero_demands.append(value)
                if last_demand_idx >= 0:
                    intervals.append(i - last_demand_idx)
                last_demand_idx = i
        
        if len(non_zero_demands) == 0:
            return [0.0] * horizon
        
        # Initialize estimates
        avg_demand_size = np.mean(non_zero_demands)
        avg_interval = np.mean(intervals) if len(intervals) > 0 else 1.0
        
        # Apply exponential smoothing to both components
        for demand in non_zero_demands:
            avg_demand_size = alpha * demand + (1 - alpha) * avg_demand_size
        
        for interval in intervals:
            avg_interval = alpha * interval + (1 - alpha) * avg_interval
        
        # Forecast = (average demand size) / (average interval)
        forecast_value = avg_demand_size / avg_interval if avg_interval > 0 else 0.0
        
        return [float(forecast_value)] * horizon


# ============================================================================
# MAIN DUAL FORECAST ENGINE CLASS
# ============================================================================

class DualForecastEngineEnhanced:
    """
    Production dual forecast engine integrating Demand Forecast Engine V8.5.8 logic.
    
    Generates:
    1. Demand Forecast (SALESSTATUS 1,2,3) - for manufacturing planning
    2. Fulfillment Forecast (SALESSTATUS 2,3) - for revenue planning
    3. Backlog Projection - gap analysis
    """
    
    def __init__(
        self,
        presales_by_sku: Optional[Dict[str, pd.DataFrame]] = None,
        category_monthly_data: Optional[Dict[str, pd.DataFrame]] = None
    ):
        """Initialize with per-SKU presales and per-category monthly averages."""
        self.presales_by_sku = presales_by_sku if presales_by_sku is not None else {}
        self.horizon_months = 12
        self.lookback_months = 24
        
        # Initialize helper classes
        self.seasonality_detector = SeasonalityDetector()
        self.sku_parser = SKUParser()
        self.intermittency_detector = IntermittencyDetector()
        self.croston_forecaster = CrostonForecaster()
        
        # V9.0: Crisis detection system (Dec 24, 2025)
        self.crisis_detector = CrisisDetector(lookback_months=12, recent_months=3)
        
        self.category_monthly_data = category_monthly_data if category_monthly_data is not None else {}
        self.category_patterns_cache = {}
        
        # Log engine version on initialization
        logger.info(f"=" * 80)
        logger.info(f"DUAL FORECAST ENGINE INITIALIZED - {ENGINE_VERSION} ({ENGINE_DATE})")
        logger.info(f"Intermittency Fix Applied: minimal/simple_average probability adjustment")
        logger.info(f"=" * 80)
        
        # V6.0: Strategic SKU floor protection cache
        self.strategic_floor_config = None
        self.floor_analysis_date = None
        
        logger.info("DualForecastEngineEnhanced V9.0 initialized with crisis detection & multi-method forecasting")
    
    # ========================================================================
    # V6.0 ENHANCEMENTS: SELF-IDENTIFYING STRATEGIC FLOOR PROTECTION
    # ========================================================================
    
    def identify_strategic_skus_and_floors(self, sku_metrics: pd.DataFrame, lookback_months: int = 12) -> Dict:
        """
        V7.0: MANUS'S DATA-DRIVEN Strategic Floor Protection System.
        
        Uses volume and volatility rules to identify strategic floors.
        
        Args:
            sku_metrics: Per-SKU volume and volatility metrics.
            lookback_months: Number of months represented by the metrics.
        
        Returns:
            Dictionary with structure:
            {
                'sku_floors': {
                    'sku_code': {'floor_pct': 0.80, 'volume_12m': 2400, 'cv': 0.1,
                                 'monthly_volume': 200.0, 'reason': 'Very High Volume (2000+)'}
                },
                'strategic_skus': set(['sku1', 'sku2', ...]),
                'analysis_date': datetime,
                'lookback_months': 12,
                'total_skus_analyzed': 1,
                'strategic_sku_count': 1,
                'floor_distribution': {'80%': 1, 'NO_FLOOR': 0}
            }
        """
        if sku_metrics is None:
            raise ValueError("SKU metrics must be supplied")
        if sku_metrics.empty:
            logger.warning("No SKU metrics supplied for strategic floor analysis")
            return self._empty_floor_config()
        
        logger.info(f"V7.1 MANUS FIX: Identifying strategic SKUs using volume+CV rules from last {lookback_months} months...")
        
        try:
            analysis_start = datetime.now()
            
            logger.info(f"Analyzing {len(sku_metrics)} SKUs for Manus floor analysis")
            
            # ===================================================================
            # STEP 2: Apply Manus's volume+CV rules to each SKU
            # ===================================================================
            sku_floors = {}
            strategic_skus = set()
            floor_distribution = {'80%': 0, 'NO_FLOOR': 0}
            
            for _, row in sku_metrics.iterrows():
                sku = row['SKU']
                volume_12m = row['Total_Volume_12M']
                cv = row['CV'] if pd.notna(row['CV']) else 0.0
                monthly_volume = row['Avg_Monthly_Volume']
                
                # MANUS'S DATA-DRIVEN RULES
                if volume_12m >= 2000:
                    # Rule 1: Very High Volume (93-100% benefit)
                    floor_pct = 0.80
                    reason = f"Very High Volume ({volume_12m:.0f} units/year)"
                    strategic_skus.add(sku)
                    floor_distribution['80%'] += 1
                    
                elif volume_12m >= 1000 and cv >= 0.5:
                    # Rule 2: High Volume + Volatile (90-91% benefit)
                    floor_pct = 0.80
                    reason = f"High Volume + Volatile (Vol={volume_12m:.0f}, CV={cv:.2f})"
                    strategic_skus.add(sku)
                    floor_distribution['80%'] += 1
                    
                elif volume_12m >= 100 and cv >= 0.5:
                    # Rule 3: Medium Volume + Volatile (72-77% benefit)
                    floor_pct = 0.80
                    reason = f"Medium Volume + Volatile (Vol={volume_12m:.0f}, CV={cv:.2f})"
                    strategic_skus.add(sku)
                    floor_distribution['80%'] += 1
                    
                else:
                    # Rule 4: All others - NO FLOOR (floor hurts these SKUs!)
                    floor_pct = None  # NO FLOOR!
                    reason = "NO_FLOOR_CONFIG"
                    floor_distribution['NO_FLOOR'] += 1
                
                sku_floors[sku] = {
                    'floor_pct': floor_pct,
                    'volume_12m': volume_12m,
                    'cv': cv,
                    'monthly_volume': monthly_volume,
                    'reason': reason
                }
            
            # ===================================================================
            # STEP 3: Build final floor configuration
            # ===================================================================
            analysis_duration = (datetime.now() - analysis_start).total_seconds()
            
            floor_config = {
                'sku_floors': sku_floors,
                'strategic_skus': strategic_skus,
                'analysis_date': datetime.now(),
                'lookback_months': lookback_months,
                'total_skus_analyzed': len(sku_metrics),
                'strategic_sku_count': len(strategic_skus),
                'floor_distribution': floor_distribution,
                'analysis_duration_seconds': analysis_duration
            }
            
            # Cache the result
            self.strategic_floor_config = floor_config
            self.floor_analysis_date = datetime.now()
            
            logger.info(f"V7.1 MANUS FIX: Floor analysis complete in {analysis_duration:.1f}s")
            logger.info(f"  Total SKUs: {len(sku_metrics)}")
            logger.info(f"  SKUs with 80% floor: {floor_distribution['80%']} ({100.0*floor_distribution['80%']/len(sku_metrics):.1f}%)")
            logger.info(f"  SKUs with NO floor: {floor_distribution['NO_FLOOR']} ({100.0*floor_distribution['NO_FLOOR']/len(sku_metrics):.1f}%)")
            logger.info(f"  Expected MAPE improvement: 15-20% overall!")
            
            return floor_config
            
        except Exception as e:
            logger.error(f"Error in identify_strategic_skus_and_floors: {e}", exc_info=True)
            raise
    
    def _empty_floor_config(self) -> Dict:
        """Return an empty floor configuration when no metrics are available."""
        return {
            'sku_floors': {},
            'strategic_skus': set(),
            'analysis_date': datetime.now(),
            'lookback_months': 12,
            'total_skus_analyzed': 0,
            'strategic_sku_count': 0,
            'floor_distribution': {'80%': 0, 'NO_FLOOR': 0},
            'analysis_duration_seconds': 0
        }
    
    def get_applied_floor(self, sku: str) -> Dict:
        """
        V7.0 MANUS FIX: Get the applied floor for a specific SKU using volume+CV rules.
        
        Args:
            sku: SKU identifier
        
        Returns:
            Dictionary with:
            {
                'floor_pct': 0.80 or None,
                'reason': 'Very High Volume (2400 units/year)',
                'is_strategic': True,
                'volume_12m': 2400,
                'cv': 0.1
            }
        """
        if not self.strategic_floor_config:
            logger.warning("No floor config loaded - call identify_strategic_skus_and_floors() first")
            return {'floor_pct': None, 'reason': 'NO_FLOOR_CONFIG', 'is_strategic': False}
        
        try:
            # Get floor data for this SKU
            sku_floor_data = self.strategic_floor_config['sku_floors'].get(sku, {})
            
            if not sku_floor_data:
                # SKU not in analyzed set (no historical data)
                logger.debug(f"{sku}: No historical data, defaulting to NO_FLOOR")
                return {'floor_pct': None, 'reason': 'NO_FLOOR_CONFIG', 'is_strategic': False}
            
            floor_pct = sku_floor_data.get('floor_pct')
            reason = sku_floor_data.get('reason', 'NO_FLOOR_CONFIG')
            is_strategic = sku in self.strategic_floor_config['strategic_skus']
            
            return {
                'floor_pct': floor_pct,
                'reason': reason,
                'is_strategic': is_strategic,
                'volume_12m': sku_floor_data.get('volume_12m', 0),
                'cv': sku_floor_data.get('cv', 0.0),
                'sku_backorder_pct': 0.0,  # Not used in V7.0 (backorder logic removed)
                'monthly_volume': sku_floor_data.get('monthly_volume', 0)
            }
            
        except Exception as e:
            logger.error(f"Error getting floor for {sku}: {e}", exc_info=True)
            return {'floor_pct': None, 'reason': 'ERROR', 'is_strategic': False}
    
    # ========================================================================
    # V5.0 ENHANCEMENTS: TIER CLASSIFICATION & METHOD SELECTION
    # ========================================================================
    
    def classify_tier(self, total_volume: float, months_with_sales: int) -> str:
        """
        V5.0: Classify SKU into Flagship/Core/LongTail tier based on volume and data availability.
        
        Tier classification determines MAPE targets and method selection priority.
        
        Thresholds (from Demand Forecast Engine V8.5.8):
        - Flagship: Volume >= 1000 AND Months >= 8 (Target MAPE: 30%)
        - Core: Volume >= 100 AND Months >= 4 (Target MAPE: 45%)
        - LongTail: Everything else (Target MAPE: 70%)
        
        Args:
            total_volume: Total historical sales volume (all months combined)
            months_with_sales: Number of months with non-zero sales
            
        Returns:
            str: 'Flagship', 'Core', or 'LongTail'
        """
        if total_volume >= 1000 and months_with_sales >= 8:
            return 'Flagship'
        elif total_volume >= 100 and months_with_sales >= 4:
            return 'Core'
        else:
            return 'LongTail'
    
    def determine_forecasting_method(self, monthly_data: pd.Series, tier: str, 
                                    total_volume: float, sku_code: str) -> str:
        """
        V5.0: Select optimal forecasting method based on volume and intermittency.
        
        CRITICAL: Uses BOTH volume AND intermittency patterns (not just one).
        Selects a method using volume and intermittency.
        
        METHOD SELECTION RULES:
        
        RULE 1: Volume < 20 units → "minimal" (safety stock)
          - Too little data for any forecasting method
          - Return 50% of historical average as safety stock
          - Target MAPE: 80-120% (acceptable for minimal SKUs)
        
        RULE 2: Volume 20-50 units → "simple_average" (70/30 weighted)
          - Insufficient data for ensemble
          - Too regular for Croston
          - Use weighted average with seasonal variation
          - Target MAPE: 60-80%
        
        RULE 3: Volume 50-200 units + Intermittent → "croston"
          - Intermittent = >50% zero-demand months
          - Croston separates demand occurrence from demand size
          - Best for sporadic demand patterns
          - Target MAPE: 50-70%
        
        RULE 4: Volume 50-200 units + Regular → "ensemble"
          - Regular = <50% zero-demand months
          - Ensemble combines 5 methods for better accuracy
          - Target MAPE: 40-60%
        
        RULE 5: Volume 200+ units → "ensemble" (always)
          - Sufficient data to overcome any intermittency issues
          - Most sophisticated method
          - Target MAPE: 30-50%
        
        Args:
            monthly_data: Historical monthly sales series
            tier: SKU tier (Flagship/Core/LongTail) - for logging only
            total_volume: Total historical volume
            sku_code: SKU identifier for logging
            
        Returns:
            str: Method name ('minimal', 'simple_average', 'croston', 'ensemble')
        """
        months_count = len(monthly_data)
        active_months = len(monthly_data[monthly_data > 0])
        
        logger.debug(f"Method selection {sku_code}: tier={tier}, volume={total_volume:.0f}, "
                    f"months={months_count}, active={active_months}")
        
        # V8.0 RULE 0: Long Tail with Presales → Use presales blend method
        presales = self.presales_by_sku.get(sku_code)
        if tier == 'LongTail' and presales is not None and not presales.empty:
            logger.debug(f"{sku_code}: Long Tail with presales detected - using longtail_with_presales")
            return "longtail_with_presales"
        
        # RULE 1: Very Low Volume (<20 units) → Safety Stock (minimal)
        if total_volume < 20:
            logger.debug(f"{sku_code}: Very low volume ({total_volume:.0f}) - using minimal (safety stock)")
            return "minimal"
        
        # RULE 2: Low Volume (20-50 units) → Simple Average
        if total_volume < 50:
            if months_count >= 4:
                logger.debug(f"{sku_code}: Low volume ({total_volume:.0f}) - using simple_average")
                return "simple_average"
            else:
                logger.debug(f"{sku_code}: Low volume ({total_volume:.0f}), limited history - using minimal")
                return "minimal"
        
        # RULE 3: Medium Volume (50-200 units) + Intermittent (3-6 active months) → Croston
        if 50 <= total_volume < 200:
            if 3 <= active_months <= 6:
                zero_month_pct = ((months_count - active_months) / months_count * 100) if months_count > 0 else 0
                if zero_month_pct > 50:
                    logger.debug(f"{sku_code}: Medium volume ({total_volume:.0f}), intermittent "
                               f"({active_months}/{months_count} active) - using croston")
                    return "croston"
            
            # Medium volume but not intermittent enough for Croston
            if months_count >= 6:
                logger.debug(f"{sku_code}: Medium volume ({total_volume:.0f}), regular demand - using ensemble")
                return "ensemble"
            else:
                logger.debug(f"{sku_code}: Medium volume ({total_volume:.0f}), limited history - using simple_average")
                return "simple_average"
        
        # RULE 4: High Volume (50+ units) + Regular Demand → Ensemble
        if total_volume >= 50:
            if active_months >= 6:
                logger.debug(f"{sku_code}: Good volume ({total_volume:.0f}), regular demand - using ensemble")
                return "ensemble"
            elif active_months >= 3:
                logger.debug(f"{sku_code}: Good volume ({total_volume:.0f}), sparse demand - using simple_average")
                return "simple_average"
            else:
                logger.debug(f"{sku_code}: Good volume ({total_volume:.0f}), very sparse - using minimal")
                return "minimal"
        
        # RULE 5: Very High Volume (200+ units) → Always Ensemble
        if total_volume >= 200:
            logger.debug(f"{sku_code}: High volume ({total_volume:.0f}) - forcing ensemble")
            return "ensemble"
        
        # FALLBACK: Default to simple_average for safety
        logger.debug(f"{sku_code}: Fallback to simple_average (volume={total_volume:.0f}, active={active_months})")
        return "simple_average"
    
    # ========================================================================
    # V5.0 FORECASTING METHODS (5 METHODS FROM DEMAND FORECAST ENGINE V8.5.8)
    # ========================================================================
    
    def _forecast_minimal(self, monthly_data: pd.Series, sku_code: str) -> List[float]:
        """
        METHOD 1: MINIMAL (Safety Stock) - V9.1 INTERMITTENCY FIX (Dec 26, 2025)
        
        USE CASE: Volume < 20 units (too little data to forecast)
        
        LOGIC:
        - Calculate historical average (with intermittency adjustment)
        - Return 50% as safety stock (conservative approach)
        - Apply to all 12 months (flat forecast acceptable for minimal SKUs)
        
        V9.1 FIX: For intermittent SKUs, separate non-zero average from probability
        to prevent treating occasional sales as regular monthly demand.
        
        Args:
            monthly_data: Historical monthly sales series
            sku_code: SKU identifier for logging
            
        Returns:
            List[float]: 12-month forecast (all months same value)
        """
        if len(monthly_data) == 0:
            return [0.5] * 12
        
        # V9.1 FIX: Separate non-zero average from probability of sale
        non_zero_data = monthly_data[monthly_data > 0]
        
        if len(non_zero_data) == 0:
            return [0.5] * 12
        
        # Calculate components separately
        non_zero_avg = non_zero_data.mean()
        probability_of_sale = len(non_zero_data) / len(monthly_data)
        
        # Apply probability adjustment for intermittent demand
        adjusted_avg = non_zero_avg * probability_of_sale
        safety_stock = adjusted_avg * 0.5  # 50% of adjusted average
        
        logger.debug(f"{sku_code}: Minimal - non_zero_avg={non_zero_avg:.1f}, "
                    f"prob_sale={probability_of_sale:.2f}, adjusted={adjusted_avg:.1f}, safety={safety_stock:.1f}")
        
        return [max(0.5, safety_stock)] * 12
    
    def _forecast_simple_average(self, monthly_data: pd.Series, total_volume: float, 
                                sku_code: str) -> List[float]:
        """
        METHOD 2: SIMPLE AVERAGE (70/30 Weighted) - V9.1 INTERMITTENCY FIX (Dec 26, 2025)
        
        USE CASE: Volume 20-50 units
        
        LOGIC:
        1. Calculate 70/30 weighted average (recent vs older)
        2. Add seasonal variation (±15-20%) to prevent flat forecasts
        3. Apply volume-based caps
        
        SEASONAL VARIATION FACTORS (to prevent flat forecasts):
        [0.9, 0.85, 1.1, 1.05, 1.2, 1.15, 1.0, 0.95, 1.1, 1.05, 0.9, 1.0]
        
        V9.1 FIX: For intermittent SKUs, apply probability-of-sale adjustment
        to weighted average to prevent overestimation.
        
        Args:
            monthly_data: Historical monthly sales series
            total_volume: Total historical volume
            sku_code: SKU identifier for logging
            
        Returns:
            List[float]: 12-month forecast with seasonal variation
        """
        # V9.1 FIX: Check for intermittency and apply probability adjustment
        non_zero_data = monthly_data[monthly_data > 0]
        
        if len(non_zero_data) == 0:
            return [0.5] * 12
        
        # Calculate probability of sale (for intermittency adjustment)
        probability_of_sale = len(non_zero_data) / len(monthly_data) if len(monthly_data) > 0 else 1.0
        
        # Calculate 70/30 weighted average (using NON-ZERO data for better accuracy)
        if len(non_zero_data) >= 3:
            recent_non_zero = non_zero_data.tail(3).mean()
            older_non_zero = non_zero_data.head(len(non_zero_data) - 3).mean() if len(non_zero_data) > 3 else non_zero_data.mean()
            base_non_zero = 0.7 * recent_non_zero + 0.3 * older_non_zero
        else:
            base_non_zero = non_zero_data.mean()
        
        # Apply probability adjustment for intermittent demand
        base = base_non_zero * probability_of_sale
        
        logger.debug(f"{sku_code}: Simple average - non_zero_base={base_non_zero:.1f}, "
                    f"prob_sale={probability_of_sale:.2f}, adjusted_base={base:.1f}")
        
        # FIX #1 (Dec 24, 2025): Conditional seasonality
        # Only apply seasonal variation if real seasonality detected
        # This prevents artificial +20% inflation on non-seasonal SKUs
        seasonal_patterns = self.seasonality_detector.detect_patterns(monthly_data, sku_code)
        
        if seasonal_patterns['has_seasonality'] and seasonal_patterns.get('seasonal_strength', 0) > 0.15:
            # Apply seasonal variation for truly seasonal SKUs
            variation_factors = [0.9, 0.85, 1.1, 1.05, 1.2, 1.15, 1.0, 0.95, 1.1, 1.05, 0.9, 1.0]
            logger.debug(f"{sku_code}: Applying seasonal variation (strength={seasonal_patterns.get('seasonal_strength', 0):.2f})")
        else:
            # Flat forecast for non-seasonal SKUs
            variation_factors = [1.0] * 12
            logger.debug(f"{sku_code}: No seasonality detected, using flat forecast")
        
        forecast = [base * variation_factors[i] for i in range(12)]
        
        # FIX #3 (Dec 24, 2025): Tighter volume caps
        # Apply volume cap for low volume (prevent over-forecasting)
        if total_volume <= 50:
            max_total_forecast = total_volume * 1.2  # Cap at 120% of historical (was 150%)
            current_total = sum(forecast)
            if current_total > max_total_forecast:
                scale_factor = max_total_forecast / current_total
                forecast = [f * scale_factor for f in forecast]
                logger.debug(f"{sku_code}: Applied volume cap - reduced from {current_total:.1f} to {max_total_forecast:.1f}")
        
        logger.debug(f"{sku_code}: Simple average forecast - base={base:.1f}, total={sum(forecast):.1f}")
        return [max(0.5, f) for f in forecast]
    
    def _forecast_croston(self, monthly_data: pd.Series, sku_code: str) -> List[float]:
        """
        METHOD 3: CROSTON (Intermittent Demand)
        
        USE CASE: Volume 50-200 units + Intermittent (>50% zero months)
        
        CROSTON'S METHOD:
        1. Separate demand into two components:
           a) Demand occurrence (probability of non-zero demand)
           b) Demand size (average non-zero demand)
        2. Forecast each component separately using exponential smoothing
        3. Combine: Forecast = Occurrence × Size
        
        SMOOTHING PARAMETER (alpha):
        - alpha = 0.1 (standard Croston parameter)
        
        Args:
            monthly_data: Historical monthly sales series
            sku_code: SKU identifier for logging
            
        Returns:
            List[float]: 12-month forecast using Croston's method
        """
        alpha = 0.1  # Standard Croston smoothing parameter
        
        # Extract non-zero demands
        non_zero_demands = []
        intervals = []
        last_demand_idx = -1
        
        for i, value in enumerate(monthly_data):
            if value > 0:
                non_zero_demands.append(value)
                if last_demand_idx >= 0:
                    intervals.append(i - last_demand_idx)
                last_demand_idx = i
        
        if len(non_zero_demands) == 0:
            logger.warning(f"{sku_code}: No non-zero demands for Croston - using minimal")
            return [0.5] * 12
        
        # Initialize estimates
        avg_demand_size = np.mean(non_zero_demands)
        avg_interval = np.mean(intervals) if len(intervals) > 0 else 1.0
        
        # Apply exponential smoothing to both components
        for demand in non_zero_demands:
            avg_demand_size = alpha * demand + (1 - alpha) * avg_demand_size
        
        for interval in intervals:
            avg_interval = alpha * interval + (1 - alpha) * avg_interval
        
        # Croston forecast = (average demand size) / (average interval)
        forecast_value = avg_demand_size / avg_interval if avg_interval > 0 else 0.0
        
        logger.debug(f"{sku_code}: Croston forecast - size={avg_demand_size:.1f}, "
                    f"interval={avg_interval:.2f}, forecast={forecast_value:.1f}")
        
        return [max(0.5, forecast_value)] * 12
    
    def _forecast_ensemble(self, monthly_data: pd.Series, total_volume: float, 
                          sku_code: str) -> List[float]:
        """
        METHOD 4: ENSEMBLE (Combine Multiple Methods)
        
        USE CASE: Volume 50-200 units + Regular demand, OR Volume 200+ units
        
        ENSEMBLE COMPONENTS:
        1. Moving Average (last 3 months)
        2. Weighted Average (70/30 recent vs older)
        3. Exponential Smoothing (alpha=0.3)
        4. Seasonal Naive (same month last year)
        5. Trend-Adjusted Average (linear regression)
        
        COMBINATION:
        - Simple average of all 5 methods
        - Errors cancel out when averaged
        - Typically 10-20% more accurate than single method
        
        Args:
            monthly_data: Historical monthly sales series
            total_volume: Total historical volume
            sku_code: SKU identifier for logging
            
        Returns:
            List[float]: 12-month forecast (average of 5 methods)
        """
        if len(monthly_data) < 6:
            logger.warning(f"{sku_code}: Insufficient data for ensemble - using simple average")
            return self._forecast_simple_average(monthly_data, total_volume, sku_code)
        
        # Method A: Moving Average (last 3 months)
        ma_value = monthly_data.tail(3).mean()
        
        # Method B: Weighted Average (70/30)
        recent = monthly_data.tail(int(len(monthly_data) * 0.3)).mean()
        older = monthly_data.head(int(len(monthly_data) * 0.7)).mean()
        wa_value = 0.7 * recent + 0.3 * older
        
        # Method C: Exponential Smoothing (alpha=0.3)
        alpha = 0.3
        es_value = monthly_data.iloc[0]
        for val in monthly_data:
            es_value = alpha * val + (1 - alpha) * es_value
        
        # Method D: Seasonal Naive (same month last year)
        sn_forecast = []
        for i in range(12):
            month_idx = i % len(monthly_data)
            sn_forecast.append(monthly_data.iloc[month_idx])
        
        # Method E: Trend-Adjusted Average (linear regression)
        if len(monthly_data) >= 6:
            x = np.arange(len(monthly_data)).reshape(-1, 1)
            y = monthly_data.values
            try:
                model = LinearRegression().fit(x, y)
                slope = model.coef_[0]
                intercept = model.intercept_
                
                # Project 12 months ahead
                ta_forecast = []
                for i in range(1, 13):
                    future_x = len(monthly_data) + i
                    ta_value = intercept + slope * future_x
                    ta_forecast.append(ta_value)
            except:
                ta_forecast = [monthly_data.mean()] * 12
        else:
            ta_forecast = [monthly_data.mean()] * 12
        
        # Combine all 5 methods (average)
        ensemble_forecast = []
        for i in range(12):
            # Average of: MA, WA, ES, Seasonal Naive, Trend-Adjusted
            avg = (ma_value + wa_value + es_value + sn_forecast[i] + ta_forecast[i]) / 5.0
            ensemble_forecast.append(max(0.5, avg))
        
        logger.debug(f"{sku_code}: Ensemble forecast - MA={ma_value:.1f}, WA={wa_value:.1f}, "
                    f"ES={es_value:.1f}, avg={np.mean(ensemble_forecast):.1f}")
        
        return ensemble_forecast
    
    # ========================================================================
    # V5.0 ENHANCED SEASONAL DETECTION
    # ========================================================================
    
    def _calculate_monthly_factors_enhanced(self, monthly_data: pd.Series, 
                                           total_volume: float) -> List[float]:
        """
        V5.0: Calculate seasonal factors with DYNAMIC LIMITS based on volume.
        
        This fixes the over/under-forecasting by applying appropriate variation caps.
        
        DYNAMIC LIMITS (from Demand Forecast Engine V8.5.8):
        - Volume <= 50: Limits (0.85, 1.15) = ±15% variation
        - Volume 50-200: Limits (0.75, 1.30) = ±30% variation
        - Volume 200-1000: Limits (0.65, 1.50) = ±50% variation
        - Volume 1000+: Limits (0.50, 2.00) = ±100% variation
        
        LOGIC:
        1. Group data by month position (1-12)
        2. Apply 70/30 weighting (recent vs older)
        3. Calculate seasonal factor = month_avg / overall_mean
        4. Apply dynamic limits based on total_volume
        5. Smooth factors to prevent extreme variations
        
        Args:
            monthly_data: Historical monthly sales series
            total_volume: Total historical volume
            
        Returns:
            List[float]: 12 seasonal factors (one per month)
        """
        if len(monthly_data) < 6:
            return [1.0] * 12
        
        # Group by month position (1-12)
        monthly_groups = {}
        for i, value in enumerate(monthly_data):
            month_pos = (i % 12) + 1
            if month_pos not in monthly_groups:
                monthly_groups[month_pos] = []
            monthly_groups[month_pos].append(value)
        
        overall_mean = monthly_data.mean()
        seasonal_factors = []
        
        for month in range(1, 13):
            if month in monthly_groups and len(monthly_groups[month]) > 0:
                # Apply 70/30 weighting to month values
                month_values = pd.Series(monthly_groups[month])
                if len(month_values) >= 2:
                    recent = month_values.iloc[-1]
                    older = month_values.head(len(month_values) - 1).mean()
                    month_avg = 0.7 * recent + 0.3 * older
                else:
                    month_avg = month_values.iloc[0]
                
                # Calculate seasonal factor
                factor = month_avg / overall_mean if overall_mean > 0 else 1.0
                
                # DYNAMIC LIMITS based on volume (CRITICAL FIX)
                if total_volume <= 50:
                    factor = max(0.85, min(1.15, factor))  # ±15% for low volume
                elif total_volume <= 200:
                    factor = max(0.75, min(1.30, factor))  # ±30% for medium volume
                elif total_volume <= 1000:
                    factor = max(0.65, min(1.50, factor))  # ±50% for high volume
                else:
                    factor = max(0.50, min(2.00, factor))  # ±100% for very high volume
                
                seasonal_factors.append(factor)
            else:
                seasonal_factors.append(1.0)
        
        logger.debug(f"Seasonal factors (volume={total_volume:.0f}): "
                    f"min={min(seasonal_factors):.2f}, max={max(seasonal_factors):.2f}")
        
        return seasonal_factors
    
    def _forecast_longtail_with_presales(self, monthly_data: pd.Series, sku_code: str) -> List[float]:
        """
        METHOD 6: LONG TAIL WITH PRESALES (V8.0 Enhancement)
        
        USE CASE: Long Tail SKUs with future-dated backorders
        
        LOGIC:
        1. Calculate historical baseline (6-month average)
        2. Use supplied future backorders
        3. Blend 50/50: presales commitment + historical baseline
        4. Fallback to baseline if no presales data
        
        BENEFIT:
        - Adds forward-looking signal to low-volume SKUs
        - Does NOT harm Flagship/Core (not applied to them)
        
        Args:
            monthly_data: Historical monthly sales series
            sku_code: SKU identifier for logging
            
        Returns:
            List[float]: 12-month forecast with presales blend
        """
        # Calculate baseline from recent history
        base_avg = monthly_data.tail(6).mean() if len(monthly_data) >= 6 else monthly_data.mean()
        
        if base_avg == 0 or pd.isna(base_avg):
            base_avg = 0.5  # Minimum safety stock
        
        presales_df = self.presales_by_sku.get(sku_code)
        if presales_df is None or presales_df.empty:
            logger.warning(f"{sku_code}: No presales data supplied")
            return [max(0.5, base_avg)] * 12
        
        try:
            # Build 12-month forecast with presales blend
            forecast = []
            total_presales = presales_df['committed_qty'].sum()
            
            for month in range(12):
                presales_row = presales_df[presales_df['month_offset'] == month]
                
                if not presales_row.empty:
                    presales_qty = float(presales_row['committed_qty'].iloc[0])
                    
                    # Only blend if presales is significant (> 50% of baseline)
                    if presales_qty > base_avg * 0.5:
                        # 50/50 blend of presales commitment and historical baseline
                        blended = 0.5 * presales_qty + 0.5 * base_avg
                        forecast.append(max(0.5, blended))
                        logger.debug(f"{sku_code} M{month+1}: Presales blend (presales={presales_qty:.1f}, baseline={base_avg:.1f}, blended={blended:.1f})")
                    else:
                        # Presales too small, use baseline
                        forecast.append(max(0.5, base_avg))
                else:
                    # No presales for this month, use baseline
                    forecast.append(max(0.5, base_avg))
            
            logger.info(f"{sku_code}: Presales forecast - baseline={base_avg:.1f}, total_presales={total_presales:.1f}, avg_forecast={sum(forecast)/12:.1f}")
            return forecast
            
        except Exception as e:
            logger.error(f"{sku_code}: Error in presales forecast: {e}", exc_info=True)
            raise
    
    def _calculate_month0_forecast(self, historical_data: pd.DataFrame, base_demand: float, sku: str) -> float:
        """
        Calculate Month 0 (current month) forecast using MTD actuals + projection.
        
        This is more accurate than pure forecasting because it uses real data from the current month
        and only projects the remaining days.
        
        Args:
            historical_data: Historical sales data
            base_demand: Base monthly demand from forecast components
            sku: SKU identifier for logging
        
        Returns:
            Projected full-month forecast for current month
        """
        try:
            current_date = datetime.now()
            current_year = current_date.year
            current_month = current_date.month
            
            # Get MTD actual (month-to-date sales for current month)
            mtd_actual = 0.0
            if not historical_data.empty and 'OrderDate' in historical_data.columns:
                # CRITICAL FIX (Dec 25): Use correct column names from _load_historical_data()
                # Columns are: OrderDate, SALESSTATUS, Quantity, Revenue, ITEMGROUPID
                historical_data['OrderDate'] = pd.to_datetime(historical_data['OrderDate'])
                current_month_data = historical_data[
                    (historical_data['OrderDate'].dt.year == current_year) &
                    (historical_data['OrderDate'].dt.month == current_month)
                ]
                if not current_month_data.empty and 'Quantity' in current_month_data.columns:
                    mtd_actual = current_month_data['Quantity'].sum()
            
            # Calculate projection for remaining days
            days_elapsed = current_date.day
            days_in_month = (current_date.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
            days_in_month = days_in_month.day
            days_remaining = days_in_month - days_elapsed
            
            # If no MTD data or we're at start of month, use base demand
            if days_elapsed <= 1 or mtd_actual == 0:
                # Fallback: Use base demand from forecast components
                logger.debug(f"{sku} M0: No MTD data, using base demand: {base_demand:.2f}")
                return base_demand
            
            # Project remaining days based on MTD daily average
            daily_average = mtd_actual / days_elapsed
            projected_remaining = daily_average * days_remaining
            
            # ADAPTIVE DAMPENING: Adjust based on risk factors
            # Base dampening: 0.80 (conservative)
            dampening = 0.80
            
            # Factor 1: If MTD is significantly below base, be more conservative
            if base_demand > 0 and mtd_actual / days_elapsed < base_demand / 30.0:
                dampening = 0.70  # More conservative if running behind
                logger.debug(f"{sku} M0: Running behind base demand, dampening reduced to 70%")
            
            # Factor 2: If late in month (>20 days), be more confident
            if days_elapsed >= 20:
                dampening = 0.90  # More data = more confidence
                logger.debug(f"{sku} M0: Late month ({days_elapsed} days), dampening increased to 90%")
            
            # Factor 3: If very early in month (<5 days), be very conservative
            elif days_elapsed < 5:
                dampening = 0.60  # Very little data = very conservative
                logger.debug(f"{sku} M0: Early month ({days_elapsed} days), dampening reduced to 60%")
            
            # Factor 4: Cap projection to avoid extreme over-forecasting
            # If projected remaining > 2x MTD actual, that's suspicious
            if projected_remaining > mtd_actual * 2:
                dampening = min(dampening, 0.50)  # Very conservative for suspicious patterns
                logger.debug(f"{sku} M0: Projection > 2x MTD, dampening capped at 50%")
            
            month_0_forecast = mtd_actual + (projected_remaining * dampening)
            
            # SAFETY CAP: Prevent extreme over-forecasting
            # If forecast > 2x base demand, cap it
            if base_demand > 0 and month_0_forecast > base_demand * 2.0:
                capped_forecast = base_demand * 1.5  # Cap at 1.5x base instead of 2x
                logger.warning(
                    f"{sku} M0: Forecast {month_0_forecast:.1f} exceeds 2x base demand {base_demand:.1f}, "
                    f"capping to {capped_forecast:.1f}"
                )
                month_0_forecast = capped_forecast
            
            logger.debug(
                f"{sku} M0: MTD={mtd_actual:.1f}, Days={days_elapsed}/{days_in_month}, "
                f"Daily Avg={daily_average:.2f}, Projected Remaining={projected_remaining:.1f}, "
                f"Dampening={dampening:.0%}, Month 0 Forecast={month_0_forecast:.2f}"
            )
            
            return max(0, month_0_forecast)  # Ensure non-negative
            
        except Exception as e:
            logger.warning(f"{sku} M0: Error calculating Month 0 forecast: {e}. Using base demand: {base_demand:.2f}")
            return base_demand
    
    # ========================================================================
    # MAIN FORECAST GENERATION (ENHANCED WITH V5.0 MULTI-METHOD)
    # ========================================================================
    
    def generate_forecast(
        self,
        sku: str,
        execution_id: str,
        historical_data: pd.DataFrame,
        product_attributes: Optional[Dict] = None
    ) -> List[Dict]:
        """
        Generate 12-month dual forecast for a single SKU.
        
        Args:
            sku: SKU identifier
            execution_id: Execution tracking ID
            historical_data: In-memory historical data
            product_attributes: Optional in-memory product attributes
        
        Returns:
            Current month and 12 future monthly forecast dictionaries
        """
        if historical_data is None:
            raise ValueError("Historical data must be supplied")
        try:
            logger.info(f"Generating dual forecast for SKU: {sku}")
            
            if historical_data.empty:
                logger.warning(f"No historical data for SKU: {sku}")
                return self._empty_forecast_monthly(sku, execution_id)
            
            # Parse SKU info
            sku_info = self.sku_parser.parse_sku(sku)
            
            supplied_attributes = product_attributes or {}
            product_attributes = {
                key: self._clean_attribute_value(supplied_attributes.get(key))
                for key in self._empty_product_attributes()
            }
            
            # STEP 1: Generate DEMAND forecast (SALESSTATUS 1,2,3)
            demand_data = historical_data[historical_data['SALESSTATUS'].isin([1, 2, 3])].copy()
            demand_forecast_12m, demand_method, demand_quality, demand_components, demand_crisis = self._generate_single_forecast(
                demand_data, 
                sku,
                forecast_type='DEMAND'
            )
            
            # STEP 2: Generate FULFILLMENT forecast (SALESSTATUS 2,3)
            fulfillment_data = historical_data[historical_data['SALESSTATUS'].isin([2, 3])].copy()
            fulfillment_forecast_12m, fulfillment_method, fulfillment_quality, fulfillment_components, fulfillment_crisis = self._generate_single_forecast(
                fulfillment_data,
                sku,
                forecast_type='FULFILLMENT'
            )
            
            # STEP 2.5: V9.0 INDEX FIX - Calculate Month 0 (current month) separately using MTD actuals
            month_0_demand = self._calculate_month0_forecast(
                demand_data,
                demand_components['base'],
                sku
            )
            month_0_fulfillment = self._calculate_month0_forecast(
                fulfillment_data,
                fulfillment_components['base'],
                sku
            )
            
            # CRITICAL FIX: Ensure 12m forecasts have exactly 12 values before combining
            # _generate_single_forecast returns 12 months (M1-M12), we prepend M0
            if len(demand_forecast_12m) != 12:
                logger.warning(f"{sku}: Demand forecast returned {len(demand_forecast_12m)} values instead of 12, fixing")
                if len(demand_forecast_12m) < 12:
                    # Pad short forecast with last value
                    last_val = demand_forecast_12m[-1] if demand_forecast_12m else demand_components['base']
                    demand_forecast_12m = list(demand_forecast_12m) + [last_val] * (12 - len(demand_forecast_12m))
                elif len(demand_forecast_12m) > 12:
                    # Truncate to 12 (take months 1-12, ignore month 0 if present)
                    demand_forecast_12m = demand_forecast_12m[-12:]  # Take last 12 values
            
            if len(fulfillment_forecast_12m) != 12:
                logger.warning(f"{sku}: Fulfillment forecast returned {len(fulfillment_forecast_12m)} values instead of 12, fixing")
                if len(fulfillment_forecast_12m) < 12:
                    # Pad short forecast with last value
                    last_val = fulfillment_forecast_12m[-1] if fulfillment_forecast_12m else fulfillment_components['base']
                    fulfillment_forecast_12m = list(fulfillment_forecast_12m) + [last_val] * (12 - len(fulfillment_forecast_12m))
                elif len(fulfillment_forecast_12m) > 12:
                    # Truncate to 12 (take months 1-12, ignore month 0 if present)
                    fulfillment_forecast_12m = fulfillment_forecast_12m[-12:]  # Take last 12 values
            
            # Combine: Month 0 + Months 1-12 = 13 total months
            # This creates the full 13-month forecast (M0-M12)
            demand_forecast = [month_0_demand] + demand_forecast_12m
            fulfillment_forecast = [month_0_fulfillment] + fulfillment_forecast_12m
            
            logger.debug(f"{sku}: Generated 13-month forecast (M0={month_0_demand:.1f}, M1-M12 from {demand_method})")
            
            # PHASE 1: Apply lifecycle-aware dampening
            lifecycle = product_attributes.get('ProductLifecycle')
            normalized_lifecycle = self._normalize_lifecycle_value(lifecycle)  # Map modern → legacy values
            demand_forecast, demand_method = self._apply_lifecycle_dampening(
                demand_forecast,
                normalized_lifecycle,
                demand_method
            )
            fulfillment_forecast, fulfillment_method = self._apply_lifecycle_dampening(
                fulfillment_forecast,
                normalized_lifecycle,
                fulfillment_method
            )
            
            # VALIDATION: Ensure 13 elements after lifecycle dampening
            if len(demand_forecast) != 13:
                logger.error(f"{sku}: Demand forecast is {len(demand_forecast)} elements after lifecycle dampening, expected 13!")
                raise ValueError(f"Forecast length mismatch after lifecycle dampening: {len(demand_forecast)} != 13")
            if len(fulfillment_forecast) != 13:
                logger.error(f"{sku}: Fulfillment forecast is {len(fulfillment_forecast)} elements after lifecycle dampening, expected 13!")
                raise ValueError(f"Forecast length mismatch after lifecycle dampening: {len(fulfillment_forecast)} != 13")
            
            # PHASE 2: Apply category pattern borrowing for new SKUs
            category_l1 = product_attributes.get('Category_L1')
            category_l2 = product_attributes.get('Category_L2')
            
            demand_forecast, demand_method = self._apply_category_pattern_borrowing(
                demand_forecast,
                demand_quality,
                category_l1,
                category_l2,
                demand_components['base'],
                demand_method
            )
            fulfillment_forecast, fulfillment_method = self._apply_category_pattern_borrowing(
                fulfillment_forecast,
                fulfillment_quality,
                category_l1,
                category_l2,
                fulfillment_components['base'],
                fulfillment_method
            )
            
            # VALIDATION: Ensure 13 elements after category pattern borrowing
            if len(demand_forecast) != 13:
                logger.error(f"{sku}: Demand forecast is {len(demand_forecast)} elements after pattern borrowing, expected 13!")
                raise ValueError(f"Forecast length mismatch after pattern borrowing: {len(demand_forecast)} != 13")
            if len(fulfillment_forecast) != 13:
                logger.error(f"{sku}: Fulfillment forecast is {len(fulfillment_forecast)} elements after pattern borrowing, expected 13!")
                raise ValueError(f"Forecast length mismatch after pattern borrowing: {len(fulfillment_forecast)} != 13")
            
            # V8.0 LONG TAIL ENHANCEMENT: Apply safety floor for Long Tail SKUs
            # Extract tier from method label (format: "DEMAND | LongTail | method_name")
            demand_tier = demand_method.split('|')[1].strip() if '|' in demand_method else 'Unknown'
            if demand_tier == 'LongTail':
                demand_forecast = [max(f, 1.0) for f in demand_forecast]
                fulfillment_forecast = [max(f, 1.0) for f in fulfillment_forecast]
                logger.debug(f"{sku}: Long Tail safety floor applied (min forecast = 1.0)")
            
            # STEP 3: Calculate current backlog
            current_backlog = self._calculate_current_backlog(historical_data)
            
            # STEP 3A: Calculate historical summary (12M context)
            historical_summary = self._calculate_historical_summary(historical_data)
            
            # STEP 4: Calculate metrics (volatility, confidence, etc.)
            volatility_pct = self._calculate_volatility(demand_data)
            confidence_level = self._calculate_confidence(demand_data, demand_quality)
            
            # STEP 5: V7.0 MANUS FIX - Get strategic floor protection
            floor_info = self.get_applied_floor(sku) if self.strategic_floor_config else {
                'floor_pct': None, 
                'reason': 'NO_FLOOR_CONFIG', 
                'is_strategic': False
            }
            floor_pct = floor_info.get('floor_pct')  # Can be None (no floor)
            
            if floor_pct:
                logger.debug(f"{sku}: Applying {floor_pct:.0%} floor ({floor_info['reason']})")
            else:
                logger.debug(f"{sku}: NO floor protection ({floor_info['reason']})")
            
            # STEP 6: ENHANCEMENT (Dec 24, 2025) - Generate 13 monthly forecast rows
            # Month 0: Current month (for immediate validation)
            # Months 1-12: Next 12 months (standard rolling forecast)
            monthly_forecasts = []
            forecast_base_date = datetime.now()
            cumulative_backlog = current_backlog
            cumulative_demand = 0.0  # NEW: Track cumulative demand
            cumulative_fulfillment = 0.0  # NEW: Track cumulative fulfillment
            
            # Parse SKU for model code and variant
            sku_parts = sku.split('-')
            model_code = '-'.join(sku_parts[:-1]) if len(sku_parts) > 1 else sku[:13]
            variant_code = sku_parts[-1] if len(sku_parts) > 1 else None
            
            for month_offset in range(13):  # Changed from range(12) to range(13)
                forecast_date = forecast_base_date + relativedelta(months=month_offset)  # Changed from month_offset + 1
                forecast_month = month_offset  # 0 = current month, 1-12 = future months
                month_idx = forecast_date.month - 1  # 0-indexed for arrays
                
                # Get monthly forecasts (RAW from method)
                raw_demand = demand_forecast[month_offset]
                raw_fulfillment = fulfillment_forecast[month_offset]
                
                # V9.5 CRITICAL FIX (Dec 31, 2025): Resolve Floor vs Crisis Conflict
                # Issue: Strategic floors (V7.0) were overriding crisis adjustments (V9.0)
                # Example: MODERATE_CRISIS adjusts forecast to 40%, but 80% floor raises it back
                # Result: Inflated forecasts → HIGH alerts → Low quality score (Core: 59.2)
                # Solution: Disable floors for SKUs in crisis states (let crisis adjustments work)
                
                # V7.0 MANUS FIX: Only apply floor if floor_pct is not None AND not in crisis
                if floor_pct and demand_crisis['crisis_level'] == 'NONE':
                    # Floor = percentage of historical average (e.g., 80% of base demand)
                    demand_floor = demand_components['base'] * floor_pct
                    fulfillment_floor = fulfillment_components['base'] * floor_pct
                    
                    # Apply floor: max(forecast, floor) ensures protection
                    monthly_demand = max(raw_demand, demand_floor)
                    monthly_fulfillment = max(raw_fulfillment, fulfillment_floor)
                    
                    # Log when floor is applied (CRITICAL for audit trail)
                    if monthly_demand > raw_demand:
                        logger.debug(f"{sku} M{forecast_month}: Demand floor applied ({raw_demand:.1f} -> {monthly_demand:.1f}, floor={floor_pct:.0%})")
                    if monthly_fulfillment > raw_fulfillment:
                        logger.debug(f"{sku} M{forecast_month}: Fulfillment floor applied ({raw_fulfillment:.1f} -> {monthly_fulfillment:.1f}, floor={floor_pct:.0%})")
                else:
                    # NO FLOOR - use raw forecast (correct per Manus's rules OR crisis override!)
                    monthly_demand = raw_demand
                    monthly_fulfillment = raw_fulfillment
                    
                    # V9.5: Log when floor is disabled due to crisis (important for audit trail)
                    if floor_pct and demand_crisis['crisis_level'] != 'NONE':
                        logger.info(f"{sku} M{forecast_month}: Floor protection DISABLED due to {demand_crisis['crisis_level']} crisis (forecast={raw_demand:.1f}, would-be-floor={demand_components['base'] * floor_pct:.1f})")
                
                # V7.1 FIX #2: Apply 3x maximum growth cap (prevent unreasonable forecasts)
                historical_monthly_avg = demand_components['base']  # 12-month average
                if historical_monthly_avg > 0:
                    max_allowed_demand = historical_monthly_avg * 3.0  # Max 3x growth
                    if monthly_demand > max_allowed_demand:
                        logger.info(f"{sku} M{forecast_month}: Growth cap applied (demand {monthly_demand:.1f} -> {max_allowed_demand:.1f}, max 3x historical)")
                        monthly_demand = max_allowed_demand
                
                # V7.1 FIX #1: CRITICAL - Fulfillment cannot exceed demand (mathematically impossible!)
                if monthly_fulfillment > monthly_demand:
                    logger.warning(f"{sku} M{forecast_month}: Fulfillment > Demand constraint applied ({monthly_fulfillment:.1f} -> {monthly_demand:.1f})")
                    monthly_fulfillment = monthly_demand
                
                # Update cumulative tracking
                cumulative_demand += monthly_demand
                cumulative_fulfillment += monthly_fulfillment
                
                # Calculate backlog dynamics (queue theory)
                backlog_growth = monthly_demand - monthly_fulfillment
                starting_backlog = cumulative_backlog
                cumulative_backlog = max(0, cumulative_backlog + backlog_growth)
                
                # Calculate utilization ratio (rho = demand / fulfillment)
                utilization_ratio = (monthly_fulfillment / monthly_demand * 100) if monthly_demand > 0 else 0
                capacity_utilization_pct = utilization_ratio  # Alias
                
                # System stability check
                is_unstable = utilization_ratio < 100  # Demand > Fulfillment = growing backlog
                
                # Alert level
                alert_level = self._determine_alert_level(utilization_ratio, cumulative_backlog)
                
                # Build monthly result with 66-column schema
                monthly_result = {
                    # ===== IDENTIFIERS (5 columns) =====
                    'SKU': sku,
                    'ModelCode': model_code,
                    'VariantCode': variant_code,
                    'ExecutionID': execution_id,
                    
                    # ===== DATE & TIME DIMENSIONS (8 columns) - SIMPLIFIED =====
                    'ForecastDate': forecast_base_date,  # When forecast was generated
                    'ForecastMonth': forecast_month,  # Month number (0=current, 1-12=future)
                    'ForecastPeriod': forecast_date.replace(day=1),  # First day of forecast month
                    'ForecastPeriodStart': forecast_date.replace(day=1),  # First day of month
                    'ForecastPeriodEnd': (forecast_date.replace(day=1) + relativedelta(months=1, days=-1)),  # Last day of month
                    'ForecastYear': forecast_date.year,
                    'ForecastMonthNumber': forecast_date.month,
                    'PeriodLabel': f"{forecast_date.year}-{forecast_date.month:02d}",
                    
                    # ===== DEMAND FORECAST (6 columns) =====
                    'DemandForecast_Monthly': round(monthly_demand),  # Whole units for physical products
                    'DemandForecast_Cumulative': round(cumulative_demand),  # Whole units
                    'DemandBase': round(demand_components['base'], 2),  # Keep decimals for formula transparency
                    'DemandTrend_Pct': round(demand_components['trend_pct'], 4),
                    'DemandSeasonality_Factor': round(demand_components['seasonal_factors'][month_idx], 4),
                    'DemandDampening_Factor': round(demand_components['dampening_factor'] ** forecast_month, 4),
                    
                    # ===== FULFILLMENT FORECAST (6 columns) =====
                    'FulfillmentForecast_Monthly': round(monthly_fulfillment),  # Whole units for physical products
                    'FulfillmentForecast_Cumulative': round(cumulative_fulfillment),  # Whole units
                    'FulfillmentBase': round(fulfillment_components['base'], 2),  # Keep decimals for formula transparency
                    'FulfillmentTrend_Pct': round(fulfillment_components['trend_pct'], 4),
                    'FulfillmentSeasonality_Factor': round(fulfillment_components['seasonal_factors'][month_idx], 4),
                    'FulfillmentDampening_Factor': round(fulfillment_components['dampening_factor'] ** forecast_month, 4),
                    
                    # ===== BACKLOG & GAP ANALYSIS (4 columns) =====
                    'BacklogProjection_Monthly': round(cumulative_backlog),  # Whole units
                    'BacklogProjection_Cumulative': round(cumulative_backlog),  # Whole units
                    'CapacityGap': round(backlog_growth),  # Whole units
                    'CapacityUtilization_Pct': round(capacity_utilization_pct, 2),
                    
                    # ===== PERFORMANCE METRICS (3 columns) =====
                    'FulfillmentRate_Pct': round(utilization_ratio, 2),
                    'Volatility_Pct': round(volatility_pct, 2),
                    'UtilizationRatio_Pct': round(utilization_ratio, 2),
                    
                    # ===== QUALITY & CONFIDENCE METRICS (5 columns) =====
                    'ForecastMethod': demand_method,  # Combined method
                    'DataQuality': demand_quality,
                    'ConfidenceLevel': round(confidence_level, 2),
                    'AlertLevel': alert_level,
                    'IsUnstable': 1 if is_unstable else 0,
                    
                    # ===== HISTORICAL CONTEXT (4 columns) =====
                    'Historical_Demand_12M': round(historical_summary['demand_12m']),  # Whole units
                    'Historical_Fulfillment_12M': round(historical_summary['fulfillment_12m']),  # Whole units
                    'Historical_Backlog_12M': round(historical_summary['backlog_12m']),  # Whole units
                    'Historical_FulfillmentRate_Pct': round(historical_summary['fulfillment_rate_pct'], 2),
                    
                    # ===== PRODUCT ATTRIBUTES (7 columns) =====
                    'Brand': product_attributes['Brand'],
                    'ProductName': product_attributes['ProductName'],
                    'Division': product_attributes['Division'],
                    'ProductLifecycle': product_attributes['ProductLifecycle'],
                    'Category_L1': product_attributes['Category_L1'],
                    'Category_L2': product_attributes['Category_L2'],
                    'Category_L3': product_attributes['Category_L3'],
                    
                    # ===== VERSIONING & TRACKING (4 columns) =====
                    'IsLatest': 1,
                    'ForecastVersion': 1,  # TODO: Increment based on previous runs
                    'PreviousForecast': None,  # TODO: Query from previous execution
                    'ForecastChange_Pct': None,  # TODO: Calculate vs previous
                    
                    # ===== AUDIT & METADATA (4 columns) =====
                    'CreatedDate': forecast_base_date,
                    'CreatedBy': 'DualForecastEngine',
                    'ModifiedDate': None,
                    'ModifiedBy': None,
                    
                    # ===== EXTENSIBILITY (3 columns) =====
                    'ExtendedData': None,  # JSON field for future use
                    'Notes': None,
                    'Tags': 'strategic' if sku_info['is_strategic'] else None,
                    
                    # ===== V6.0: STRATEGIC FLOOR PROTECTION METADATA (9 columns) =====
                    'AppliedFloorPct': round(floor_pct * 100, 2) if floor_pct else None,  # 80.00 (not 0.80)
                    'FloorReason': floor_info.get('reason', 'NO_FLOOR_CONFIG'),
                    'IsStrategicSKU': 1 if floor_info.get('is_strategic', False) else 0,
                    'StrategicReason': floor_info.get('strategic_reason', None),
                    'RegionalRiskLevel': floor_info.get('regional_risk_level', None),
                    'Historical_BackorderPct': round(floor_info.get('sku_backorder_pct', 0.0), 2),
                    'Historical_MonthlyVolume': round(demand_components['base'], 2),  # Average from base calculation
                    'FloorAnalysisDate': self.floor_analysis_date,
                    'FloorLookbackMonths': self.strategic_floor_config.get('lookback_months', 12) if self.strategic_floor_config else None,
                }
                
                monthly_forecasts.append(monthly_result)
            
            logger.info(f"Dual forecast complete for {sku}: Demand Avg={np.mean(demand_forecast):.2f}, "
                       f"Fulfillment Avg={np.mean(fulfillment_forecast):.2f}, Method={demand_method}")
            
            return monthly_forecasts
            
        except Exception as e:
            logger.error(f"Error generating dual forecast for {sku}: {e}", exc_info=True)
            raise
    
    def _generate_single_forecast(
        self,
        data: pd.DataFrame,
        sku: str,
        forecast_type: str = 'DEMAND'
    ) -> Tuple[List[float], str, str, Dict, Dict]:
        """
        V5.0 ENHANCED: Generate forecast using MULTI-METHOD approach.
        V9.5 (Dec 31, 2025): Now returns crisis_result for floor conflict resolution.
        
        Selects a forecast method based on the input data.
        Instead of using single "Adaptive" method for all SKUs, we now:
        1. Classify SKU tier (Flagship/Core/LongTail)
        2. Select best method based on volume and intermittency
        3. Generate base forecast using selected method
        4. Apply enhanced seasonal factors with volume-based limits
        5. Apply trend dampening (existing Manus logic)
        
        WORKFLOW:
        1. Aggregate to monthly
        2. Calculate total volume and active months
        3. Assess data quality
        4. Classify tier (Flagship/Core/LongTail)
        5. Determine method (minimal/simple_average/croston/ensemble)
        6. Generate base forecast using selected method
        7. Apply enhanced seasonal factors
        8. Apply trend dampening (0.95 for Demand, 0.90 for Fulfillment)
        9. V9.0: Detect crisis and apply adjustments
        10. Return forecast + method + quality + components + crisis_result
        
        Args:
            data: Historical data (filtered by SALESSTATUS)
            sku: SKU identifier
            forecast_type: 'DEMAND' or 'FULFILLMENT'
        
        Returns:
            Tuple of (forecast_list, method_used, data_quality, formula_components, crisis_result)
                forecast_list: 12 monthly forecast values
                method_used: Methodology description
                data_quality: Quality level (EXCELLENT/GOOD/FAIR/POOR/INSUFFICIENT)
                formula_components: Dict with base, trend_pct, dampening_factor, seasonal_factors
        """
        try:
            if data.empty:
                empty_components = {
                    'base': 0.0,
                    'trend_pct': 0.0,
                    'dampening_factor': 0.95 if forecast_type == 'DEMAND' else 0.90,
                    'seasonal_factors': [1.0] * 12,
                    'has_seasonality': False
                }
                empty_crisis = {'crisis_level': 'NONE', 'adjustment_factor': 1.0, 'dampening_override': None, 'explanation': 'Insufficient data'}
                return [0.0] * 12, 'NO_DATA', 'INSUFFICIENT', empty_components, empty_crisis
            # ===================================================================
            # STEP 1: Aggregate to monthly
            # ===================================================================
            data['Month'] = pd.to_datetime(data['OrderDate']).dt.to_period('M')
            monthly_data = data.groupby('Month')['Quantity'].sum().reset_index()
            monthly_data['Month'] = monthly_data['Month'].dt.to_timestamp()
            monthly_data = monthly_data.set_index('Month').sort_index()
            monthly_series = monthly_data['Quantity']
            
            # ===================================================================
            # V9.2 FIX (Dec 27, 2025): Use only last 12 months for base calculation
            # BUG: lookback_months=24 was including old spikes (e.g., 30 units 18 months ago)
            #      causing base_forecast to be 11.33 instead of 0.17 for low-volume SKUs
            # FIX: Filter monthly_series to most recent 12 months before calculating mean
            # CRITICAL: If no sales in last 12 months, fall back to full series
            # ===================================================================
            from datetime import datetime
            from dateutil.relativedelta import relativedelta
            cutoff_date = datetime.now() - relativedelta(months=12)
            monthly_series_12m = monthly_series[monthly_series.index >= cutoff_date]
            
            # SAFETY CHECK: If no data in last 12 months, use full 24-month series
            if monthly_series_12m.empty or monthly_series_12m.sum() == 0:
                logger.warning(f"{sku}: No sales in last 12 months, using full 24-month history")
                monthly_series_12m = monthly_series
            
            # Use 12-month series for base calculation (historical_demand and base forecast)
            # Keep full series for seasonality and quality assessment
            
            # ===================================================================
            # STEP 2: Calculate metrics
            # ===================================================================
            total_volume = monthly_series_12m.sum()  # V9.2: Use 12-month total (or 24 if empty)
            months_with_sales = len(monthly_series_12m[monthly_series_12m > 0])  # V9.2: Count active months
            data_quality = self._assess_data_quality_level(monthly_series)  # Keep full series for quality
            
            # ===================================================================
            # STEP 3: V5.0 - Classify tier
            # ===================================================================
            tier = self.classify_tier(total_volume, months_with_sales)
            
            # ===================================================================
            # STEP 4: V5.0 - Determine forecasting method
            # ===================================================================
            method_name = self.determine_forecasting_method(
                monthly_series, tier, total_volume, sku
            )
            
            # ===================================================================
            # STEP 5: V5.0 - Generate base forecast using selected method
            # V9.2: Pass 12-month series to all forecasting methods
            # ===================================================================
            if method_name == "minimal":
                base_forecast_list = self._forecast_minimal(monthly_series_12m, sku)
            elif method_name == "simple_average":
                base_forecast_list = self._forecast_simple_average(monthly_series_12m, total_volume, sku)
            elif method_name == "croston":
                base_forecast_list = self._forecast_croston(monthly_series_12m, sku)
            elif method_name == "ensemble":
                base_forecast_list = self._forecast_ensemble(monthly_series_12m, total_volume, sku)
            elif method_name == "longtail_with_presales":  # V8.0 NEW METHOD
                base_forecast_list = self._forecast_longtail_with_presales(monthly_series_12m, sku)
            else:
                # Fallback to simple average
                base_forecast_list = self._forecast_simple_average(monthly_series_12m, total_volume, sku)
            
            # SAFETY CHECK: Ensure base_forecast_list has exactly 12 values
            if len(base_forecast_list) != 12:
                logger.warning(f"{sku}: Base forecast has {len(base_forecast_list)} values, padding to 12")
                if len(base_forecast_list) < 12:
                    # Pad with last value or 0
                    last_val = base_forecast_list[-1] if base_forecast_list else 0.0
                    base_forecast_list = list(base_forecast_list) + [last_val] * (12 - len(base_forecast_list))
                else:
                    # Truncate to 12
                    base_forecast_list = base_forecast_list[:12]
            
            # ===================================================================
            # STEP 5.5: V9.0 - CRISIS DETECTION (Dec 24, 2025)
            # V9.2: Use 12-month series for crisis detection
            # ===================================================================
            crisis_result = self.crisis_detector.detect_crisis(monthly_series_12m, sku)
            
            # Log crisis detection
            if crisis_result['crisis_level'] != 'NONE':
                logger.warning(
                    f"{sku}: {crisis_result['crisis_level']} detected - "
                    f"{crisis_result['explanation']}"
                )
            
            # Store crisis info for later application (applied AFTER seasonality)
            crisis_adjustment_factor = crisis_result['adjustment_factor']
            crisis_dampening_override = crisis_result['dampening_override']
            
            # ===================================================================
            # STEP 6: V5.0 - Apply enhanced seasonal factors with dynamic limits
            # V9.2: Use 12-month series for seasonality calculation
            # ===================================================================
            seasonal_factors = self._calculate_monthly_factors_enhanced(
                monthly_series_12m, total_volume
            )
            
            # Generate 12-month forecast (Months 1-12)
            # NOTE: Month 0 is calculated separately in generate_forecast() using MTD actuals
            # Apply seasonality to base forecast FIRST (preserves seasonal patterns)
            forecast_with_seasonality = []
            current_date = datetime.now()
            
            # Months 1-12: Generate 12 future months (Month 0 added by caller)
            for i in range(12):
                forecast_date = current_date + relativedelta(months=i+1)  # Start from next month
                month_idx = forecast_date.month - 1  # 0-indexed for array
                
                # Use base forecast value (12 months available)
                seasonal_value = base_forecast_list[i] * seasonal_factors[month_idx]
                forecast_with_seasonality.append(seasonal_value)
            
            # ===================================================================
            # STEP 6.5: V9.0 - APPLY CRISIS ADJUSTMENT (After Seasonality)
            # CRITICAL FIX (Dec 25): Apply crisis adjustment AFTER seasonality
            # This preserves seasonal patterns during crisis (e.g., Q4 peak still visible)
            # ===================================================================
            if crisis_adjustment_factor != 1.0:
                forecast_with_seasonality = [
                    val * crisis_adjustment_factor 
                    for val in forecast_with_seasonality
                ]
                logger.debug(f"{sku}: Applied crisis adjustment {crisis_adjustment_factor:.2f}x after seasonality")
            
            # ===================================================================
            # STEP 7: Apply existing trend dampening (KEEP MANUS LOGIC)
            # FIX #2 (Dec 24, 2025): Moderate dampening
            # V9.0 ENHANCEMENT: Use crisis dampening override if in crisis
            # ===================================================================
            # Changed from 0.95/0.90 to 0.88/0.85 (middle ground)
            # Crisis detection can override: 0.80 (severe crisis) to 0.92 (boom)
            # ENHANCEMENT: Month 0 (current) gets no dampening (factor^0 = 1.0)
            
            # Use crisis dampening override if crisis detected, otherwise use normal dampening
            if crisis_result['crisis_level'] != 'NONE':
                dampening_factor = crisis_dampening_override
                logger.debug(f"{sku}: Using crisis dampening override: {dampening_factor:.2f}")
            else:
                dampening_factor = 0.88 if forecast_type == 'DEMAND' else 0.85
            
            final_forecast = []
            for month_offset, value in enumerate(forecast_with_seasonality, start=0):  # Changed from start=1
                dampened_value = value * (dampening_factor ** month_offset)
                final_forecast.append(max(0, dampened_value))
            
            # ===================================================================
            # STEP 8: Build method label with tier, method, and crisis flag
            # V9.0: Include crisis level in method label for transparency
            # V9.4 FIX (Dec 28): ALWAYS include crisis level (even if NONE) to maintain 4-part format
            # This ensures PARSENAME parsing works correctly for tier extraction
            # ===================================================================
            crisis_flag = f" | {crisis_result['crisis_level']}"  # V9.4: Always include (no conditional)
            method_label = f'{forecast_type} | {tier} | {method_name}{crisis_flag}'
            
            # ===================================================================
            # STEP 9: Return formula components for transparency
            # V9.2: Use 12-month mean for base calculation (NOT 24-month!)
            # V9.3 FIX (Dec 27): Use TRUE monthly average (sum/12) for category pattern borrowing
            # CRITICAL: monthly_series_12m.mean() = average of months WITH sales
            #           but category patterns need TRUE monthly rate (sum/12)
            # Example: 2 units in 1 month → mean()=2.00 (WRONG), sum()/12=0.17 (CORRECT)
            # ===================================================================
            formula_components = {
                'base': monthly_series_12m.sum() / 12,  # V9.3: TRUE monthly average for category patterns
                'trend_pct': 0.0,  # Not used in V5.0 multi-method approach
                'dampening_factor': dampening_factor,
                'seasonal_factors': seasonal_factors,  # All 12 months
                'has_seasonality': True
            }
            
            logger.debug(f"{sku} {forecast_type}: Tier={tier}, Method={method_name}, "
                        f"Base={monthly_series_12m.sum() / 12:.2f}, Avg Forecast={np.mean(final_forecast):.1f}")
            
            # V9.5 ENHANCEMENT (Dec 31, 2025): Return crisis_result for floor conflict resolution
            return final_forecast, method_label, data_quality, formula_components, crisis_result
            
        except Exception as e:
            logger.error(f"Error in single forecast generation for {sku}: {e}", exc_info=True)
            raise
    
    def _calculate_trend_percentage(self, monthly_series: pd.Series, forecast_type: str) -> float:
        """
        Calculate 3-month linear trend with MANUS constraints.
        
        Trend Constraints (Manus Methodology):
        - DEMAND: -15% to +30% per month
        - FULFILLMENT: -20% to +50% per month
        
        Args:
            monthly_series: Historical monthly data
            forecast_type: 'DEMAND' or 'FULFILLMENT'
        
        Returns:
            Trend percentage (e.g., 0.15 for +15%)
        """
        try:
            if len(monthly_series) < 3:
                return 0.0
            
            # Get last 3 months
            last_3_months = monthly_series.tail(3)
            
            if len(last_3_months) < 3:
                return 0.0
            
            # Calculate linear trend: (last_month - three_months_ago) / (3 * three_months_ago)
            first_value = last_3_months.iloc[0]
            last_value = last_3_months.iloc[-1]
            
            if first_value == 0:
                return 0.0
            
            # Raw trend calculation
            trend = (last_value - first_value) / (3.0 * first_value)
            
            # Apply MANUS constraints based on forecast type
            if forecast_type == 'DEMAND':
                # Demand constraints: -15% to +30%
                trend = max(-0.15, min(0.30, trend))
            else:  # FULFILLMENT
                # Fulfillment constraints: -20% to +50%
                trend = max(-0.20, min(0.50, trend))
            
            return float(trend)
            
        except Exception as e:
            logger.warning(f"Error calculating trend: {e}")
            return 0.0
    
    def _forecast_seasonal_es(
        self,
        monthly_data: pd.Series,
        seasonality_result: Dict
    ) -> List[float]:
        """Apply seasonal exponential smoothing with 70/30 weighting."""
        if len(monthly_data) == 0:
            return [0.0] * 12
        
        # Get seasonal factors
        seasonal_factors = seasonality_result['monthly_factors']
        
        # Calculate base level (deseasonalized)
        overall_mean = monthly_data.mean()
        
        # Apply 70/30 weighting to recent vs historical
        if len(monthly_data) >= 3:
            recent_avg = monthly_data.tail(3).mean()
            older_avg = monthly_data.head(len(monthly_data) - 3).mean() if len(monthly_data) > 3 else monthly_data.mean()
            base_level = 0.7 * recent_avg + 0.3 * older_avg
        else:
            base_level = overall_mean
        
        # Generate 12-month forecast
        forecast = []
        for i in range(12):
            month_idx = i % 12
            seasonal_factor = seasonal_factors[month_idx]
            forecast_value = base_level * seasonal_factor
            forecast.append(max(0, forecast_value))
        
        return forecast
    
    def _forecast_adaptive_es(self, monthly_data: pd.Series, alpha: float = 0.7) -> List[float]:
        """Apply adaptive exponential smoothing with 70/30 weighting."""
        if len(monthly_data) == 0:
            return [0.0] * 12
        
        # Calculate weighted average (70% recent, 30% older)
        if len(monthly_data) >= 3:
            recent_avg = monthly_data.tail(3).mean()
            older_avg = monthly_data.head(len(monthly_data) - 3).mean() if len(monthly_data) > 3 else monthly_data.mean()
            forecast_value = 0.7 * recent_avg + 0.3 * older_avg
        else:
            forecast_value = monthly_data.mean()
        
        # Return flat forecast (can be enhanced with trend later)
        return [max(0, forecast_value)] * 12
    
    def _clean_attribute_value(self, value) -> str:
        """
        Clean and validate attribute value.
        
        Returns None for NULL, empty strings, whitespace-only, or dash placeholders.
        """
        if pd.isna(value):
            return None
        
        # Convert to string and strip whitespace
        str_value = str(value).strip()
        
        # Return None for empty, dash, or invalid values
        if not str_value or str_value in ['-', 'None', 'NULL', '']:
            return None
        
        return str_value
    
    def _empty_product_attributes(self) -> Dict:
        """Return empty product attributes structure."""
        return {
            'Brand': None,
            'ProductName': None,
            'Division': None,
            'ProductLifecycle': None,
            'Category_L1': None,
            'Category_L2': None,
            'Category_L3': None
        }
    
    def _calculate_current_backlog(self, df: pd.DataFrame) -> float:
        """Calculate current backlog (SALESSTATUS = 1)."""
        try:
            backlog_data = df[df['SALESSTATUS'] == 1]
            return float(backlog_data['Quantity'].sum()) if not backlog_data.empty else 0.0
        except:
            return 0.0
    
    def _calculate_historical_summary(self, df: pd.DataFrame) -> Dict:
        """
        Calculate 12-month historical summary for context and accuracy measurement.
        
        Returns:
            Dictionary with demand_12m, fulfillment_12m, backlog_12m, fulfillment_rate_pct
        """
        try:
            if df.empty:
                return {
                    'demand_12m': 0.0,
                    'fulfillment_12m': 0.0,
                    'backlog_12m': 0.0,
                    'fulfillment_rate_pct': 0.0
                }
            
            # Filter last 12 months
            cutoff_date = datetime.now() - relativedelta(months=12)
            df_12m = df[pd.to_datetime(df['OrderDate']) >= cutoff_date].copy()
            
            # Calculate demand (Status 1,2,3)
            demand_12m = float(df_12m[df_12m['SALESSTATUS'].isin([1, 2, 3])]['Quantity'].sum())
            
            # Calculate fulfillment (Status 2,3)
            fulfillment_12m = float(df_12m[df_12m['SALESSTATUS'].isin([2, 3])]['Quantity'].sum())
            
            # Calculate backlog
            backlog_12m = demand_12m - fulfillment_12m
            
            # Calculate fulfillment rate
            fulfillment_rate_pct = (fulfillment_12m / demand_12m * 100) if demand_12m > 0 else 0.0
            
            return {
                'demand_12m': demand_12m,
                'fulfillment_12m': fulfillment_12m,
                'backlog_12m': backlog_12m,
                'fulfillment_rate_pct': fulfillment_rate_pct
            }
        except Exception as e:
            logger.warning(f"Error calculating historical summary: {e}")
            return {
                'demand_12m': 0.0,
                'fulfillment_12m': 0.0,
                'backlog_12m': 0.0,
                'fulfillment_rate_pct': 0.0
            }
    
    def _calculate_volatility(self, df: pd.DataFrame) -> float:
        """Calculate demand volatility (coefficient of variation)."""
        try:
            if df.empty:
                return 0.0
            
            df['Month'] = pd.to_datetime(df['OrderDate']).dt.to_period('M')
            monthly_data = df.groupby('Month')['Quantity'].sum()
            
            if len(monthly_data) < 2:
                return 0.0
            
            mean_val = monthly_data.mean()
            std_val = monthly_data.std()
            
            volatility = (std_val / mean_val * 100) if mean_val > 0 else 0.0
            return float(volatility)
        except:
            return 0.0
    
    def _assess_data_quality_level(self, monthly_series: pd.Series) -> str:
        """Assess data quality based on completeness."""
        num_months = len(monthly_series)
        
        if num_months >= 18:
            return 'EXCELLENT'
        elif num_months >= 12:
            return 'GOOD'
        elif num_months >= 6:
            return 'FAIR'
        elif num_months >= 3:
            return 'POOR'
        else:
            return 'INSUFFICIENT'
    
    def _calculate_confidence(self, df: pd.DataFrame, quality: str) -> float:
        """Calculate confidence score (0-100)."""
        quality_scores = {
            'EXCELLENT': 90,
            'GOOD': 75,
            'FAIR': 60,
            'POOR': 40,
            'INSUFFICIENT': 20
        }
        
        base_score = quality_scores.get(quality, 20)
        
        # Adjust based on volatility
        volatility = self._calculate_volatility(df)
        
        if volatility < 20:
            return float(base_score)
        elif volatility < 50:
            return float(base_score * 0.9)
        else:
            return float(base_score * 0.7)
    
    def _determine_alert_level(self, utilization_ratio: float, backlog: float) -> str:
        """Determine alert level based on utilization and backlog."""
        if utilization_ratio < 20:
            return 'CRITICAL'
        elif utilization_ratio < 40:
            return 'HIGH'
        elif utilization_ratio < 60:
            return 'MEDIUM'
        elif utilization_ratio < 80:
            return 'LOW'
        else:
            return 'STABLE'
    
    def _normalize_lifecycle_value(self, lifecycle: str) -> str:
        """
        Map modern milestone lifecycle values to legacy values for compatibility.
        
        MODERN → LEGACY MAPPING:
        - MS4.3 End of Life → Obsolete (15% decline dampening)
        - MS4.2 Discontinued → Deprecated (cap growth)
        - MS4.1 Build Out → In Production (standard)
        - MS3.3 Post-Launch → In Production (standard)
        - MS3.2 Public-Launch → In Production (standard)
        - MS3.1 Pre-Launch → In Production (standard)
        - MS2.x → In Production (standard, but should be filtered out)
        - MS1.x → In Production (standard, but should be filtered out)
        
        This allows existing lifecycle dampening logic to work with modern values.
        Reference: LIFECYCLE_AWARE_FORECASTING_IMPLEMENTATION_PLAN_DEC28.md Phase 2
        """
        if not lifecycle:
            return 'In Production'  # Default
        
        # Map modern lifecycle to legacy dampening categories
        lifecycle_mapping = {
            # End of life → Aggressive decline
            'MS4.3 End of Life': 'Obsolete',  # 15% monthly decline
            
            # Discontinued → Cap growth
            'MS4.2 Discontinued': 'Deprecated',  # No growth allowed
            
            # Active products → Standard forecasting
            'MS4.1 Build Out': 'In Production',
            'MS3.3 Post-Launch': 'In Production',
            'MS3.2 Public-Launch': 'In Production',
            'MS3.1 Pre-Launch': 'In Production',
            
            # Pre-production (should be filtered out, but handle gracefully)
            'MS2.4 Mass Production': 'In Production',
            'MS2.3 Pre-Production': 'In Production',
            'MS2.2 BOM Release': 'In Production',
            'MS2.1 Tooling': 'In Production',
            'MS1.3 Prototype': 'In Production',
            'MS1.2 Engineering': 'In Production',
            'MS1.1 Conception': 'In Production',
            
            # Legacy values (pass through)
            'In Production': 'In Production',
            'Mature': 'Mature',
            'Obsolete': 'Obsolete',
            'Phase Out': 'Phase Out',
            'Deprecated': 'Deprecated',
            'Declining': 'Declining',
            'In Design': 'In Design'
        }
        
        return lifecycle_mapping.get(lifecycle, 'In Production')
    
    def _apply_lifecycle_dampening(
        self,
        forecast: List[float],
        lifecycle: str,
        method: str
    ) -> Tuple[List[float], str]:
        """
        PHASE 1: Apply lifecycle-aware dampening to forecast.
        
        Lifecycle Dampening Factors:
        - Obsolete: 0.85 per month (15% decline)
        - Phase Out: 0.92 per month (8% decline)
        - Deprecated: Cap positive trends at 0%, allow negative
        - New Launch/In Production/Mature: No adjustment (standard forecast)
        
        Args:
            forecast: 12 or 13-month forecast list (13 if includes Month 0)
            lifecycle: Product lifecycle status
            method: Current forecast method string
        
        Returns:
            Tuple of (adjusted_forecast, updated_method)
        """
        if not lifecycle or lifecycle in ['In Production', 'Mature', 'In Design']:
            return forecast, method
        
        adjusted_forecast = []
        
        if lifecycle == 'Obsolete':
            # Apply 15% decline per month (0.85 dampening)
            # Use enumerate with start=0 to properly handle Month 0 (no dampening) through Month 12
            for month_offset, value in enumerate(forecast, start=0):
                dampened_value = value * (0.85 ** month_offset)
                adjusted_forecast.append(dampened_value)
            return adjusted_forecast, f'{method} | Lifecycle(Obsolete)'
        
        elif lifecycle == 'Phase Out':
            # Apply 8% decline per month (0.92 dampening)
            for month_offset, value in enumerate(forecast, start=0):
                dampened_value = value * (0.92 ** month_offset)
                adjusted_forecast.append(dampened_value)
            return adjusted_forecast, f'{method} | Lifecycle(PhaseOut)'
        
        elif lifecycle == 'Deprecated':
            # Cap positive growth, allow decline
            base_value = forecast[0]
            for value in forecast:
                capped_value = min(value, base_value)
                adjusted_forecast.append(capped_value)
            return adjusted_forecast, f'{method} | Lifecycle(Deprecated)'
        
        elif lifecycle == 'Declining':
            # Cap positive trends at 0%, allow negative
            base_value = forecast[0]
            for value in forecast:
                capped_value = min(value, base_value)
                adjusted_forecast.append(capped_value)
            return adjusted_forecast, f'{method} | Lifecycle(Declining)'
        
        return forecast, method
    
    def _load_category_patterns(
        self,
        category_l1: str,
        category_l2: str
    ) -> Dict:
        """
        PHASE 2: Load category-level seasonal patterns from mature SKUs.
        
        Calculates seasonality factors from supplied category monthly averages.
        
        Args:
            category_l1: Category level 1
            category_l2: Category level 2
        
        Returns:
            Dictionary with seasonal_factors (12-month) and contributor_count
        """
        if not category_l1 or not category_l2:
            return {
                'seasonal_factors': [1.0] * 12,
                'contributor_count': 0,
                'has_pattern': False
            }
        
        # Check cache first
        cache_key = f"{category_l1}|{category_l2}"
        if cache_key in self.category_patterns_cache:
            logger.debug(f"Using cached category pattern for {cache_key}")
            return self.category_patterns_cache[cache_key]
        
        try:
            df = self.category_monthly_data.get(cache_key)
            if df is None or df.empty or len(df) < 6:
                logger.warning(f"Insufficient category pattern data for {category_l1}/{category_l2}")
                result = {
                    'seasonal_factors': [1.0] * 12,
                    'contributor_count': 0,
                    'has_pattern': False
                }
                self.category_patterns_cache[cache_key] = result
                return result
            
            # Calculate seasonal factors
            overall_avg = df['Avg_Units'].mean()
            seasonal_factors = [1.0] * 12
            
            for _, row in df.iterrows():
                month_idx = int(row['Month_Num']) - 1
                avg_units = float(row['Avg_Units'])
                seasonal_factors[month_idx] = avg_units / overall_avg if overall_avg > 0 else 1.0
            
            # Limit extreme factors
            seasonal_factors = [max(0.5, min(2.0, f)) for f in seasonal_factors]
            
            logger.info(f"Loaded category patterns for {category_l1}/{category_l2}: {len(df)} months")
            
            result = {
                'seasonal_factors': seasonal_factors,
                'contributor_count': len(df),
                'has_pattern': True
            }
            
            # Cache the result
            self.category_patterns_cache[cache_key] = result
            
            return result
            
        except Exception as e:
            logger.error(f"Error loading category patterns for {category_l1}/{category_l2}: {e}", exc_info=True)
            raise
    
    def _apply_category_pattern_borrowing(
        self,
        forecast: List[float],
        data_quality: str,
        category_l1: str,
        category_l2: str,
        base_forecast: float,
        method: str
    ) -> Tuple[List[float], str]:
        """
        PHASE 2: Apply category pattern borrowing for new SKUs.
        
        If SKU has < 6 months data (POOR/INSUFFICIENT quality), borrow
        seasonal patterns from mature SKUs in same category.
        
        Args:
            forecast: Current forecast list
            data_quality: Data quality level
            category_l1: Category level 1
            category_l2: Category level 2
            base_forecast: Base forecast value
            method: Current forecast method string
        
        Returns:
            Tuple of (adjusted_forecast, updated_method)
        """
        # Only apply to new SKUs with insufficient data
        if data_quality not in ['POOR', 'INSUFFICIENT']:
            return forecast, method
        
        if not category_l1 or not category_l2:
            logger.warning(f"No category data for pattern borrowing")
            return forecast, method
        
        # Load category patterns
        category_patterns = self._load_category_patterns(category_l1, category_l2)
        
        if not category_patterns['has_pattern']:
            logger.warning(f"No category patterns available for {category_l1}/{category_l2}")
            return forecast, method
        
        # Apply category seasonal patterns to base forecast
        # CRITICAL: Preserve Month 0 if present in forecast (13-element structure)
        adjusted_forecast = []
        current_date = datetime.now()
        
        # Check if forecast has 13 elements (M0 + M1-M12)
        has_month_0 = len(forecast) == 13
        
        if has_month_0:
            # Preserve Month 0 as-is
            adjusted_forecast.append(forecast[0])
            loop_range = 12  # Generate M1-M12
        else:
            # Old 12-month structure
            loop_range = 12
        
        for month_offset in range(loop_range):
            forecast_date = current_date + relativedelta(months=month_offset + 1)
            month_idx = forecast_date.month - 1  # 0-indexed
            
            seasonal_factor = category_patterns['seasonal_factors'][month_idx]
            forecast_value = base_forecast * seasonal_factor
            adjusted_forecast.append(max(0, forecast_value))
        
        updated_method = f'{method} | CategoryPattern({category_l1}/{category_l2})'
        logger.info(f"Applied category pattern borrowing: {category_patterns['contributor_count']} contributors, preserved {len(adjusted_forecast)} months")
        
        return adjusted_forecast, updated_method
    
    def _empty_forecast_monthly(
        self,
        sku: str,
        execution_id: str,
        error: str = None
    ) -> List[Dict]:
        """Return 12 empty monthly forecast rows with 66-column schema."""
        monthly_forecasts = []
        forecast_base_date = datetime.now()
        
        # Parse SKU for model code and variant
        sku_parts = sku.split('-')
        model_code = '-'.join(sku_parts[:-1]) if len(sku_parts) > 1 else sku[:13]
        variant_code = sku_parts[-1] if len(sku_parts) > 1 else None
        
        product_attributes = self._empty_product_attributes()
        
        for month_offset in range(12):
            forecast_date = forecast_base_date + relativedelta(months=month_offset + 1)
            forecast_month = month_offset + 1
            
            monthly_forecasts.append({
                # Identifiers
                'SKU': sku,
                'ModelCode': model_code,
                'VariantCode': variant_code,
                'ExecutionID': execution_id,
                
                # Date Dimensions
                'ForecastDate': forecast_base_date,
                'ForecastMonth': forecast_month,
                'ForecastPeriod': forecast_date,
                'ForecastPeriodStart': forecast_date,
                'ForecastPeriodEnd': forecast_date + relativedelta(months=1) - timedelta(days=1),
                'ForecastYear': forecast_date.year,
                'ForecastMonthNumber': forecast_date.month,
                'PeriodLabel': f"{forecast_date.year}-{forecast_date.month:02d}",
                
                # Demand Forecast
                'DemandForecast_Monthly': 0.0,
                'DemandForecast_Cumulative': 0.0,
                'DemandBase': 0.0,
                'DemandTrend_Pct': 0.0,
                'DemandSeasonality_Factor': 1.0,
                'DemandDampening_Factor': 0.95 ** forecast_month,
                
                # Fulfillment Forecast
                'FulfillmentForecast_Monthly': 0.0,
                'FulfillmentForecast_Cumulative': 0.0,
                'FulfillmentBase': 0.0,
                'FulfillmentTrend_Pct': 0.0,
                'FulfillmentSeasonality_Factor': 1.0,
                'FulfillmentDampening_Factor': 0.90 ** forecast_month,
                
                # Backlog & Gap
                'BacklogProjection_Monthly': 0.0,
                'BacklogProjection_Cumulative': 0.0,
                'CapacityGap': 0.0,
                'CapacityUtilization_Pct': 0.0,
                
                # Performance Metrics
                'FulfillmentRate_Pct': 0.0,
                'Volatility_Pct': 0.0,
                'UtilizationRatio_Pct': 0.0,
                
                # Quality & Confidence
                'ForecastMethod': 'NO_DATA',
                'DataQuality': 'INSUFFICIENT',
                'ConfidenceLevel': 0.0,
                'AlertLevel': 'NO_DATA',
                'IsUnstable': 0,
                
                # Historical Context
                'Historical_Demand_12M': 0.0,
                'Historical_Fulfillment_12M': 0.0,
                'Historical_Backlog_12M': 0.0,
                'Historical_FulfillmentRate_Pct': 0.0,
                
                # Product Attributes
                'Brand': product_attributes['Brand'],
                'ProductName': product_attributes['ProductName'],
                'Division': product_attributes['Division'],
                'ProductLifecycle': product_attributes['ProductLifecycle'] if product_attributes['ProductLifecycle'] else 'Unknown',
                'Category_L1': product_attributes['Category_L1'],
                'Category_L2': product_attributes['Category_L2'],
                'Category_L3': product_attributes['Category_L3'],
                
                # Versioning & Tracking
                'IsLatest': 1,
                'ForecastVersion': 1,
                'PreviousForecast': None,
                'ForecastChange_Pct': None,
                
                # Audit & Metadata
                'CreatedDate': forecast_base_date,
                'CreatedBy': 'DualForecastEngine',
                'ModifiedDate': None,
                'ModifiedBy': None,
                
                # Extensibility
                'ExtendedData': None,
                'Notes': error if error else None,
                'Tags': None,
            })
        
        return monthly_forecasts


# ============================================================================
# STANDALONE FUNCTION FOR EASY INTEGRATION
# ============================================================================

def generate_dual_forecasts_for_sku(
    sku: str,
    execution_id: str,
    historical_data: pd.DataFrame,
    horizon: int = 12,
    lookback_months: int = 18,
    product_attributes: Optional[Dict] = None
) -> List[Dict]:
    """
    Standalone function to generate dual forecast for a SKU.
    
    Args:
        sku: SKU identifier
        execution_id: Execution tracking ID
        historical_data: In-memory historical data
        horizon: Forecast horizon in months
        lookback_months: Historical lookback period
    
    Returns:
        List of 12 monthly forecast dictionaries
    """
    engine = DualForecastEngineEnhanced()
    engine.horizon_months = horizon
    engine.lookback_months = lookback_months
    
    return engine.generate_forecast(sku, execution_id, historical_data, product_attributes)


if __name__ == "__main__":
    logger.info("DualForecastEngineEnhanced module loaded successfully")
    logger.info("Production-ready dual forecast engine with Demand Forecast Engine V8.5.8 integration")
    logger.info("Uses a dual forecast strategy for demand and fulfillment")
