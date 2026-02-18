# Market Intelligence Scripts

Playwright-based web scrapers for automated crypto market analysis.

## Quick Start

### Full Analysis (All Indicators)
```bash
./full-analysis.sh
```
Duration: ~2 minutes  
Includes: CoinGlass data + Liquidation heatmap + Arkham attempt

### Core Analysis Only (Fastest)
```bash
./run.sh
```
Duration: ~30-40 seconds  
Includes: Volume, OI, Liquidations, Funding, Long/Short, Fear & Greed

## Individual Scrapers

### 1. Core Market Data (`market-intelligence.ts`)
```bash
npx tsx market-intelligence.ts
```

**Collects:**
- 24h Volume + % change
- Open Interest + % change
- Liquidations 24h + % change
- Long/Short Ratio (50.6% / 49.4%)
- Funding Rates (average across exchanges)
- Fear & Greed Index (0-100)

**Output:** Full analysis with signals (BULLISH/BEARISH/NEUTRAL) + JSON

**Status:** ✅ Working perfectly

---

### 2. Liquidation Heatmap (`liquidation-heatmap.ts`)
```bash
npx tsx liquidation-heatmap.ts
```

**Collects:**
- Screenshot of heatmap visualization
- Current BTC price
- Visual analysis guidance

**Output:** Screenshot at `/tmp/liquidation-heatmap.png` + interpretation guide

**Note:** Canvas-based chart can't be scraped numerically - provides visual guidance instead

**Status:** ✅ Working (screenshot + guidance)

---

### 3. Arkham Intelligence (`arkham-scraper.ts`)
```bash
npx tsx arkham-scraper.ts
```

**Attempts to scrape:**
- Coinbase BTC holdings
- Binance BTC holdings
- Kraken BTC holdings
- 24h changes

**Output:** Whale accumulation/distribution signals

**Status:** ⚠️ Timeouts (Cloudflare protection)  
**Fallback:** Check manually at https://intel.arkm.com

---

## Setup

Already installed via parent directory `package.json`:
- playwright
- tsx
- @types/node

Chromium browser auto-installed on first run.

## Dependencies

- **Node.js:** v22.22.0
- **Playwright:** 1.58.2
- **Chromium:** Included

## Data Sources

- **CoinGlass:** https://www.coinglass.com (funding, OI, liquidations, long/short, flows)
- **Alternative.me:** https://alternative.me/crypto/fear-and-greed-index/ (Fear & Greed)
- **Arkham Intelligence:** https://intel.arkm.com (whale wallets - manual fallback required)

## Troubleshooting

### Scraper returns zeros
- Check if CoinGlass changed their HTML structure
- Run debug: `npx tsx debug-selectors.ts`
- Check `/tmp/coinglass-*-structure.json` for updated selectors

### Timeouts
- Increase timeout in script (default: 30s)
- Check internet connection
- CoinGlass might be rate-limiting

### Arkham fails
- **Expected behavior** - Cloudflare blocks automated access
- Use manual fallback: Visit links directly in browser
- Or wait for anti-detection bypass implementation

## Output Formats

All scrapers return:
1. **Console output:** Human-readable analysis
2. **JSON data:** Structured data at end of output

Parse JSON with:
```bash
./run.sh | tail -20 | jq
```

## Performance

| Script | Duration | Success Rate |
|--------|----------|--------------|
| market-intelligence.ts | ~35s | 95% |
| liquidation-heatmap.ts | ~15s | 95% |
| arkham-scraper.ts | ~90s | 0% (timeouts) |
| **Total (full-analysis.sh)** | **~2min** | **66%** |

## Development

### Test extraction from specific page
```bash
npx tsx debug-selectors.ts
```

### Inspect API calls
```bash
npx tsx api-discovery.ts
```

### Test simple selector
```bash
npx tsx simple-test.ts
```

## Integration with OpenClaw

Add to your market intelligence workflow:

```typescript
import { scrapeMarketData } from './scripts/market-intelligence';

const data = await scrapeMarketData();
console.log(`Fear & Greed: ${data.fearGreed.value}/100`);
```

Or call via exec:
```typescript
await exec({
  command: 'cd ~/.openclaw/workspace/skills/market-intelligence/scripts && ./run.sh'
});
```

## License

Part of market-intelligence skill for OpenClaw.
