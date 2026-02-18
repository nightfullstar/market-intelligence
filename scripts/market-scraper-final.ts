#!/usr/bin/env tsx

import { chromium } from 'playwright';

async function scrapeMarketData() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('📊 Scraping CoinGlass market data...\n');
  
  // 1. Funding Rates page
  console.log('💰 Loading Funding Rates page...');
  await page.goto('https://www.coinglass.com/FundingRate', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(4000);
  
  // Extract using class selector with attribute
  const topStats = await page.evaluate(() => {
    const numbers = Array.from(document.querySelectorAll('[class*="Number"]'));
    const values = numbers.slice(0, 6).map(el => {
      const text = el.textContent?.replace(/,/g, '') || '0';
      return parseFloat(text);
    }).filter(n => !isNaN(n));
    
    return {
      volume: values[0] || 0,
      volumeChange: values[1] || 0,
      openInterest: values[2] || 0,
      oiChange: values[3] || 0,
      liquidations: values[4] || 0,
      liqChange: values[5] || 0
    };
  });
  
  const lsRatio = await page.evaluate(() => {
    const ratios = Array.from(document.querySelectorAll('[class*="base-color"]'));
    return {
      longs: parseFloat(ratios[0]?.textContent || '0'),
      shorts: parseFloat(ratios[1]?.textContent || '0')
    };
  });
  
  const fundingData = await page.evaluate(() => {
    const rates = Array.from(document.querySelectorAll('[class*="shortstylefr"]'))
      .slice(0, 10)
      .map(el => parseFloat(el.textContent?.replace('%', '') || '0'))
      .filter(r => !isNaN(r) && r !== 0);
    
    const avg = rates.length > 0 
      ? rates.reduce((a, b) => a + b, 0) / rates.length 
      : 0;
    
    return { average: avg, count: rates.length };
  });
  
  console.log(`   Volume 24h: $${topStats.volume.toLocaleString()} (${topStats.volumeChange > 0 ? '+' : ''}${topStats.volumeChange}%)`);
  console.log(`   Open Interest: $${topStats.openInterest.toLocaleString()} (${topStats.oiChange > 0 ? '+' : ''}${topStats.oiChange}%)`);
  console.log(`   Liquidations 24h: $${topStats.liquidations.toLocaleString()} (${topStats.liqChange > 0 ? '+' : ''}${topStats.liqChange}%)`);
  console.log(`   Long/Short: ${lsRatio.longs}% / ${lsRatio.shorts}%`);
  console.log(`   Avg Funding Rate: ${fundingData.average.toFixed(4)}% (${fundingData.count} exchanges)\n`);
  
  // 2. Exchange Balance
  console.log('🏦 Loading Exchange Balance page...');
  await page.goto('https://www.coinglass.com/Balance', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const balanceData = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('tr'));
    
    for (const row of rows) {
      const cells = Array.from(row.querySelectorAll('td, div'));
      const numbers = cells
        .map(c => c.textContent?.trim())
        .filter(t => t && /^[\d,]+\.?\d*$/.test(t))
        .map(t => parseFloat(t.replace(/,/g, '')))
        .filter(n => !isNaN(n) && n > 1000);
      
      if (numbers.length >= 4) {
        return {
          total: numbers[0],
          change24h: numbers[1],
          change7d: numbers[2],
          change30d: numbers[3]
        };
      }
    }
    
    return { total: 0, change24h: 0, change7d: 0, change30d: 0 };
  });
  
  console.log(`   Total BTC on Exchanges: ${balanceData.total.toLocaleString()}`);
  console.log(`   24h Change: ${balanceData.change24h > 0 ? '+' : ''}${balanceData.change24h.toLocaleString()} BTC`);
  console.log(`   7d Change: ${balanceData.change7d > 0 ? '+' : ''}${balanceData.change7d.toLocaleString()} BTC`);
  console.log(`   30d Change: ${balanceData.change30d > 0 ? '+' : ''}${balanceData.change30d.toLocaleString()} BTC\n`);
  
  await browser.close();
  
  const result = {
    timestamp: new Date().toISOString(),
    btcPrice: Math.round(topStats.openInterest / 1000),
    stats: {
      volume24h: topStats.volume,
      volumeChange: topStats.volumeChange,
      openInterest: topStats.openInterest,
      oiChange: topStats.oiChange,
      liquidations24h: topStats.liquidations,
      liqChange: topStats.liqChange
    },
    longShort: lsRatio,
    fundingRates: {
      average: fundingData.average,
      sampleSize: fundingData.count
    },
    exchangeBalance: balanceData
  };
  
  // Analysis
  console.log('=' .repeat(80));
  console.log('🎯 Market Analysis:\n');
  
  let fundingSignal = 'NEUTRAL';
  if (fundingData.average > 0.05) {
    fundingSignal = 'BEARISH (overleveraged longs)';
  } else if (fundingData.average < -0.05) {
    fundingSignal = 'BULLISH (overleveraged shorts, squeeze setup)';
  } else if (Math.abs(fundingData.average) < 0.01) {
    fundingSignal = 'NEUTRAL (balanced)';
  }
  
  let lsSignal = 'BALANCED';
  if (lsRatio.longs > 60) {
    lsSignal = 'BEARISH (crowded longs)';
  } else if (lsRatio.shorts > 60) {
    lsSignal = 'BULLISH (crowded shorts, squeeze potential)';
  }
  
  let oiSignal = 'STABLE';
  if (topStats.oiChange > 5) {
    oiSignal = 'RISING (more leverage entering)';
  } else if (topStats.oiChange < -5) {
    oiSignal = 'FALLING (leverage being flushed)';
  }
  
  let balanceSignal = 'NEUTRAL';
  if (balanceData.change24h < -5000) {
    balanceSignal = 'BULLISH (whales withdrawing)';
  } else if (balanceData.change24h > 5000) {
    balanceSignal = 'BEARISH (whales depositing to sell)';
  }
  
  console.log(`💰 Funding Rate: ${fundingData.average.toFixed(4)}% → ${fundingSignal}`);
  console.log(`⚖️  Long/Short: ${lsRatio.longs.toFixed(2)}% / ${lsRatio.shorts.toFixed(2)}% → ${lsSignal}`);
  console.log(`📈 Open Interest: ${topStats.oiChange > 0 ? '+' : ''}${topStats.oiChange.toFixed(2)}% → ${oiSignal}`);
  console.log(`🏦 Exchange Balance: ${balanceData.change24h > 0 ? '+' : ''}${balanceData.change24h.toLocaleString()} BTC → ${balanceSignal}`);
  
  const signals = [fundingSignal, lsSignal, oiSignal, balanceSignal];
  const bullish = signals.filter(s => s.includes('BULLISH')).length;
  const bearish = signals.filter(s => s.includes('BEARISH')).length;
  
  console.log('\n🎲 Overall Signal:');
  if (bullish > bearish) {
    console.log('   ✅ BULLISH - Multiple accumulation indicators');
  } else if (bearish > bullish) {
    console.log('   ⚠️  BEARISH - Multiple distribution indicators');
  } else {
    console.log('   ⏸️  NEUTRAL - Mixed signals, wait for clarity');
  }
  
  console.log('\n' + '=' .repeat(80));
  console.log('\n📄 Raw JSON Data:\n');
  console.log(JSON.stringify(result, null, 2));
  
  return result;
}

scrapeMarketData().catch(console.error);
