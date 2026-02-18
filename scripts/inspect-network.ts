#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function inspectCoinGlassNetwork() {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  const apiCalls: any[] = [];
  
  // Intercept all API requests
  page.on('response', async (response) => {
    const url = response.url();
    
    // Look for API endpoints
    if (url.includes('/api/') || url.includes('.json') || url.includes('/v1/')) {
      try {
        const contentType = response.headers()['content-type'] || '';
        if (contentType.includes('json')) {
          const data = await response.json();
          apiCalls.push({
            url,
            status: response.status(),
            data: JSON.stringify(data).substring(0, 500) // First 500 chars
          });
          
          console.log(`\n📡 API Call: ${url}`);
          console.log(`   Status: ${response.status()}`);
          console.log(`   Data preview: ${JSON.stringify(data).substring(0, 200)}...`);
        }
      } catch (e) {
        // Not JSON or error parsing
      }
    }
  });
  
  console.log('🚀 Loading CoinGlass liquidation heatmap...\n');
  
  await page.goto('https://www.coinglass.com/pro/futures/LiquidationHeatMap', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  
  // Wait for all API calls to complete
  await page.waitForTimeout(5000);
  
  console.log(`\n\n✅ Found ${apiCalls.length} API calls`);
  console.log('\n📋 Full API call list:');
  apiCalls.forEach((call, i) => {
    console.log(`\n${i + 1}. ${call.url}`);
    console.log(`   Status: ${call.status}`);
    console.log(`   Data: ${call.data}`);
  });
  
  // Keep browser open for manual inspection
  console.log('\n⏸️  Browser kept open for manual inspection...');
  console.log('   Press Ctrl+C to close');
  
  await new Promise(() => {}); // Keep alive
}

inspectCoinGlassNetwork().catch(console.error);
