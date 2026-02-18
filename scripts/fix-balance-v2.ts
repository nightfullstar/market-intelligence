#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function testBalanceExtraction() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('🏦 Testing Balance page extraction (v2)...\n');
  
  await page.goto('https://www.coinglass.com/Balance', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const data = await page.evaluate(() => {
    // Get all div.Number elements (these have the changes)
    const numberElements = Array.from(document.querySelectorAll('[class*="Number"]'));
    
    const results: any = {
      allNumbers: [],
      total: 0
    };
    
    numberElements.forEach(el => {
      const text = (el.textContent || '').trim();
      const className = (el as HTMLElement).className || '';
      
      // Parse number
      const cleaned = text.replace(/[$,]/g, '');
      const value = parseFloat(cleaned);
      
      if (!isNaN(value) && value > 0) {
        results.allNumbers.push({
          text,
          value,
          class: className,
          isLarge: value > 100000,
          hasColor: className.includes('rise') || className.includes('fall')
        });
      }
    });
    
    // Also search for large numbers in plain divs (total BTC)
    const allDivs = Array.from(document.querySelectorAll('div'));
    allDivs.forEach(div => {
      const text = (div.textContent || '').trim();
      
      // Match pattern like 794,212.86
      if (/^[\d,]+\.[\d]{2}$/.test(text)) {
        const value = parseFloat(text.replace(/,/g, ''));
        if (value > 700000 && value < 900000) {
          results.total = value;
        }
      }
    });
    
    return results;
  });
  
  await browser.close();
  
  console.log('📊 All Number elements found:');
  data.allNumbers.slice(0, 30).forEach((item: any, i: number) => {
    console.log(`  ${i + 1}. ${item.text} (${item.value.toLocaleString()}) ${item.isLarge ? '🔥 LARGE' : ''} ${item.hasColor ? '📈 COLOR' : ''}`);
  });
  
  console.log(`\n💰 Total BTC found: ${data.total.toLocaleString()}`);
  
  // Extract changes (look for small numbers with color, typically 1000-2000 range for 24h change)
  const coloredNumbers = data.allNumbers.filter((item: any) => item.hasColor && item.value > 100 && item.value < 10000);
  
  console.log('\n✅ Extracted values:');
  console.log(`  Total BTC: ${data.total.toLocaleString()}`);
  console.log(`  Potential changes: ${coloredNumbers.map((item: any) => item.text).join(', ')}`);
  
  return data;
}

testBalanceExtraction().catch(console.error);
