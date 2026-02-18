#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function debugBalancePage() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('🔍 Loading CoinGlass Balance page...\n');
  
  await page.goto('https://www.coinglass.com/Balance', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(4000);
  
  // Take screenshot
  await page.screenshot({ path: '/tmp/coinglass-balance.png', fullPage: false });
  console.log('📸 Screenshot: /tmp/coinglass-balance.png\n');
  
  // Extract all text with numbers
  const data = await page.evaluate(() => {
    const allText = document.body.textContent || '';
    
    // Look for large numbers that could be BTC amounts
    const numberMatches = allText.match(/[\d,]+\.[\d]+/g) || [];
    
    // Look for table structure
    const tables = document.querySelectorAll('table, .ant-table');
    const tableInfo: any[] = [];
    
    tables.forEach((table, idx) => {
      const rows = table.querySelectorAll('tr');
      const rowData: string[] = [];
      
      rows.forEach(row => {
        const cells = Array.from(row.querySelectorAll('td, th'));
        if (cells.length > 0) {
          const text = cells.map(c => c.textContent?.trim()).join(' | ');
          if (text.length < 500) rowData.push(text);
        }
      });
      
      if (rowData.length > 0) {
        tableInfo.push({
          index: idx,
          rows: rowData.slice(0, 10) // First 10 rows
        });
      }
    });
    
    return {
      numberMatches: numberMatches.slice(0, 30),
      tableCount: tables.length,
      tables: tableInfo
    };
  });
  
  await browser.close();
  
  console.log(`📊 Found ${data.tableCount} tables\n`);
  
  console.log('🔢 Number-like values found:');
  data.numberMatches.forEach((num, i) => {
    console.log(`  ${i + 1}. ${num}`);
  });
  
  console.log('\n📋 Table structures:\n');
  data.tables.forEach((table: any) => {
    console.log(`Table ${table.index + 1}:`);
    table.rows.forEach((row: string, i: number) => {
      console.log(`  ${i + 1}. ${row}`);
    });
    console.log('');
  });
  
  return data;
}

debugBalancePage().catch(console.error);
