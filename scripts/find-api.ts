#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function findCoinGlassAPIs() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const apiCalls = new Set<string>();
  
  // Track all network requests
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('coinglass') && (
      url.includes('/api/') || 
      url.includes('/v1/') ||
      url.includes('/v2/') ||
      url.includes('.json')
    )) {
      apiCalls.add(url);
    }
  });
  
  console.log('🔍 Discovering CoinGlass API endpoints...\n');
  
  const urls = [
    'https://www.coinglass.com/pro/futures/LiquidationHeatMap',
    'https://www.coinglass.com/FundingRate',
    'https://www.coinglass.com/LongShortRatio',
    'https://www.coinglass.com/BitcoinOpenInterest',
    'https://www.coinglass.com/Balance'
  ];
  
  for (const url of urls) {
    console.log(`📊 Loading: ${url}`);
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(3000);
    console.log(`   ✅ Loaded\n`);
  }
  
  console.log(`\n✨ Found ${apiCalls.size} unique API endpoints:\n`);
  
  Array.from(apiCalls).sort().forEach((url, i) => {
    console.log(`${i + 1}. ${url}`);
  });
  
  await browser.close();
}

findCoinGlassAPIs().catch(console.error);
