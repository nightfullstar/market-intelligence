#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function testCoinGlass() {
  console.log('🚀 Testing CoinGlass page structure...\n');
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  // Test liquidation heatmap first
  console.log('📊 Loading Liquidation Heatmap...');
  await page.goto('https://www.coinglass.com/pro/futures/LiquidationHeatMap', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  
  // Wait for dynamic content
  await page.waitForTimeout(3000);
  
  // Take screenshot for inspection
  await page.screenshot({ path: '/tmp/coinglass-heatmap.png', fullPage: true });
  console.log('📸 Screenshot saved to /tmp/coinglass-heatmap.png');
  
  // Extract page structure
  const title = await page.title();
  console.log(`\n📄 Page title: ${title}`);
  
  // Look for key elements
  const selectors = [
    'canvas',
    '[class*="chart"]',
    '[class*="liquidation"]',
    '[id*="chart"]',
    'table',
    '[class*="data"]'
  ];
  
  console.log('\n🔍 Looking for data elements...');
  for (const selector of selectors) {
    const count = await page.locator(selector).count();
    if (count > 0) {
      console.log(`  ✅ Found ${count} elements matching: ${selector}`);
    }
  }
  
  // Get all text content to see what's available
  const bodyText = await page.locator('body').textContent();
  const lines = bodyText?.split('\n').filter(l => l.trim()).slice(0, 50) || [];
  
  console.log('\n📝 First 50 lines of text content:');
  lines.forEach((line, i) => {
    console.log(`  ${i + 1}. ${line.trim().substring(0, 100)}`);
  });
  
  await browser.close();
  console.log('\n✅ Test complete');
}

testCoinGlass().catch(console.error);
