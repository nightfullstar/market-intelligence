#!/usr/bin/env tsx

import { chromium } from 'playwright';

interface MarketIntelligence {
  timestamp: string;
  btcPrice: number;
  stats: {
    volume24h: number;
    volumeChange: number;
    openInterest: number;
    oiChange: number;
    liquidations24h: number;
    liqChange: number;
  };
  longShort: {
    longs: number;
    shorts: number;
  };
  fundingRates: {
    average: number;
    sampleSize: number;
  };
  exchangeBalance: {
    totalBTC: number;
    change24h: number;
    change7d: number;
    change30d: number;
  };
  fearGreed: {
    value: number;
    classification: string;
  };
}

async function getFearGreedIndex() {
  const response = await fetch('https://api.alternative.me/fng/?limit=1');
  const data = await response.json();
  
  const value = parseInt(data.data[0].value);
  const classification = data.data[0].value_classification;
  
  return { value, classification };
}

async function scrapeMarketData(): Promise<MarketIntelligence> {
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
  
  // Extract top statistics - filter by value size
  const topStats = await page.evaluate(() => {
    const numbers = Array.from(document.querySelectorAll('[class*="Number"]'));
    const values = numbers.map(el => {
      const text = (el.textContent || '').replace(/[$,]/g, ''); // Remove $ and ,
      return parseFloat(text);
    }).filter(n => !isNaN(n));
    
    // Filter to get large values (not percentages)
    // Volume > 100B, OI > 90B, Liquidations > 100M
    const volume = values.find(v => v > 100000000000) || 0; // > 100B
    const openInterest = values.find(v => v > 90000000000 && v !== volume) || 0; // > 90B
    const liquidations = values.find(v => v > 100000000 && v < 1000000000) || 0; // 100M-1B range
    
    // Get percentage changes (smaller values, can be negative)
    const percentages = values.filter(v => Math.abs(v) < 100 && v !== 0);
    
    return {
      volume: volume,
      volumeChange: percentages[0] || 0,
      openInterest: openInterest,
      oiChange: percentages[1] || 0,
      liquidations: liquidations,
      liqChange: percentages[2] || 0
    };
  });
  
  // Extract long/short ratio
  const lsRatio = await page.evaluate(() => {
    const ratios = Array.from(document.querySelectorAll('[class*="base-color"]'))
      .map(el => parseFloat(el.textContent || '0'))
      .filter(n => !isNaN(n) && n > 0);
    
    return {
      longs: ratios[0] || 50,
      shorts: ratios[1] || 50
    };
  });
  
  // Extract funding rates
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
  // Wait longer for dynamic content to load
  await page.waitForTimeout(5000);
  
  const balanceData = await page.evaluate(() => {
    // WORKING CODE FROM fix-balance-v2.ts
    const numberElements = Array.from(document.querySelectorAll('[class*="Number"]'));
    const allNumbers: any[] = [];
    
    numberElements.forEach(el => {
      const text = (el.textContent || '').trim();
      const className = (el as HTMLElement).className || '';
      const cleaned = text.replace(/[$,]/g, '');
      const value = parseFloat(cleaned);
      
      if (!isNaN(value) && value > 0) {
        allNumbers.push({
          value,
          hasColor: className.includes('rise') || className.includes('fall')
        });
      }
    });
    
    // Total BTC
    let total = 0;
    const allDivs = Array.from(document.querySelectorAll('div'));
    for (const div of allDivs) {
      const text = (div.textContent || '').trim();
      if (/^[\d,]+\.[\d]{2}$/.test(text)) {
        const value = parseFloat(text.replace(/,/g, ''));
        if (value > 700000 && value < 900000) {
          total = value;
          break;
        }
      }
    }
    
    // Extract changes (colored numbers in 100-10000 range)
    const coloredNumbers = allNumbers
      .filter(item => item.hasColor && item.value > 100 && item.value < 10000)
      .map(item => item.value);
    
    return {
      total,
      change24h: coloredNumbers[0] || 0,
      change7d: coloredNumbers[1] || 0,
      change30d: coloredNumbers[2] || 0
    };
  });
  
  console.log(`   Total BTC on Exchanges: ${balanceData.total.toLocaleString()}`);
  console.log(`   24h Change: ${balanceData.change24h > 0 ? '+' : ''}${balanceData.change24h.toLocaleString()} BTC`);
  console.log(`   7d Change: ${balanceData.change7d > 0 ? '+' : ''}${balanceData.change7d.toLocaleString()} BTC`);
  console.log(`   30d Change: ${balanceData.change30d > 0 ? '+' : ''}${balanceData.change30d.toLocaleString()} BTC\n`);
  
  await browser.close();
  
  // 3. Fear & Greed Index (no browser needed)
  console.log('😱 Fetching Fear & Greed Index...');
  const fearGreed = await getFearGreedIndex();
  console.log(`   Value: ${fearGreed.value}/100 (${fearGreed.classification})\n`);
  
  // Estimate BTC price from OI
  const btcPrice = Math.round(topStats.openInterest / 1000);
  
  const result: MarketIntelligence = {
    timestamp: new Date().toISOString(),
    btcPrice: btcPrice,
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
    exchangeBalance: {
      totalBTC: balanceData.total,
      change24h: balanceData.change24h,
      change7d: balanceData.change7d,
      change30d: balanceData.change30d
    },
    fearGreed: fearGreed
  };
  
  // Analysis
  console.log('=' .repeat(80));
  console.log('🎯 MARKET INTELLIGENCE ANALYSIS\n');
  
  // 1. Funding Rate Signal
  let fundingSignal = 'NEUTRAL';
  let fundingColor = '⚪';
  if (fundingData.average > 0.05) {
    fundingSignal = 'BEARISH (overleveraged longs → dump risk)';
    fundingColor = '🔴';
  } else if (fundingData.average < -0.05) {
    fundingSignal = 'BULLISH (overleveraged shorts → squeeze setup)';
    fundingColor = '🟢';
  } else {
    fundingSignal = 'NEUTRAL (balanced leverage)';
    fundingColor = '⚪';
  }
  
  // 2. Long/Short Ratio Signal
  let lsSignal = 'BALANCED';
  let lsColor = '⚪';
  if (lsRatio.longs > 60) {
    lsSignal = 'BEARISH (crowded longs → liquidation risk)';
    lsColor = '🔴';
  } else if (lsRatio.shorts > 60) {
    lsSignal = 'BULLISH (crowded shorts → squeeze potential)';
    lsColor = '🟢';
  } else {
    lsSignal = 'BALANCED (no crowd trade)';
    lsColor = '⚪';
  }
  
  // 3. Open Interest Signal
  let oiSignal = 'STABLE';
  let oiColor = '⚪';
  if (topStats.oiChange > 5) {
    oiSignal = 'RISING (more leverage → volatility ahead)';
    oiColor = '🟡';
  } else if (topStats.oiChange < -5) {
    oiSignal = 'FALLING (leverage flushed → cleaner market)';
    oiColor = '🟢';
  } else {
    oiSignal = 'STABLE';
    oiColor = '⚪';
  }
  
  // 4. Exchange Balance Signal
  let balanceSignal = 'NEUTRAL';
  let balanceColor = '⚪';
  if (balanceData.change24h < -5000) {
    balanceSignal = 'BULLISH (whales withdrawing → accumulation)';
    balanceColor = '🟢';
  } else if (balanceData.change24h > 5000) {
    balanceSignal = 'BEARISH (whales depositing → distribution)';
    balanceColor = '🔴';
  } else {
    balanceSignal = 'NEUTRAL (stable flows)';
    balanceColor = '⚪';
  }
  
  // 5. Fear & Greed Signal
  let fgSignal = 'NEUTRAL';
  let fgColor = '⚪';
  if (fearGreed.value < 25) {
    fgSignal = 'BULLISH (extreme fear → contrarian buy)';
    fgColor = '🟢';
  } else if (fearGreed.value > 75) {
    fgSignal = 'BEARISH (extreme greed → distribution zone)';
    fgColor = '🔴';
  } else {
    fgSignal = 'NEUTRAL';
    fgColor = '⚪';
  }
  
  console.log(`${fundingColor} Funding Rate: ${fundingData.average.toFixed(4)}%`);
  console.log(`   → ${fundingSignal}\n`);
  
  console.log(`${lsColor} Long/Short Ratio: ${lsRatio.longs.toFixed(2)}% / ${lsRatio.shorts.toFixed(2)}%`);
  console.log(`   → ${lsSignal}\n`);
  
  console.log(`${oiColor} Open Interest: ${topStats.oiChange > 0 ? '+' : ''}${topStats.oiChange.toFixed(2)}%`);
  console.log(`   → ${oiSignal}\n`);
  
  console.log(`${balanceColor} Exchange Balance: ${balanceData.change24h > 0 ? '+' : ''}${balanceData.change24h.toLocaleString()} BTC (24h)`);
  console.log(`   → ${balanceSignal}\n`);
  
  console.log(`${fgColor} Fear & Greed: ${fearGreed.value}/100 (${fearGreed.classification})`);
  console.log(`   → ${fgSignal}\n`);
  
  // Overall verdict
  const signals = [fundingSignal, lsSignal, oiSignal, balanceSignal, fgSignal];
  const bullish = signals.filter(s => s.includes('BULLISH')).length;
  const bearish = signals.filter(s => s.includes('BEARISH')).length;
  
  console.log('─'.repeat(80));
  console.log('🎲 OVERALL MARKET SIGNAL:\n');
  
  if (bullish >= 3) {
    console.log('   🟢 BULLISH - Strong accumulation setup');
    console.log('   📈 Multiple indicators show bottom/squeeze conditions');
    console.log('   ✅ Consider long positions or DCA entries');
  } else if (bearish >= 3) {
    console.log('   🔴 BEARISH - Distribution in progress');
    console.log('   📉 Multiple indicators show top/dump risk');
    console.log('   ⚠️  Consider taking profits or hedging');
  } else {
    console.log('   ⚪ NEUTRAL - Mixed signals, choppy market');
    console.log('   ⏸️  Wait for clearer setup before major positioning');
    console.log('   📊 Monitor for confirmation from 3+ indicators');
  }
  
  console.log('\n' + '=' .repeat(80));
  console.log('\n📄 Raw JSON Data:\n');
  console.log(JSON.stringify(result, null, 2));
  
  return result;
}

if (require.main === module) {
  scrapeMarketData().catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
}

export { scrapeMarketData, MarketIntelligence };
