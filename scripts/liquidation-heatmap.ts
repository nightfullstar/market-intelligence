#!/usr/bin/env tsx

import { chromium } from 'playwright';
import * as fs from 'fs';

async function scrapeLiquidationHeatmap() {
  console.log('🔥 Analyzing Liquidation Heatmap\n');
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  await page.goto('https://www.coinglass.com/pro/futures/LiquidationHeatMap', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(5000); // Extra time for chart rendering
  
  // Take screenshot for analysis
  const screenshotPath = '/tmp/liquidation-heatmap.png';
  await page.screenshot({ 
    path: screenshotPath, 
    fullPage: false,
    clip: { x: 0, y: 0, width: 1280, height: 800 }
  });
  
  console.log(`📸 Screenshot saved: ${screenshotPath}`);
  
  // Extract current price and visible price levels
  const data = await page.evaluate(() => {
    const text = document.body.textContent || '';
    
    // Extract current BTC price
    const priceMatch = text.match(/\$\s*([\d,]+\.?\d*)/);
    const currentPrice = priceMatch ? parseFloat(priceMatch[1].replace(/,/g, '')) : 0;
    
    // Look for liquidation amounts mentioned
    const liqAmounts = [];
    const liqMatches = text.matchAll(/\$\s*([\d,]+\.?\d*)\s*([BMK])/gi);
    
    for (const match of liqMatches) {
      const value = parseFloat(match[1].replace(/,/g, ''));
      const suffix = match[2].toUpperCase();
      
      let amount = value;
      if (suffix === 'B') amount *= 1000000000;
      else if (suffix === 'M') amount *= 1000000;
      else if (suffix === 'K') amount *= 1000;
      
      if (amount > 1000000) liqAmounts.push(amount);
    }
    
    return {
      currentPrice,
      liqAmounts: liqAmounts.slice(0, 10)
    };
  });
  
  await browser.close();
  
  console.log(`\n📊 Current BTC Price: $${data.currentPrice.toLocaleString()}`);
  console.log(`\n🎯 Liquidation Analysis:\n`);
  
  console.log('⚠️  VISUAL ANALYSIS REQUIRED');
  console.log('   The liquidation heatmap is a canvas-based visualization.');
  console.log('   Key zones to check manually:\n');
  
  console.log('   🔴 Above current price (SHORT liquidations):');
  console.log('      Look for yellow/green zones = shorts will be liquidated there');
  console.log('      Thick zones = short squeeze potential\n');
  
  console.log('   🟢 Below current price (LONG liquidations):');
  console.log('      Look for yellow/green zones = longs will be liquidated there');
  console.log('      Thick zones = dump targets (whales hunt these levels)\n');
  
  console.log('   💡 How to read it:');
  console.log('      - Brighter color = more liquidations');
  console.log('      - Cleared zones = leverage already flushed (safer)');
  console.log('      - Price tends to move toward bright zones\n');
  
  console.log(`📸 View the heatmap screenshot: ${screenshotPath}`);
  console.log('   Or visit: https://www.coinglass.com/pro/futures/LiquidationHeatMap\n');
  
  // Return structured data
  const result = {
    timestamp: new Date().toISOString(),
    currentPrice: data.currentPrice,
    screenshotPath: screenshotPath,
    url: 'https://www.coinglass.com/pro/futures/LiquidationHeatMap',
    note: 'Canvas-based chart requires manual visual analysis',
    guidance: {
      above: 'Check for yellow zones above price (short liquidation targets)',
      below: 'Check for yellow zones below price (long liquidation targets)',
      thickness: 'Thicker zones = more leverage = bigger move when cleared'
    }
  };
  
  console.log('=' .repeat(80));
  console.log('\n📄 Raw JSON Data:\n');
  console.log(JSON.stringify(result, null, 2));
  
  return result;
}

if (require.main === module) {
  scrapeLiquidationHeatmap().catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
}

export { scrapeLiquidationHeatmap };
