# Inventory Search Portal

**Created:** January 16, 2026  
**Location:** `/forecast-analysis/inventory-search`  
**API Endpoints:** `/api/inventory-search/*`

## Overview

The Inventory Search Portal provides comprehensive inventory search and analysis capabilities across all warehouses. This pure inventory-focused page (no forecasts) enables users to search, filter, and export inventory data with real-time insights.

## Features

### 1. **Summary Dashboard**
- Total SKUs with inventory
- Total on-hand quantity
- Total reserved quantity
- Total inventory value (USD)
- Warehouse distribution

### 2. **Advanced Search & Filtering**
- **Text Search:** Search by SKU or product description
- **Brand Filter:** Filter by brand (all brands available)
- **Lifecycle Filter:** Filter by product lifecycle status
- **Warehouse Filter:** Filter by specific warehouse (10, 20, 21, 30, 31, 32)
- **Product Type Filter:** Finished Goods, Component, Subassembly
- **Value Range:** Min/Max total value filters

### 3. **Results Table (11 Columns)**
| Column | Description |
|--------|-------------|
| SKU | Item number |
| Description | Product description |
| Product Type | Finished Goods/Component/Subassembly |
| Brand | Brand name |
| Warehouse | Warehouse ID |
| On Hand Qty | Total on-hand quantity |
| Reserved Qty | Reserved quantity |
| Available Qty | Available quantity |
| Unit Cost | Cost per unit (USD) |
| Total Value | On-hand × Unit Cost |
| Lifecycle | Product lifecycle with color-coded badge |

### 4. **Lifecycle Color Coding**
- **Green:** CURRENT/ACTIVE - Healthy products
- **Blue:** NEW - Recently introduced
- **Yellow:** PHASE OUT - Being discontinued
- **Red:** DISCONTINUED/OBSOLETE - End of life
- **Gray:** Unknown/Other statuses

### 5. **Sorting & Pagination**
- Sort by any column (ascending/descending)
- Pagination: 50, 100, or 250 results per page
- Total count and page navigation

### 6. **Data Export**
- CSV export with all visible columns
- Filename: `inventory-search-YYYY-MM-DD.csv`
- Maintains current filter/sort settings

## Technical Architecture

### Backend (Flask/Python)

**File:** `Backend/src/api/routes/inventory_search_routes.py`

**Routes:**
- `GET /api/inventory-search/search` - Search inventory with filters
- `GET /api/inventory-search/summary` - Get summary statistics
- `GET /api/inventory-search/filters` - Get available filter options

**Database Tables:**
- `InventorySiteOnHandV2Staging` - Inventory quantities
- `MT_SKU_SourceOfTruth` - Product master data
- `EcoResReleasedProductV2Staging` - Product details

**Query Pattern:**
Uses CTE (Common Table Expression) pattern for optimized performance:
1. `InventoryByWarehouse` - Aggregate inventory by warehouse
2. `ProductInfo` - Join product master data
3. `CombinedData` - Apply filters and sorting with ROW_NUMBER()
4. Final SELECT with OFFSET/FETCH pagination

**Caching:**
- Search results: 60 seconds
- Summary statistics: 5 minutes
- Filter options: 1 hour

### Frontend (Next.js/TypeScript)

**File:** `Frontend/src/app/(app)/forecast-analysis/inventory-search/page.tsx`

**State Management:**
- React Query for data fetching and caching
- Local state for filters, pagination, and sorting
- Automatic refresh on filter changes

**Components Used:**
- shadcn/ui components (Card, Table, Select, Input, Button, Badge)
- Lucide icons (Search, Package, Warehouse, Download, etc.)
- TanStack Query for API state

**API Integration:**
Extended `extendedApiService` in `lib/api.ts`:
- `searchInventory()` - Main search method
- `getInventorySummary()` - Summary statistics
- `getInventoryFilters()` - Filter options

## Navigation

**Access Path:**
1. Navigate to "Forecast Analysis" in sidebar
2. Click "Inventory Search" button in header
3. Or directly: `/forecast-analysis/inventory-search`

**Integration:**
- Added "Inventory Search" button to Forecast Analysis header
- Uses `Package` icon for easy identification
- Responsive design (mobile-friendly)

## Business Rules

**Data Filters (Hardcoded):**
- DATAAREAID = '8602' (company)
- INVENTORYSITEID = '86021' (site)
- Warehouses: 10, 20, 21, 30, 31, 32
- Only items with on-hand quantity > 0

**Pricing Logic:**
3-tier fallback: `COALESCE(SalesPriceUSD, SalesPrice, UnitCost, 0)`

**Product Types:**
- DF → Finished Goods
- DD → Component
- SUB → Subassembly

## Performance Optimization

1. **SQL Optimization:**
   - Uses `WITH (NOLOCK)` hints
   - CTE pattern for efficient aggregation
   - ROW_NUMBER() for pagination (better than OFFSET alone)
   - Indexed columns in WHERE clauses

2. **Caching Strategy:**
   - Short cache (60s) for search results (frequently changing)
   - Long cache (1hr) for filter options (rarely changing)
   - Cache key includes all filter parameters

3. **Frontend Optimization:**
   - React Query automatic caching and refetching
   - Debounced search input
   - Virtualized table rows for large datasets (future enhancement)

## Example Usage

### Search for high-value RETE brand inventory:
1. Brand: RETE
2. Min Value: 10000
3. Sort By: Total Value (descending)
4. Page Size: 100

### Find phase-out products in Warehouse 10:
1. Lifecycle: PHASE OUT
2. Warehouse: 10
3. Export to CSV for review

### Check available inventory by product type:
1. Product Type: Finished Goods
2. Sort By: Available Qty (descending)
3. Review reserved vs available quantities

## Future Enhancements

1. **Advanced Analytics:**
   - Days of supply calculation
   - Aging analysis integration
   - Demand vs inventory comparison

2. **Visualization:**
   - Inventory distribution charts
   - Lifecycle breakdown pie chart
   - Warehouse comparison bar chart

3. **Actions:**
   - Bulk operations (transfer, adjust)
   - Set reorder points
   - Flag for review

4. **Export Options:**
   - Excel export with formatting
   - PDF reports
   - Scheduled email exports

## Testing Checklist

- [x] Backend API routes registered
- [x] Frontend page created
- [x] API integration working
- [x] All filters functional
- [x] Sorting on all columns
- [x] Pagination working
- [x] CSV export functional
- [x] Summary statistics accurate
- [x] Color-coded lifecycle badges
- [x] Responsive design
- [x] Error handling
- [x] Loading states
- [x] Navigation link added

## Deployment Notes

**Backend:**
- No database migrations required (uses existing tables)
- Restart Flask app to register new blueprint
- Verify cache service is running

**Frontend:**
- No new dependencies required
- Build Next.js app: `npm run build`
- Verify API_BASE environment variable

**Permissions:**
Uses existing `qa.review` permission (same as Forecast Analysis parent page)

## Support

**Key Files:**
- Backend: `Backend/src/api/routes/inventory_search_routes.py`
- Frontend: `Frontend/src/app/(app)/forecast-analysis/inventory-search/page.tsx`
- API Types: `Frontend/src/lib/api.ts`

**Logs:**
- Backend: `Backend/logs/demand_vision.log`
- Frontend: Browser console

**Common Issues:**
1. "No results" → Check warehouse filter, verify on-hand > 0
2. Slow loading → Check database indexes, cache service
3. Filter options empty → Verify database connection, check filter query
