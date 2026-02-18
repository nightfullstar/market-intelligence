#!/bin/bash
# Complete Market Intelligence Analysis
# Runs all available scrapers

cd "$(dirname "$0")"

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║          MARKET INTELLIGENCE - FULL ANALYSIS                  ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

echo "🔍 Running CoinGlass data collection..."
npx tsx market-intelligence.ts
echo ""

echo "─────────────────────────────────────────────────────────────────"
echo ""

echo "🔥 Analyzing Liquidation Heatmap..."
npx tsx liquidation-heatmap.ts
echo ""

echo "─────────────────────────────────────────────────────────────────"
echo ""

echo "🏦 Scraping Arkham Intelligence (stealth mode)..."
timeout 120s npx tsx arkham-stealth.ts || echo "⚠️  Arkham timed out (Cloudflare protection). Check manually at https://intel.arkm.com"
echo ""

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║                    ANALYSIS COMPLETE                          ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
