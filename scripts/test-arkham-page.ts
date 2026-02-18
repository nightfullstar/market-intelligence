#!/usr/bin/env tsx

import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';

chromium.use(stealth());

async function inspectArkhamPage() {
  const browser = await chromium.launch({
    headless: false,
    args: ['--disable-blink-features=AutomationControlled']
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 }
  });
  
  const page = await context.newPage();
  
  await page.goto('https://intel.arkm.com/explorer/entity/coinbase', {
    waitUntil: 'domcontentloaded',
    timeout: 45000
  });
  
  await page.waitForTimeout(3000);
  
  // Extract all text that mentions BTC
  const btcData = await page.evaluate(() => {
    const text = document.body.textContent || '';
    const lines = text.split('\n').filter(l => l.includes('BTC') && l.trim().length < 100);
    
    return lines.slice(0, 20);
  });
  
  console.log('Lines mentioning BTC:');
  btcData.forEach((line, i) => {
    console.log(`  ${i + 1}. ${line.trim()}`);
  });
  
  // Keep browser open for inspection
  console.log('\n✋ Browser kept open. Check the page manually.');
  console.log('   Look for the actual BTC holdings number.');
  console.log('   Press Ctrl+C to close.');
  
  await new Promise(() => {}); // Keep alive
}

inspectArkhamPage().catch(console.error);
