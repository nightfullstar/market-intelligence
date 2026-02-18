#!/usr/bin/env tsx

import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';

chromium.use(stealth());

async function scrapeArkhamEntity(url: string, name: string) {
  console.log(`📊 Scraping Arkham: ${name}...`);
  
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox']
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 }
  });
  
  const page = await context.newPage();
  
  try {
    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    
    // Wait for content to load (dynamic JS)
    console.log('   Waiting for content to load...');
    await page.waitForTimeout(8000); // Give it time to fetch API data
    
    // Extract all visible text
    const pageData = await page.evaluate(() => {
      const allText = document.body.textContent || '';
      
      // Look for portfolio value patterns ($XX.XXB format)
      const valueMatches = allText.match(/\$\s*([\d,]+\.?\d*)\s*([BMK])/gi) || [];
      
      // Look for BTC amounts with proper context
      // Pattern: number followed by "BTC" (like "794.21K BTC")
      const btcMatches = allText.match(/([\d,]+\.?\d*)\s*([KM])?\s*BTC/gi) || [];
      
      // Look for percentage changes
      const changeMatches = allText.match(/([+-]?\d+\.?\d*)%/g) || [];
      
      return {
        allText: allText.substring(0, 5000), // First 5000 chars for debugging
        valueMatches: valueMatches.slice(0, 10),
        btcMatches: btcMatches.slice(0, 10),
        changeMatches: changeMatches.slice(0, 20)
      };
    });
    
    await browser.close();
    
    console.log(`   Portfolio values found: ${pageData.valueMatches.join(', ')}`);
    console.log(`   BTC amounts found: ${pageData.btcMatches.join(', ')}`);
    console.log(`   Changes found: ${pageData.changeMatches.join(', ')}`);
    
    // Parse BTC holdings (look for format like "794.21K BTC")
    let btcHoldings = 0;
    for (const match of pageData.btcMatches) {
      const parsed = match.match(/([\d,]+\.?\d*)\s*([KM])?\s*BTC/i);
      if (parsed) {
        let value = parseFloat(parsed[1].replace(/,/g, ''));
        const suffix = parsed[2]?.toUpperCase();
        
        if (suffix === 'K') value *= 1000;
        else if (suffix === 'M') value *= 1000000;
        
        // Reasonable range for exchange holdings: 100K - 2M BTC
        if (value > 100000 && value < 2000000) {
          btcHoldings = value;
          break;
        }
      }
    }
    
    // Parse portfolio value
    let portfolioValue = 0;
    for (const match of pageData.valueMatches) {
      const parsed = match.match(/\$\s*([\d,]+\.?\d*)\s*([BMK])/i);
      if (parsed) {
        let value = parseFloat(parsed[1].replace(/,/g, ''));
        const suffix = parsed[2].toUpperCase();
        
        if (suffix === 'B') value *= 1000000000;
        else if (suffix === 'M') value *= 1000000;
        else if (suffix === 'K') value *= 1000;
        
        // Take the first large value (>$1B)
        if (value > 1000000000) {
          portfolioValue = value;
          break;
        }
      }
    }
    
    // Parse 24h change (first valid percentage)
    let change24h = 0;
    for (const match of pageData.changeMatches) {
      const value = parseFloat(match.replace('%', ''));
      if (!isNaN(value) && Math.abs(value) < 50) { // Reasonable change range
        change24h = value;
        break;
      }
    }
    
    console.log(`   ✅ Extracted: ${btcHoldings.toLocaleString()} BTC, $${(portfolioValue/1e9).toFixed(2)}B, ${change24h > 0 ? '+' : ''}${change24h}%\n`);
    
    return {
      name,
      btcHoldings,
      portfolioValue,
      change24h,
      url
    };
    
  } catch (error: any) {
    await browser.close();
    console.error(`   ❌ Error: ${error.message}\n`);
    return {
      name,
      btcHoldings: 0,
      portfolioValue: 0,
      change24h: 0,
      url
    };
  }
}

async function scrapeTopExchanges() {
  console.log('🏦 Scraping Arkham Intelligence (Stealth + Fixed Parsing)\n');
  
  const exchanges = [
    { name: 'Coinbase', url: 'https://intel.arkm.com/explorer/entity/coinbase' }
  ];
  
  const results = [];
  
  for (const exchange of exchanges) {
    const data = await scrapeArkhamEntity(exchange.url, exchange.name);
    results.push(data);
  }
  
  console.log('=' .repeat(80));
  console.log('📊 Results:\n');
  console.log(JSON.stringify(results, null, 2));
  
  return results;
}

scrapeTopExchanges().catch(console.error);
