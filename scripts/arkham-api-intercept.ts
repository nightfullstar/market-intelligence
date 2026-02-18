#!/usr/bin/env tsx

import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';

chromium.use(stealth());

async function interceptArkhamAPI() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled']
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 }
  });
  
  const page = await context.newPage();
  
  const apiCalls: any[] = [];
  
  // Intercept all API responses
  page.on('response', async (response) => {
    const url = response.url();
    
    // Look for Arkham API calls
    if (url.includes('arkm.com') && url.includes('/api/')) {
      try {
        const contentType = response.headers()['content-type'] || '';
        if (contentType.includes('json')) {
          const data = await response.json();
          
          apiCalls.push({
            url,
            status: response.status(),
            data
          });
          
          console.log(`\n📡 API Call: ${url}`);
          console.log(`   Status: ${response.status()}`);
          console.log(`   Data: ${JSON.stringify(data).substring(0, 300)}...`);
        }
      } catch (e) {
        // Not JSON or error
      }
    }
  });
  
  console.log('🔍 Loading Arkham Coinbase page with API interception...\n');
  
  await page.goto('https://intel.arkm.com/explorer/entity/coinbase', {
    waitUntil: 'networkidle',
    timeout: 45000
  });
  
  await page.waitForTimeout(2000);
  
  await browser.close();
  
  console.log(`\n\n✅ Captured ${apiCalls.length} API calls`);
  
  if (apiCalls.length > 0) {
    console.log('\n📋 API Call Summary:\n');
    apiCalls.forEach((call, i) => {
      console.log(`${i + 1}. ${call.url}`);
      console.log(`   Status: ${call.status}`);
      console.log(`   Data keys: ${Object.keys(call.data).join(', ')}`);
      console.log('');
    });
  }
  
  return apiCalls;
}

interceptArkhamAPI().catch(console.error);
