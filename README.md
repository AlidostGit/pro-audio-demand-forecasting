# Pro Audio Demand Forecasting

This work-in-progress contains an in-memory forecasting engine and a frontend.
The database-backed API and deployment configuration are not included. The
frontend still expects an API for authentication and data, so those features
are unavailable without a replacement backend.

The source is being reviewed for confidential data and is not ready to publish.
Keep the repository private until that review and credential rotation are complete.

## Forecasting engine

Install the dependencies in `backend/requirements.txt`, then run:

```shell
cd backend
python -m unittest discover -s tests
```

The engine accepts historical data and optional product, category, and presales
inputs in memory. It does not retrieve or save data.
The archived coordinator requires an explicit capacity configuration, and the
archived engine accepts optional strategic SKU patterns instead of company-specific
defaults.

## Frontend

From `frontend`, run `npm ci` and `npm run build`. The example API URL points
to localhost; no backend service or deployment is included.
