#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function testExtraction() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto('https://www.coinglass.com/FundingRate', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(4000);
  
  const data = await page.evaluate(() => {
    const numbers = Array.from(document.querySelectorAll('[class*="Number"]'));
    
    const allValues = numbers.map((el, idx) => {
      const text = el.textContent || '';
      const raw = parseFloat(text.replace(/,/g, ''));
      return {
        index: idx,
        text: text,
        parsed: raw,
        isLarge: raw > 1000000000
      };
    });
    
    return allValues.slice(0, 20);
  });
  
  console.log('All Number elements (first 20):');
  data.forEach(d => {
    console.log(`  [${d.index}] "${d.text}" → ${d.parsed} ${d.isLarge ? '🔥 LARGE' : ''}`);
  });
  
  const large = data.filter(d => d.isLarge);
  console.log(`\n✅ Found ${large.length} large numbers (> 1B):`);
  large.forEach(d => {
    console.log(`  "${d.text}" → $${d.parsed.toLocaleString()}`);
  });
  
  await browser.close();
}

testExtraction().catch(console.error);
