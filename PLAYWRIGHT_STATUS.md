# Playwright Integration Status

## What's Done ✅

1. **Playwright installed** (v1.58.2 with Chromium)
2. **Node.js project setup** with dependencies
3. **API endpoint discovery** - Found CoinGlass uses `capi.coinglass.com` for data
4. **Basic scraper framework** - Browser automation working

## The Challenge 🎯

CoinGlass pages are heavily JavaScript-rendered with:
- Canvas-based charts (heatmap)
- Dynamic data loading via private APIs
- Anti-scraping measures (data parameter signatures)
- Cookie consent popups

## What We Discovered

### CoinGlass API Structure

**Base URL:** `https://capi.coinglass.com`

**Key endpoints found:**
```
1. /api/futures/home/statistics - Overall market stats (works!)
2. /api/index/v2/liqHeatMap - Liquidation heatmap (needs auth parameter)
3. /api/futures/funding-rate/v2/last-funding-rate - Funding rates  
4. /api/futures/openInterest/ohlc-aggregated-history - OI data
5. /api/futures/longShortRate - Long/short ratio
6. /api/balance/history - Exchange flows
```

**Problem:** Most endpoints require:
- Specific query parameters we haven't reverse-engineered
- `data=` signature tokens
- Proper authentication/session cookies

## Current Approach

**Two paths forward:**

### Path A: Reverse-Engineer APIs (Complex)
- Capture the `data=` signature generation logic
- Extract authentication tokens from page
- Build proper API client
- **Pros:** Fast, no browser overhead
- **Cons:** Fragile (breaks when they change API), time-consuming

### Path B: Page Scraping with Playwright (Practical)
- Load pages, wait for render
- Extract visible data from DOM
- Take screenshots for debugging
- **Pros:** Resilient to API changes, sees what users see
- **Cons:** Slower, more resource-intensive

## Recommendation

**Use Path B (DOM scraping) for MVP**, then optimize later if needed.

### Why?
1. **Speed to working solution:** Can extract data NOW
2. **Reliability:** If it renders on page, we can grab it
3. **Maintainability:** Selectors easier to fix than API signatures
4. **Flexibility:** Can add more sources (Arkham, Glassnode) same way

## Next Steps

### Immediate (MVP):
1. ✅ Install Playwright
2. ✅ Set up project structure
3. ⏳ **Refine selectors for each data point:**
   - Take screenshot of each page
   - Inspect DOM structure
   - Write reliable extractors
4. ⏳ **Create single aggregator script** that collects all 6 indicators
5. ⏳ **Add Fear & Greed** (simple fetch - no browser needed)
6. ⏳ **Update SKILL.md** to call the aggregator

### Phase 2 (Optimization):
- Cache results (5-minute TTL)
- Parallel page loads
- Retry logic with exponential backoff
- Error handling for missing data

### Phase 3 (Advanced):
- Reverse-engineer CoinGlass API properly
- Add Arkham Intelligence scraper
- Add Glassnode/LookIntoBitcoin data
- Build local database for historical trends

## File Structure

```
skills/market-intelligence/
├── SKILL.md                     # Instructions for agent
├── PLAYWRIGHT_STATUS.md         # This file
├── package.json                 # Dependencies
├── node_modules/                # Playwright + deps
└── scripts/
    ├── test-coinglass.ts        # Browser test (works)
    ├── api-discovery.ts         # Network inspector (works)
    ├── coinglass-api.ts         # Direct API client (partial)
    ├── scraper-v2.ts            # DOM scraper (in progress)
    ├── liquidation-heatmap.ts   # Specific scraper
    ├── find-api.ts              # API endpoint finder
    └── inspect-network.ts       # Network capture tool
```

## Working Scripts

### Test browser automation:
```bash
cd ~/.openclaw/workspace/skills/market-intelligence/scripts
npx tsx test-coinglass.ts
```

### Discover API endpoints:
```bash
npx tsx api-discovery.ts
```

### Run market intelligence collector:
```bash
npx tsx scraper-v2.ts
```

## Data Extraction Strategy

For each indicator, we need to:

1. **Identify stable DOM selectors** (class names, data attributes)
2. **Handle dynamic content** (wait for specific elements)
3. **Parse text reliably** (regex for numbers, percentages)
4. **Validate outputs** (sanity checks on ranges)

### Example: Funding Rate Extraction

```typescript
const fundingRates = await page.evaluate(() => {
  // Look for the main funding rate display
  const rateElement = document.querySelector('[data-testid="funding-rate"]')
    || document.querySelector('.funding-rate-value');
  
  if (!rateElement) return [];
  
  const text = rateElement.textContent || '';
  const match = text.match(/([-+]?\d+\.?\d*)%/);
  
  return match ? parseFloat(match[1]) : 0;
});
```

## Performance Targets

- **Full scan (all 6 indicators):** <30 seconds
- **Cache TTL:** 5 minutes (data doesn't change faster)
- **Concurrent page loads:** Max 3 (don't hammer server)
- **Timeout per page:** 15 seconds (fail fast)

## Known Issues

1. **Cookie consent popups** - Need to dismiss on first load
2. **Price extraction** - Current regex doesn't match format
3. **Funding rates table** - Need better row selectors
4. **Exchange flows** - Numbers not in expected format
5. **Heatmap data** - Canvas rendering, need different approach

## Resources

- Playwright docs: https://playwright.dev/
- CoinGlass homepage: https://www.coinglass.com/
- CDP Protocol (for advanced control): https://chromedevtools.github.io/devtools-protocol/

---

**Status:** MVP in progress. Basic infrastructure working, data extraction needs refinement.

**Next:** Focus on getting ONE indicator working perfectly (funding rates), then replicate pattern for others.
