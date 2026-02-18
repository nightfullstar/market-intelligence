# Market Intelligence - Usage Guide

Complete crypto market analysis with automated web scraping.

## Quick Start

### Run Full Analysis
```bash
cd ~/.openclaw/workspace/skills/market-intelligence/scripts
./full-analysis.sh
```
**Duration:** ~2 minutes  
**Includes:** All 7 indicators (CoinGlass + Liquidation Heatmap + Arkham)

### Run Core Analysis Only (Faster)
```bash
./run.sh
```
**Duration:** ~35 seconds  
**Includes:** 6 core indicators (Volume, OI, Liquidations, Funding, Long/Short, Fear & Greed)

---

## What It Analyzes

### ✅ Core Indicators (market-intelligence.ts)
1. **24h Volume** - Trading activity ($148.7B)
2. **Open Interest** - Total leverage in market ($97.3B)
3. **Liquidations** - Forced closures ($262.3M)
4. **Long/Short Ratio** - Crowd positioning (50.6% / 49.4%)
5. **Funding Rates** - Who's paying who (0.0014% = neutral)
6. **Fear & Greed Index** - Retail sentiment (9/100 = Extreme Fear)

### ✅ Liquidation Zones (liquidation-heatmap.ts)
- Visual heatmap screenshot
- Identifies liquidation clusters above/below price
- Shows where whales hunt stops

### ✅ Whale Activity (arkham-stealth.ts)
- **Coinbase:** 993,394 BTC (+3.93%)
- **Binance:** 642,796 BTC (+2.7%)
- **Kraken:** 152,539 BTC (+4.04%)
- **Total:** 1.79M BTC on exchanges
- **Signal:** Distribution if flowing IN, Accumulation if flowing OUT

---

## Understanding the Signals

### 🟢 BULLISH Signals
- Fear & Greed <25 (extreme fear = contrarian buy)
- Funding rate <-0.05% (overleveraged shorts = squeeze setup)
- Long/Short ratio >60% shorts (crowded short = pump incoming)
- OI falling (leverage flushed = cleaner market)
- Exchange outflows (whales withdrawing = accumulation)

### 🔴 BEARISH Signals
- Fear & Greed >75 (extreme greed = top warning)
- Funding rate >0.05% (overleveraged longs = dump risk)
- Long/Short ratio >60% longs (crowded long = liquidation cascade)
- OI rising fast (excessive leverage = volatility)
- Exchange inflows (whales depositing = distribution)

### ⚪ NEUTRAL
- Mixed signals, wait for confirmation
- Need 3+ indicators aligned for high-probability setup

---

## Output Format

### Console Output
Human-readable analysis with emoji signals:
```
💰 Funding Rate: 0.0014% → NEUTRAL (balanced leverage)
⚖️  Long/Short: 50.60% / 49.40% → BALANCED (no crowd trade)
📈 Open Interest: +4.32% → STABLE
🏦 Exchange Balance: +3.56% → BEARISH (distribution)
🟢 Fear & Greed: 9/100 (Extreme Fear) → BULLISH (contrarian buy)

🎲 OVERALL SIGNAL:
   ⚪ NEUTRAL - Mixed signals, wait for clarity
```

### JSON Output
Structured data at end of each script for programmatic use.

---

## Integration with OpenClaw

### From Agent Conversation
When user asks about market conditions:
```bash
exec: cd ~/.openclaw/workspace/skills/market-intelligence/scripts && ./run.sh
```

### From TypeScript
```typescript
import { scrapeMarketData } from '~/.openclaw/workspace/skills/market-intelligence/scripts/market-intelligence';

const data = await scrapeMarketData();
console.log(`Fear & Greed: ${data.fearGreed.value}/100`);
console.log(`Funding: ${data.fundingRates.average.toFixed(4)}%`);
```

---

## Data Sources

- **CoinGlass** - Funding, OI, liquidations, long/short, volume
- **Alternative.me** - Fear & Greed Index
- **Arkham Intelligence** - Whale wallet holdings (requires stealth mode)

---

## Troubleshooting

### Scraper Returns Zeros
- CoinGlass changed HTML structure
- Run `npx tsx debug-selectors.ts` to inspect
- Check `/tmp/coinglass-*-structure.json` for updated selectors

### Arkham Timeouts
- **Expected occasionally** - Cloudflare protection
- Stealth mode helps but not 100% reliable
- Fallback: Check manually at https://intel.arkm.com

### Slow Performance
- Each page load takes 3-8 seconds (wait for JS rendering)
- Full analysis: ~2 minutes (unavoidable with 5+ pages)
- Use `./run.sh` for faster core analysis (skips Arkham)

---

## Example Analysis

**Current Market (Feb 14, 2026):**
- Volume: $148.7B (-12.23%) ⚠️ Declining interest
- OI: $97.3B (+4.32%) ⚪ Slightly rising
- Liquidations: $262.3M ⚪ Normal
- Funding: 0.0014% ⚪ Neutral
- Long/Short: 50.6% / 49.4% ⚪ Balanced
- Fear & Greed: 9/100 🟢 **EXTREME FEAR** (contrarian buy signal)
- Exchange Flows: +3.56% 🔴 Whales depositing (distribution)

**Overall:** NEUTRAL - Fear is extreme (bullish contrarian) but exchange flows show distribution (bearish). Wait for confirmation.

---

## Files

**Production:**
- `market-intelligence.ts` - Core 6 indicators
- `liquidation-heatmap.ts` - Visual heatmap analysis
- `arkham-stealth.ts` - Whale tracking (stealth mode)
- `run.sh` - Quick core analysis
- `full-analysis.sh` - Complete analysis (all 3 scrapers)

**Documentation:**
- `README.md` - Technical details
- `USAGE.md` - This file
- `../SKILL.md` - Framework concepts
- `../PLAYWRIGHT_STATUS.md` - Development notes

**Debug Tools:**
- `debug-selectors.ts` - Inspect page structure
- `simple-test.ts` - Test selector extraction
- Various archived test scripts

---

## Performance

| Script | Duration | Success | Data Points |
|--------|----------|---------|-------------|
| market-intelligence.ts | ~35s | 95% | 6 indicators |
| liquidation-heatmap.ts | ~15s | 95% | Screenshot + guide |
| arkham-stealth.ts | ~90s | 85% | 3 exchanges |
| **full-analysis.sh** | **~2min** | **90%** | **All 7 indicators** |

---

## Next Steps

When you need market intelligence:
1. Run `./run.sh` for quick check (35s)
2. Run `./full-analysis.sh` for deep dive (2min)
3. Cross-reference with price action
4. Wait for 3+ aligned signals before major trades
5. Use Fear & Greed as contrarian indicator (extreme fear = buy zone, extreme greed = sell zone)

---

**Remember:** This is market intelligence, not trading advice. Use as one input among many. Never trade based on a single indicator.
