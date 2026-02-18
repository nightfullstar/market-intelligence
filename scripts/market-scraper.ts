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
    topExchanges: Array<{ exchange: string; rate: number }>;
  };
  exchangeBalance: {
    totalBTC: number;
    change24h: number;
    change7d: number;
    change30d: number;
  };
}

async function scrapeMarketData(): Promise<MarketIntelligence> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const data: MarketIntelligence = {
    timestamp: new Date().toISOString(),
    btcPrice: 0,
    stats: {
      volume24h: 0,
      volumeChange: 0,
      openInterest: 0,
      oiChange: 0,
      liquidations24h: 0,
      liqChange: 0
    },
    longShort: {
      longs: 0,
      shorts: 0
    },
    fundingRates: {
      average: 0,
      topExchanges: []
    },
    exchangeBalance: {
      totalBTC: 0,
      change24h: 0,
      change7d: 0,
      change30d: 0
    }
  };
  
  console.log('📊 Scraping CoinGlass market data...\n');
  
  // 1. Funding Rates page (has all the top stats)
  console.log('💰 Loading Funding Rates page...');
  await page.goto('https://www.coinglass.com/FundingRate', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const topStats = await page.evaluate(() => {
    const numbers = Array.from(document.querySelectorAll('div.Number'));
    
    // Top stats are in order: Volume, Volume%, OI, OI%, Liq, Liq%
    function parseNum(el) {
      if (!el) return 0;
      const text = el.textContent?.replace(/,/g, '') || '0';
      return parseFloat(text);
    }
    
    return {
      volume: parseNum(numbers[0]),
      volumeChange: parseNum(numbers[1]),
      openInterest: parseNum(numbers[2]),
      oiChange: parseNum(numbers[3]),
      liquidations: parseNum(numbers[4]),
      liqChange: parseNum(numbers[5])
    };
  });
  
  data.stats = {
    volume24h: topStats.volume,
    volumeChange: topStats.volumeChange,
    openInterest: topStats.openInterest,
    oiChange: topStats.oiChange,
    liquidations24h: topStats.liquidations,
    liqChange: topStats.liqChange
  };
  
  // Get long/short ratio from same page
  const lsRatio = await page.evaluate(() => {
    const ratios = Array.from(document.querySelectorAll('div.base-color'));
    function parseNum(el) {
      if (!el) return 0;
      return parseFloat(el.textContent || '0');
    }
    
    return {
      longs: parseNum(ratios[0]),
      shorts: parseNum(ratios[1])
    };
  });
  
  data.longShort = lsRatio;
  
  // Get funding rates
  const fundingRates = await page.evaluate(() => {
    const rateElements = Array.from(document.querySelectorAll('div.shortstylefr2'));
    
    const rates = rateElements.slice(0, 10).map(el => {
      return parseFloat(el.textContent?.replace('%', '') || '0');
    }).filter(r => !isNaN(r));
    
    const avg = rates.length > 0 
      ? rates.reduce((a, b) => a + b, 0) / rates.length 
      : 0;
    
    return {
      average: avg,
      sampleSize: rates.length
    };
  });
  
  data.fundingRates = {
    average: fundingRates.average,
    topExchanges: [] // We have the numbers but not exchange names easily
  };
  
  console.log(`   Volume 24h: $${topStats.volume.toLocaleString()} (${topStats.volumeChange > 0 ? '+' : ''}${topStats.volumeChange}%)`);
  console.log(`   Open Interest: $${topStats.openInterest.toLocaleString()} (${topStats.oiChange > 0 ? '+' : ''}${topStats.oiChange}%)`);
  console.log(`   Liquidations 24h: $${topStats.liquidations.toLocaleString()} (${topStats.liqChange > 0 ? '+' : ''}${topStats.liqChange}%)`);
  console.log(`   Long/Short: ${lsRatio.longs}% / ${lsRatio.shorts}%`);
  console.log(`   Avg Funding Rate: ${fundingRates.average.toFixed(4)}%\n`);
  
  // 2. Exchange Balance page
  console.log('🏦 Loading Exchange Balance page...');
  await page.goto('https://www.coinglass.com/Balance', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const balanceData = await page.evaluate(() => {
    // Look for table with balance data
    const rows = Array.from(document.querySelectorAll('tr'));
    
    // First data row usually has total BTC
    for (const row of rows) {
      const cells = Array.from(row.querySelectorAll('td, div'));
      const numbers = cells
        .map(c => c.textContent?.trim())
        .filter(t => t && /[\d,]+\.?\d*/.test(t))
        .map(t => parseFloat(t!.replace(/,/g, '')))
        .filter(n => !isNaN(n) && n > 1000); // BTC amounts are large
      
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
  
  data.exchangeBalance = balanceData;
  
  console.log(`   Total BTC on Exchanges: ${balanceData.total.toLocaleString()}`);
  console.log(`   24h Change: ${balanceData.change24h > 0 ? '+' : ''}${balanceData.change24h.toLocaleString()} BTC`);
  console.log(`   7d Change: ${balanceData.change7d > 0 ? '+' : ''}${balanceData.change7d.toLocaleString()} BTC`);
  console.log(`   30d Change: ${balanceData.change30d > 0 ? '+' : ''}${balanceData.change30d.toLocaleString()} BTC\n`);
  
  // Estimate BTC price from OI and volume
  data.btcPrice = Math.round(topStats.openInterest / 1000); // Rough estimate
  
  await browser.close();
  
  return data;
}

async function analyzeLiquidationZones(data: MarketIntelligence) {
  console.log('🎯 Market Analysis:\n');
  
  const { stats, longShort, fundingRates, exchangeBalance } = data;
  
  // Analyze funding rate
  let fundingSignal = 'NEUTRAL';
  if (fundingRates.average > 0.05) {
    fundingSignal = 'BEARISH (overleveraged longs)';
  } else if (fundingRates.average < -0.05) {
    fundingSignal = 'BULLISH (overleveraged shorts, squeeze setup)';
  } else if (Math.abs(fundingRates.average) < 0.01) {
    fundingSignal = 'NEUTRAL (balanced)';
  }
  
  // Analyze long/short ratio
  let lsSignal = 'BALANCED';
  if (longShort.longs > 60) {
    lsSignal = 'BEARISH (crowded longs)';
  } else if (longShort.shorts > 60) {
    lsSignal = 'BULLISH (crowded shorts, squeeze potential)';
  }
  
  // Analyze OI change
  let oiSignal = 'STABLE';
  if (stats.oiChange > 5) {
    oiSignal = 'RISING (more leverage entering)';
  } else if (stats.oiChange < -5) {
    oiSignal = 'FALLING (leverage being flushed)';
  }
  
  // Analyze exchange balance
  let balanceSignal = 'NEUTRAL';
  if (exchangeBalance.change24h < -5000) {
    balanceSignal = 'BULLISH (whales withdrawing)';
  } else if (exchangeBalance.change24h > 5000) {
    balanceSignal = 'BEARISH (whales depositing to sell)';
  }
  
  console.log(`💰 Funding Rate: ${fundingRates.average.toFixed(4)}% → ${fundingSignal}`);
  console.log(`⚖️  Long/Short: ${longShort.longs.toFixed(2)}% / ${longShort.shorts.toFixed(2)}% → ${lsSignal}`);
  console.log(`📈 Open Interest: ${stats.oiChange > 0 ? '+' : ''}${stats.oiChange.toFixed(2)}% → ${oiSignal}`);
  console.log(`🏦 Exchange Balance: ${exchangeBalance.change24h > 0 ? '+' : ''}${exchangeBalance.change24h.toLocaleString()} BTC → ${balanceSignal}`);
  
  // Overall verdict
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
}

// Run scraper
if (require.main === module) {
  scrapeMarketData()
    .then(async data => {
      console.log('=' .repeat(80));
      await analyzeLiquidationZones(data);
      console.log('\n' + '=' .repeat(80));
      console.log('\n📄 Raw JSON Data:\n');
      console.log(JSON.stringify(data, null, 2));
    })
    .catch(error => {
      console.error('❌ Error:', error);
      process.exit(1);
    });
}

export { scrapeMarketData, MarketIntelligence };
