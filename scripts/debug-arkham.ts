#!/usr/bin/env tsx

import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';
import * as fs from 'fs';

chromium.use(stealth());

async function debugArkhamPage() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled']
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 }
  });
  
  const page = await context.newPage();
  
  console.log('🔍 Loading Arkham Coinbase page...');
  
  await page.goto('https://intel.arkm.com/explorer/entity/coinbase', {
    waitUntil: 'domcontentloaded',
    timeout: 45000
  });
  
  await page.waitForTimeout(4000);
  
  // Get page structure (skip screenshot - times out)
  const structure = await page.evaluate(() => {
    const result: any = {
      title: document.title,
      url: window.location.href,
      allText: [],
      numberElements: [],
      btcElements: []
    };
    
    // Get all text content
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null
    );
    
    let node;
    const seenTexts = new Set();
    
    while (node = walker.nextNode()) {
      const text = (node.textContent || '').trim();
      if (text && text.length > 1 && text.length < 200 && !seenTexts.has(text)) {
        seenTexts.add(text);
        
        // Check if contains BTC
        if (text.match(/BTC/i)) {
          result.btcElements.push({
            text: text,
            parent: (node.parentElement as HTMLElement)?.tagName || '',
            class: (node.parentElement as HTMLElement)?.className || ''
          });
        }
        
        // Check if looks like a number
        if (text.match(/^[\d,]+\.?\d*\s*[KMB]?$/)) {
          result.numberElements.push({
            text: text,
            parent: (node.parentElement as HTMLElement)?.tagName || '',
            class: (node.parentElement as HTMLElement)?.className || ''
          });
        }
      }
    }
    
    return result;
  });
  
  await browser.close();
  
  console.log(`\n📄 Page Title: ${structure.title}`);
  console.log(`🔗 URL: ${structure.url}\n`);
  
  console.log('🔢 Elements mentioning BTC:');
  structure.btcElements.slice(0, 20).forEach((el: any, i: number) => {
    console.log(`  ${i + 1}. "${el.text}" [${el.parent}.${el.class.split(' ')[0]}]`);
  });
  
  console.log('\n💰 Number-like elements:');
  structure.numberElements.slice(0, 30).forEach((el: any, i: number) => {
    console.log(`  ${i + 1}. "${el.text}" [${el.parent}.${el.class.split(' ')[0]}]`);
  });
  
  // Save full structure
  fs.writeFileSync('/tmp/arkham-structure.json', JSON.stringify(structure, null, 2));
  console.log('\n📋 Full structure saved to: /tmp/arkham-structure.json');
}

debugArkhamPage().catch(console.error);
