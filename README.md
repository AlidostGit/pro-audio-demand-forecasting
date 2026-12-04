# Pro Audio Demand Forecasting

This work-in-progress showcases demand forecasting for pro-audio products. It
contains Python forecasting engines and a dashboard frontend, but no
database-backed API or deployment configuration. The frontend still expects
an API for authentication and data, so those features are unavailable without
a replacement backend.

## Forecasting engines

- **Enhanced dual forecast engine** (`backend/src/engines/dual_forecast_engine_enhanced.py`):
  generates demand and fulfillment forecasts and backlog projections for a
  SKU. It selects among methods including weighted averages, Croston's method
  for intermittent demand, and ensembles, with optional presales, category,
  and product attributes.
- **Demand forecast engine v8.5.8** (`backend/archive/engines/demand_forecast_engine_v858.py`):
  an archived engine with demand classification, seasonality, quality checks,
  and optional presales, family data, and strategic SKU patterns. Its
  category-enhanced variant adds category-based new-product forecasting.
- **Archived dual forecast engine and coordinator**
  (`backend/archive/engines/dual_forecast_engine.py` and
  `backend/archive/engines/forecast_coordinator.py`): earlier approaches to
  demand, fulfillment, and backlog forecasting. The coordinator requires an
  explicit capacity configuration.
- **Archived supporting components**: category forecasters and a product
  lifecycle manager provide additional approaches for products with limited
  history and lifecycle-aware processing.

The engines use caller-supplied data rather than a database connection. The
archived implementations are retained for reference and may use different
input formats; the frontend is not connected to them.

### Try the enhanced dual engine

Install `backend/requirements.txt`, then run the following from `backend`:

```python
import pandas as pd
from src.engines import DualForecastEngineEnhanced

today = pd.Timestamp.now()
history = pd.DataFrame([
    {
        "OrderDate": today - pd.DateOffset(months=month),
        "SALESSTATUS": status,
        "Quantity": 10,
        "Revenue": 100,
    }
    for month in range(1, 9)
    for status in (1, 2)
])
forecasts = DualForecastEngineEnhanced().generate_forecast(
    "SAMPLE-SKU", "sample-run", history, {"Brand": "Example"}
)
print(forecasts)
```

For nonempty history, the result contains the current month and the next 12
months. Demand uses sales statuses 1, 2, and 3; fulfillment uses 2 and 3.
The history and attributes above are illustrative, not production data.

### Tests

From `backend`, run:

```shell
python -m unittest discover -s tests
```

## Frontend

From `frontend`, run `npm ci` and `npm run build`. The example API URL points
to localhost; no backend service or deployment is included.
