#!/usr/bin/env tsx

import { chromium } from 'playwright';
import * as fs from 'fs';

/**
 * Debug script to inspect page structure and find correct selectors
 */

async function debugPage(url: string, name: string) {
  console.log(`\n🔍 Debugging: ${name}`);
  console.log(`   URL: ${url}\n`);
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(4000);
  
  // Take screenshot
  const screenshotPath = `/tmp/coinglass-${name}.png`;
  await page.screenshot({ path: screenshotPath, fullPage: false });
  console.log(`📸 Screenshot: ${screenshotPath}`);
  
  // Get all visible text with structure
  const structure = await page.evaluate(() => {
    const result: any = {
      title: document.title,
      h1: Array.from(document.querySelectorAll('h1')).map(el => el.textContent?.trim()),
      h2: Array.from(document.querySelectorAll('h2')).map(el => el.textContent?.trim()),
      numbers: [],
      dataAttributes: []
    };
    
    // Find all elements with numbers
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null
    );
    
    let node;
    while (node = walker.nextNode()) {
      const text = node.textContent?.trim() || '';
      
      // Look for currency amounts, percentages, large numbers
      if (text.match(/\$[\d,]+/) || text.match(/[\d,]+\.\d+%/) || text.match(/[\d,]+/)) {
        const parent = (node.parentElement as HTMLElement);
        
        result.numbers.push({
          text: text,
          tag: parent?.tagName || '',
          class: parent?.className || '',
          id: parent?.id || '',
          dataAttrs: Array.from(parent?.attributes || [])
            .filter(attr => attr.name.startsWith('data-'))
            .map(attr => `${attr.name}="${attr.value}"`)
        });
      }
    }
    
    // Find elements with data-* attributes
    document.querySelectorAll('[data-testid], [data-value], [data-price], [data-rate]').forEach(el => {
      result.dataAttributes.push({
        tag: el.tagName,
        attrs: Array.from(el.attributes).map(attr => `${attr.name}="${attr.value}"`),
        text: el.textContent?.trim().substring(0, 100)
      });
    });
    
    return result;
  });
  
  // Save structure to file
  const structurePath = `/tmp/coinglass-${name}-structure.json`;
  fs.writeFileSync(structurePath, JSON.stringify(structure, null, 2));
  console.log(`📄 Structure: ${structurePath}`);
  
  // Print key findings
  console.log(`\n📊 Found ${structure.numbers.length} elements with numbers`);
  console.log('   First 20 number elements:');
  structure.numbers.slice(0, 20).forEach((item: any, i: number) => {
    console.log(`   ${i + 1}. "${item.text}" [${item.tag}${item.class ? '.' + item.class.split(' ')[0] : ''}]`);
  });
  
  if (structure.dataAttributes.length > 0) {
    console.log(`\n🏷️  Found ${structure.dataAttributes.length} elements with data attributes`);
    structure.dataAttributes.slice(0, 10).forEach((item: any, i: number) => {
      console.log(`   ${i + 1}. ${item.tag} ${item.attrs.join(' ')}`);
      if (item.text) console.log(`      Text: "${item.text}"`);
    });
  }
  
  await browser.close();
}

async function debugAllPages() {
  console.log('🚀 Starting comprehensive page debugging...\n');
  console.log('=' .repeat(80));
  
  const pages = [
    { url: 'https://www.coinglass.com/LiquidationData', name: 'liquidations' },
    { url: 'https://www.coinglass.com/FundingRate', name: 'funding' },
    { url: 'https://www.coinglass.com/LongShortRatio', name: 'longshortratio' },
    { url: 'https://www.coinglass.com/BitcoinOpenInterest', name: 'openinterest' },
    { url: 'https://www.coinglass.com/Balance', name: 'balance' }
  ];
  
  for (const page of pages) {
    try {
      await debugPage(page.url, page.name);
      console.log('=' .repeat(80));
    } catch (error: any) {
      console.error(`❌ Error debugging ${page.name}:`, error.message);
    }
  }
  
  console.log('\n✅ Debug complete. Check /tmp/coinglass-*.png and /tmp/coinglass-*-structure.json');
}

debugAllPages().catch(console.error);
