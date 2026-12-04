import unittest
import logging
import contextlib
import io
from datetime import datetime
from pathlib import Path

import pandas as pd
from dateutil.relativedelta import relativedelta

from src.engines import DualForecastEngineEnhanced
from archive.engines.category_baseline_forecaster import CategoryBaselineForecaster
from archive.engines.dual_forecast_engine import DualForecastEngine
from archive.engines.forecast_coordinator import DualForecastCoordinator
from archive.engines.demand_forecast_engine_v858 import DemandForecastEngineV858Enhanced
from archive.engines.demand_forecast_engine_v858_category_enhanced import DemandForecastEngineV858CategoryEnhanced


class OfflineEngineTests(unittest.TestCase):
    def test_readme_example_runs(self):
        readme = (Path(__file__).resolve().parents[2] / "README.md").read_text(encoding="utf-8")
        example = readme.split("```python\n", 1)[1].split("\n```", 1)[0]
        namespace = {}
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(example, "README.md", "exec"), namespace)
        self.assertEqual(len(namespace["forecasts"]), 13)

    def test_strategic_floor_uses_supplied_metrics(self):
        metrics = pd.DataFrame([
            {"SKU": "high", "Total_Volume_12M": 2200, "CV": 0.1, "Avg_Monthly_Volume": 200},
            {"SKU": "low", "Total_Volume_12M": 50, "CV": 0.1, "Avg_Monthly_Volume": 4},
        ])
        result = DualForecastEngineEnhanced().identify_strategic_skus_and_floors(metrics)
        self.assertEqual(result["sku_floors"]["high"]["floor_pct"], 0.8)
        self.assertIsNone(result["sku_floors"]["low"]["floor_pct"])
        self.assertEqual(result["strategic_skus"], {"high"})

    def test_presales_and_category_patterns_use_supplied_data(self):
        presales = pd.DataFrame([{"month_offset": 0, "committed_qty": 10}])
        category = pd.DataFrame({"Month_Num": range(1, 7), "Avg_Units": [1, 2, 3, 4, 5, 6]})
        engine = DualForecastEngineEnhanced({"sku": presales}, {"category|sub": category})
        monthly = pd.Series([4.0] * 6)
        self.assertEqual(engine.determine_forecasting_method(monthly, "LongTail", 24, "sku"),
                         "longtail_with_presales")
        self.assertEqual(engine._forecast_longtail_with_presales(monthly, "sku")[:2], [7.0, 4.0])
        pattern = engine._load_category_patterns("category", "sub")
        self.assertTrue(pattern["has_pattern"])
        self.assertEqual(len(pattern["seasonal_factors"]), 12)
        self.assertEqual(pattern["seasonal_factors"][0], 0.5)

    def test_forecast_uses_in_memory_history_and_attributes(self):
        now = datetime.now()
        history = pd.DataFrame([
            {"OrderDate": now - relativedelta(months=month), "SALESSTATUS": status,
             "Quantity": 10, "Revenue": 100}
            for month in range(1, 9) for status in (1, 2)
        ])
        engine = DualForecastEngineEnhanced()
        rows = engine.generate_forecast("SKU-1", "run-1", history, {"Brand": " Test "})
        self.assertEqual(len(rows), 13)
        self.assertTrue(all(row["Brand"] == "Test" for row in rows))
        self.assertTrue(any(row["DemandForecast_Monthly"] > 0 for row in rows))

    def test_missing_history_is_an_explicit_error(self):
        with self.assertRaises(ValueError):
            DualForecastEngineEnhanced().generate_forecast("SKU-1", "run-1", None)

    def test_archived_engine_uses_supplied_history_and_presales(self):
        engine = DemandForecastEngineV858Enhanced(
            months_history_by_sku={"sku": 8},
            presales_by_sku={"sku": {0: 12.0, 100: 25.0}},
        )
        self.assertEqual(engine.calculate_months_history("sku"), 8)
        self.assertEqual(engine.get_presales_forecast("sku"), {0: 12.0})

    def test_archived_engine_uses_only_explicit_strategic_patterns(self):
        self.assertEqual(DemandForecastEngineV858Enhanced().config["strategic_sku_patterns"], [])
        engine = DemandForecastEngineV858Enhanced(strategic_sku_patterns=["EXAMPLE"])
        self.assertEqual(engine.config["strategic_sku_patterns"], ["EXAMPLE"])

    def test_coordinator_requires_capacity_configuration(self):
        with self.assertRaises(ValueError):
            DualForecastCoordinator({})
        coordinator = DualForecastCoordinator({"Default": 100})
        self.assertIsInstance(coordinator.demand_forecast_engine, DemandForecastEngineV858Enhanced)

    def test_category_enhanced_engine_uses_renamed_base_engine(self):
        engine = DemandForecastEngineV858CategoryEnhanced()
        self.assertIsInstance(engine, DemandForecastEngineV858Enhanced)

    def test_archived_category_forecast_uses_supplied_family_data(self):
        family = "brand-model"
        skus = [
            {"sku_code": str(i), "monthly_sales": {"2024-01": 100, "2024-02": 200}}
            for i in range(3)
        ]
        engine = CategoryBaselineForecaster(
            logging.getLogger(__name__),
            family_statistics={family: {"total_skus": 3, "established_count": 3, "family_volume": 1000}},
            established_skus={family: skus},
        )
        self.assertTrue(engine.should_use_category_baseline("brand-model-new", 2, 30))
        forecast = engine.generate_category_baseline_forecast(
            "brand-model-new", pd.Series([10, 20]), 2
        )
        self.assertEqual(len(forecast["forecast"]), 12)
        self.assertTrue(all(value > 0 for value in forecast["forecast"]))

    def test_archived_dual_forecast_requires_supplied_history(self):
        engine = DualForecastEngine()
        with self.assertRaises(ValueError):
            engine.generate_forecast("sku", "run", None)
        history = pd.DataFrame([
            {"OrderDate": datetime.now() - relativedelta(months=month),
             "SALESSTATUS": status, "Quantity": 10, "Revenue": 100}
            for month in range(1, 9) for status in (1, 2)
        ])
        self.assertEqual(len(engine.generate_forecast("sku", "run", history)), 12)


if __name__ == "__main__":
    unittest.main()
