---
name: market-intelligence
description: Multi-indicator framework for analyzing crypto markets and tracking smart money. Use when user asks about market conditions, liquidations, whale activity, buy/sell timing, bottom/top signals, or wants to understand what big money is doing. Combines liquidation heatmaps, funding rates, open interest, exchange flows, long/short ratios, and sentiment to identify accumulation/distribution zones.
---

# Market Intelligence - Smart Money Analysis Framework

Track what big money is doing through multi-indicator analysis. Identify liquidation cascades, accumulation zones, and market manipulation patterns.

## ⚠️ IMPORTANT: Automated Scraper Available

**This skill now includes a Playwright-based scraper** that collects all market intelligence data automatically.

**To run market intelligence analysis:**

```bash
cd ~/.openclaw/workspace/skills/market-intelligence/scripts
./run.sh
```

Or directly:
```bash
npx tsx ~/.openclaw/workspace/skills/market-intelligence/scripts/market-intelligence.ts
```

**What it collects:**
1. ✅ 24h Volume + % change
2. ✅ Open Interest + % change
3. ✅ Liquidations 24h + % change
4. ✅ Long/Short Ratio (crowd positioning)
5. ✅ Funding Rates (average across top exchanges)
6. ✅ Fear & Greed Index (0-100 scale)
7. ⚠️ Exchange Balance (work in progress)

**Output:** Full analysis with signals (BULLISH/BEARISH/NEUTRAL) + raw JSON data

**Duration:** ~30-40 seconds for complete scan

**Note:** If the scraper fails or returns zeros, fallback to using OpenClaw's `browser` tool manually to navigate CoinGlass pages.

---

## Core Thesis

**Leverage creates future supply, not demand.** Overleveraged positions = guaranteed liquidations = cheap coins for whales. This skill teaches you to see the market through smart money's eyes.

## The 6-Indicator Stack

Check these in order for complete market picture:

### 1. Liquidation Heatmap (WHERE leverage sits)
**Tool:** https://www.coinglass.com/pro/futures/LiquidationHeatMap

**What to look for:**
- **Yellow/green zones** = massive liquidation clusters (honey pots)
- **Below price** = long liquidation targets (whale sell zones)
- **Above price** = short liquidation targets (whale pump zones)
- **Thickness** = how much leverage at each level

**Signals:**
- Bright zones being cleared = liquidation cascade happening
- Clean zones = low leverage (safer to enter)
- Thick zones above = short squeeze potential

### 2. Funding Rates (WHO is overleveraged)
**Tool:** https://www.coinglass.com/FundingRate

**What to look for:**
- **Positive (>0.01%)** = longs dominant
- **Very positive (>0.05%)** = overleveraged longs → dump incoming
- **Negative (<-0.01%)** = shorts dominant
- **Very negative (<-0.05%)** = overleveraged shorts → pump incoming / bottom near

**Signals:**
- Flip from very positive to very negative = capitulation bottom
- Sustained negative after crash = shorts piling in (squeeze setup)

### 3. Long/Short Ratio (CROWD positioning)
**Tool:** https://www.coinglass.com/LongShortRatio

**What to look for:**
- **>60% longs** = crowded trade, dump likely
- **>60% shorts** = crowded trade, squeeze likely
- **50/50** = balanced, healthy
- **Whale vs retail divergence** = follow whales

**Signals:**
- Extreme ratios precede liquidation events
- Whales short while retail longs = top signal
- Whales long while retail shorts = bottom signal

### 4. Open Interest (HOW MUCH leverage)
**Tool:** https://www.coinglass.com/BitcoinOpenInterest

**What to look for:**
- **OI rising + price rising** = sustainable uptrend
- **OI rising + price falling** = more shorts entering
- **OI falling + price falling** = capitulation (longs closing)
- **OI falling + price rising** = short covering (explosive)
- **OI at ATH** = liquidation event incoming

**Signals:**
- Sharp OI drop during price dump = massive liquidations confirmed
- OI declining after crash = leverage flushed (market cleaner)

### 5. Exchange Flows (WHERE coins moving)
**Tool:** https://www.coinglass.com/Balance

**What to look for:**
- **Large inflows** (+10k+ BTC/day) = whales depositing to sell (bearish)
- **Large outflows** (-10k+ BTC/day) = whales withdrawing to hold (bullish)
- **Sudden spikes** = precede major moves

**Signals:**
- Whale wallets depositing 1000+ BTC → dump soon
- Sustained outflows = accumulation phase
- Exchange reserves dropping = long-term bullish

### 6. Fear & Greed Index (RETAIL sentiment)
**Tool:** https://alternative.me/crypto/fear-and-greed-index/

**What to look for:**
- **<25 Extreme Fear** = contrarian buy signal
- **25-45 Fear** = getting close to bottom
- **75+ Extreme Greed** = top warning
- **10-20** = capitulation bottoms (best entries)

**Signals:**
- Fear <20 after liquidation cascade = bottom confirmed
- Greed >80 with high OI = top signal

### 7. On-Chain Validation (WHALE activity)
**Tool:** https://intel.arkm.com (Arkham Intelligence)

**What to check:**
- **Exchange wallet holdings** (Coinbase, Binance, Kraken)
- **Whale wallet movements** (large holders)
- **Smart money activity** (successful trader wallets)

**How to extract:**
Use browser automation to navigate to entity pages and extract:
- Total portfolio value
- BTC/ETH holdings
- 24h change
- Historical trends (manual comparison)

**Key entities:**
- Coinbase: https://intel.arkm.com/explorer/entity/coinbase
- Binance: https://intel.arkm.com/explorer/entity/binance
- Kraken: https://intel.arkm.com/explorer/entity/kraken

**Signals:**
- **Holdings DECREASING** = coins leaving exchange → cold storage (accumulation) → Bullish
- **Holdings INCREASING** = coins flowing to exchange → preparing to sell (distribution) → Bearish
- **Cross-validate with Coinglass flows** - should match direction

**Example extraction:**
```
Coinbase: 990.292K BTC ($64.28B, -8.72%)
Binance: 629.19K BTC ($40.84B, -8.57%)
Trend: Stable holdings, slight inflows (matches Coinglass +13k BTC/24h)
Signal: Short-term bearish (selling pressure)
```

**See:** `scripts/arkham-extract.md` for extraction function

## The Complete Analysis Pattern

When user asks about market conditions, check all 6 systematically:

```markdown
### Current Market State

| Indicator | Reading | Signal |
|-----------|---------|--------|
| Liquidation Heatmap | [describe cleared/remaining zones] | [feast status] |
| Funding Rate | [%] | [long/short bias] |
| Long/Short Ratio | [ratio] | [crowd positioning] |
| Open Interest | [% change] | [leverage status] |
| Exchange Flows | [+/- BTC] | [whale activity] |
| Fear & Greed | [0-100] | [sentiment level] |

### What Happened
[Narrative of recent action]

### What's Next
[Scenario probabilities with reasoning]

### Action Plan
[Buy/sell/wait recommendations with levels]
```

## Buy Setup (Bottom Fishing)

**All must align:**
1. ✅ Liquidation heatmap: Price hit major yellow zone below
2. ✅ Funding rate: Deeply negative (<-0.05%)
3. ✅ Long/Short: >60% shorts
4. ✅ OI: Dropping (capitulation)
5. ✅ Exchange: Outflows (whales withdrawing)
6. ✅ Fear & Greed: <25 (extreme fear)

**= BUY SIGNAL**

## Sell Setup (Top Warning)

**Multiple indicators:**
1. ⚠️ Liquidation heatmap: Price near major yellow zone above
2. ⚠️ Funding rate: Very positive (>0.05%)
3. ⚠️ Long/Short: >65% longs
4. ⚠️ OI: At ATH (excessive leverage)
5. ⚠️ Exchange: Large inflows (whales depositing)
6. ⚠️ Fear & Greed: >75 (euphoria)

**= SELL/TAKE PROFIT**

## Short Squeeze Setup

**Pump incoming:**
1. 🚀 Liquidation heatmap: Thick yellow zones above (shorts)
2. 🚀 Funding: Negative (shorts paying longs)
3. 🚀 Long/Short: >60% shorts
4. 🚀 OI: Rising while price falling
5. 🚀 Whales accumulating during dip

**= LONG (ride the squeeze)**

## Liquidation Cascade Pattern

**The two-phase trap:**
1. **Phase 1:** Dump from high → liquidate early longs
2. **Phase 2:** Bounce (bull trap) → new longs enter
3. **Phase 3:** Bigger dump → liquidate everyone
4. **Phase 4:** Break below Phase 1 low → max pain

**Recognition:**
- Each dump goes BELOW previous low
- Biggest volume on down moves (forced selling)
- Weak recovery attempts (low volume bounces)
- Funding flips from positive → negative

**What whales do:**
- Sell into Phase 1 pump
- Let market bounce
- Dump Phase 3 harder
- Buy back cheaper from liquidations

## Key Lessons

1. **Leverage is not demand** - It's future supply with a price trigger
2. **Overleveraged longs = cheap coins** - When they liquidate, whales buy
3. **Yellow zones = money** - Liquidation clusters are whale feeding grounds
4. **Contrarian wins** - When everyone's scared (Fear <20), that's the entry
5. **Crowd is exit liquidity** - When >60% positioned one way, fade it
6. **OI at ATH = danger** - Excessive leverage precedes crashes
7. **Funding extremes = reversals** - Very positive/negative doesn't last

## Common Patterns

**The Flush:**
- OI builds at local high
- Funding very positive (>0.05%)
- One red candle triggers cascade
- OI drops 10-20%
- Whales buy the panic

**The Chop:**
- Balanced funding (near 0%)
- 50/50 long/short ratio
- Low OI changes
- Waiting for catalyst
- Range-bound price action

**The Squeeze:**
- Funding negative after dump
- Shorts pile in
- Sudden pump breaks resistance
- Shorts liquidate (forced buying)
- Momentum accelerates

**The Distribution:**
- Greed >75
- Longs >65%
- Exchange inflows spike
- Price pumps on decreasing volume
- Whales selling to retail

## Quick Reference

**Bottom signals:**
- Fear <20 ✅
- Funding <-0.05% ✅
- OI dropped 15%+ ✅
- Shorts >60% ✅
- Exchange outflows ✅
- Whale wallets accumulating ✅

**Top signals:**
- Greed >75 ⚠️
- Funding >0.05% ⚠️
- OI at ATH ⚠️
- Longs >65% ⚠️
- Exchange inflows ⚠️
- Whale wallets distributing ⚠️

**Neutral (wait):**
- Fear 30-70
- Funding -0.01% to 0.01%
- OI stable
- 50/50 ratio
- Minimal flows

## Workflow

When user asks about market state:

1. **Open liquidation heatmap** → assess leverage landscape
2. **Check funding rates** → identify bias
3. **Review long/short ratio** → crowd positioning
4. **Analyze OI changes** → leverage flush status
5. **Check exchange flows** → whale activity (Coinglass)
6. **Read Fear & Greed** → sentiment extreme?
7. **Validate with on-chain** → whale wallet holdings (Arkham)
8. **Synthesize all 7** → complete picture
9. **Present scenarios** → what's next (probabilities)
10. **Give action plan** → buy/sell/wait levels

## Advanced: Additional On-Chain Metrics

If user wants even deeper analysis, can add:
- **MVRV ratio** (>3.5 overheated, <1.0 undervalued) - LookIntoBitcoin
- **SOPR** (>1 selling at profit, <1 selling at loss) - Glassnode/LookIntoBitcoin
- **Rainbow Chart** - Market cycle position - LookIntoBitcoin
- **Specific whale wallets** - Track successful traders - Arkham
- **Options max pain** (Deribit data)

But the 6 core indicators cover 90% of what matters.

## Remember

**Smart money playbook:**
1. See where leverage sits (heatmap)
2. Wait for overleverage (funding extremes)
3. Trigger liquidations (dump/pump)
4. Buy the cascade (accumulate cheap)
5. Wait for retail (sentiment extremes)
6. Distribute to FOMO (sell the pump)

**Your edge:** See the game before it plays out. The indicators show the setup before the move happens.

---

*The market is a liquidation engine. This framework helps you see who's about to get liquidated next.*
