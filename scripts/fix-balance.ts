#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function testBalanceExtraction() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('🏦 Testing Balance page extraction...\n');
  
  await page.goto('https://www.coinglass.com/Balance', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const data = await page.evaluate(() => {
    // Strategy: Find all div.Number elements and look for the pattern
    // Total BTC is a large number (700k-900k range)
    // Changes are div.Number with rise-color or fall-color
    
    const numberDivs = Array.from(document.querySelectorAll('div'));
    const results: any = {
      largeNumbers: [],
      numbersWithColor: []
    };
    
    numberDivs.forEach(div => {
      const text = div.textContent?.trim() || '';
      const className = div.className || '';
      
      // Check if it contains a number with comma (like 794,212.86)
      if (/^[\d,]+\.[\d]+$/.test(text)) {
        const value = parseFloat(text.replace(/,/g, ''));
        
        if (!isNaN(value)) {
          const item = {
            text,
            value,
            class: className,
            hasColor: className.includes('rise-color') || className.includes('fall-color')
          };
          
          // Large numbers (likely total BTC)
          if (value > 100000) {
            results.largeNumbers.push(item);
          }
          
          // Numbers with color class (likely changes)
          if (item.hasColor) {
            results.numbersWithColor.push(item);
          }
        }
      }
    });
    
    return results;
  });
  
  await browser.close();
  
  console.log('📊 Large numbers (likely total BTC):');
  data.largeNumbers.forEach((item: any) => {
    console.log(`  ${item.text} (${item.value.toLocaleString()}) - ${item.class || 'no class'}`);
  });
  
  console.log('\n📈 Numbers with rise/fall color (likely changes):');
  data.numbersWithColor.forEach((item: any) => {
    console.log(`  ${item.text} (${item.value.toLocaleString()}) - ${item.class}`);
  });
  
  // Extract the values
  const total = data.largeNumbers[0]?.value || 0;
  const changes = data.numbersWithColor.map((item: any) => item.value).slice(0, 3);
  
  console.log('\n✅ Extracted values:');
  console.log(`  Total BTC: ${total.toLocaleString()}`);
  console.log(`  24h Change: ${changes[0]?.toLocaleString() || 0}`);
  console.log(`  7d Change: ${changes[1]?.toLocaleString() || 0}`);
  console.log(`  30d Change: ${changes[2]?.toLocaleString() || 0}`);
  
  return { total, changes };
}

testBalanceExtraction().catch(console.error);
