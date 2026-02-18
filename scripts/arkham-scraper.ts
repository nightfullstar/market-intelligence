#!/usr/bin/env tsx

import { chromium } from 'playwright';

interface ArkhamEntity {
  name: string;
  btcHoldings: number;
  portfolioValue: number;
  change24h: number;
  url: string;
}

async function scrapeArkhamEntity(url: string, name: string): Promise<ArkhamEntity> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log(`📊 Scraping Arkham: ${name}...`);
  
  await page.goto(url, {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const data = await page.evaluate(() => {
    const text = document.body.textContent || '';
    
    // Look for BTC holdings (format: "123.45K BTC" or "1.23M BTC")
    const btcMatch = text.match(/([\d,]+\.?\d*)\s*[KM]?\s*BTC/i);
    let btcHoldings = 0;
    
    if (btcMatch) {
      const value = parseFloat(btcMatch[1].replace(/,/g, ''));
      // Check if K or M suffix
      if (text.match(/[\d,]+\.?\d*\s*K\s*BTC/i)) {
        btcHoldings = value * 1000;
      } else if (text.match(/[\d,]+\.?\d*\s*M\s*BTC/i)) {
        btcHoldings = value * 1000000;
      } else {
        btcHoldings = value;
      }
    }
    
    // Look for portfolio value (format: "$12.34B" or "$123.45M")
    const valueMatch = text.match(/\$\s*([\d,]+\.?\d*)\s*([BMK])/i);
    let portfolioValue = 0;
    
    if (valueMatch) {
      const value = parseFloat(valueMatch[1].replace(/,/g, ''));
      const suffix = valueMatch[2].toUpperCase();
      
      if (suffix === 'B') {
        portfolioValue = value * 1000000000;
      } else if (suffix === 'M') {
        portfolioValue = value * 1000000;
      } else if (suffix === 'K') {
        portfolioValue = value * 1000;
      }
    }
    
    // Look for 24h change (format: "-8.72%" or "+2.34%")
    const changeMatch = text.match(/([+-]?\d+\.?\d*)%/);
    const change24h = changeMatch ? parseFloat(changeMatch[1]) : 0;
    
    return {
      btcHoldings,
      portfolioValue,
      change24h
    };
  });
  
  await browser.close();
  
  console.log(`   BTC Holdings: ${data.btcHoldings.toLocaleString()} BTC`);
  console.log(`   Portfolio Value: $${(data.portfolioValue / 1000000000).toFixed(2)}B`);
  console.log(`   24h Change: ${data.change24h > 0 ? '+' : ''}${data.change24h}%\n`);
  
  return {
    name,
    btcHoldings: data.btcHoldings,
    portfolioValue: data.portfolioValue,
    change24h: data.change24h,
    url
  };
}

async function scrapeTopExchanges() {
  console.log('🏦 Scraping Arkham Intelligence - Top Exchanges\n');
  
  const exchanges = [
    { name: 'Coinbase', url: 'https://intel.arkm.com/explorer/entity/coinbase' },
    { name: 'Binance', url: 'https://intel.arkm.com/explorer/entity/binance' },
    { name: 'Kraken', url: 'https://intel.arkm.com/explorer/entity/kraken' }
  ];
  
  const results = [];
  
  for (const exchange of exchanges) {
    try {
      const data = await scrapeArkhamEntity(exchange.url, exchange.name);
      results.push(data);
    } catch (error: any) {
      console.error(`❌ Failed to scrape ${exchange.name}:`, error.message);
      results.push({
        name: exchange.name,
        btcHoldings: 0,
        portfolioValue: 0,
        change24h: 0,
        url: exchange.url
      });
    }
  }
  
  // Analysis
  console.log('=' .repeat(80));
  console.log('🎯 ARKHAM WHALE ANALYSIS\n');
  
  const totalBTC = results.reduce((sum, e) => sum + e.btcHoldings, 0);
  const avgChange = results.reduce((sum, e) => sum + e.change24h, 0) / results.length;
  
  console.log(`📊 Total BTC on Top 3 Exchanges: ${totalBTC.toLocaleString()} BTC`);
  console.log(`📈 Average 24h Change: ${avgChange > 0 ? '+' : ''}${avgChange.toFixed(2)}%\n`);
  
  let signal = 'NEUTRAL';
  let signalColor = '⚪';
  
  if (avgChange < -2) {
    signal = 'BULLISH (coins leaving exchanges → accumulation)';
    signalColor = '🟢';
  } else if (avgChange > 2) {
    signal = 'BEARISH (coins flowing to exchanges → distribution)';
    signalColor = '🔴';
  } else {
    signal = 'NEUTRAL (stable holdings)';
    signalColor = '⚪';
  }
  
  console.log(`${signalColor} Signal: ${signal}\n`);
  
  console.log('📋 Exchange Breakdown:');
  results.forEach(ex => {
    const changeIcon = ex.change24h > 0 ? '📈' : ex.change24h < 0 ? '📉' : '➖';
    console.log(`   ${changeIcon} ${ex.name}: ${ex.btcHoldings.toLocaleString()} BTC (${ex.change24h > 0 ? '+' : ''}${ex.change24h}%)`);
  });
  
  console.log('\n' + '=' .repeat(80));
  console.log('\n📄 Raw JSON Data:\n');
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    exchanges: results,
    summary: {
      totalBTC,
      avgChange,
      signal
    }
  }, null, 2));
  
  return results;
}

if (require.main === module) {
  scrapeTopExchanges().catch(error => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
}

export { scrapeTopExchanges, scrapeArkhamEntity };
