#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function discoverAPIs() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  const apiEndpoints = new Map<string, any>();
  
  // Enable CDP session for network monitoring
  const client = await context.newCDPSession(page);
  await client.send('Network.enable');
  
  client.on('Network.responseReceived', async (params) => {
    const url = params.response.url;
    
    // Filter for API calls
    if (url.includes('coinglass') && (
      url.includes('/api') ||
      url.includes('/futureData') ||
      url.includes('/indicator') ||
      url.includes('liquidation') ||
      url.match(/\/v\d+\//)
    )) {
      console.log(`📡 ${params.response.status} ${url}`);
      
      try {
        const response = await client.send('Network.getResponseBody', {
          requestId: params.requestId
        });
        
        apiEndpoints.set(url, {
          status: params.response.status,
          mimeType: params.response.mimeType,
          body: response.body.substring(0, 300)
        });
      } catch (e) {
        // Body not available
      }
    }
  });
  
  console.log('🔍 Loading CoinGlass Liquidation Heatmap...\n');
  
  await page.goto('https://www.coinglass.com/pro/futures/LiquidationHeatMap', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  
  await page.waitForTimeout(5000);
  
  console.log(`\n✅ Discovered ${apiEndpoints.size} API endpoints\n`);
  
  for (const [url, data] of apiEndpoints) {
    console.log(`\n📋 ${url}`);
    console.log(`   Status: ${data.status}`);
    console.log(`   Type: ${data.mimeType}`);
    console.log(`   Preview: ${data.body}...`);
  }
  
  await browser.close();
}

discoverAPIs().catch(console.error);
