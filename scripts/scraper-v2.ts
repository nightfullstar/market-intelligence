#!/usr/bin/env tsx

import { chromium } from 'playwright';

interface MarketData {
  timestamp: string;
  btcPrice: number;
  liquidationData: {
    volume24h: number;
    openInterest: number;
    liquidations24h: number;
  };
  fundingRates: Array<{
    exchange: string;
    rate: number;
  }>;
  longShortRatio: {
    longs: number;
    shorts: number;
  };
  exchangeFlows: {
    inflow: number;
    outflow: number;
    net: number;
  };
}

async function scrapeMarketIntelligence(): Promise<MarketData> {
  console.log('🚀 Launching browser...\n');
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  const data: MarketData = {
    timestamp: new Date().toISOString(),
    btcPrice: 0,
    liquidationData: {
      volume24h: 0,
      openInterest: 0,
      liquidations24h: 0
    },
    fundingRates: [],
    longShortRatio: {
      longs: 0,
      shorts: 0
    },
    exchangeFlows: {
      inflow: 0,
      outflow: 0,
      net: 0
    }
  };
  
  // 1. Get liquidation data and overall stats
  console.log('📊 Loading liquidation page...');
  await page.goto('https://www.coinglass.com/LiquidationData', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const liquidationStats = await page.evaluate(() => {
    const text = document.body.textContent || '';
    
    // Extract key numbers
    const btcMatch = text.match(/BTC[^\d]*\$?([\d,]+\.?\d*)/);
    const volumeMatch = text.match(/Volume[^\d]*\$?([\d,]+\.?\d*)/i);
    const oiMatch = text.match(/Open\s*Interest[^\d]*\$?([\d,]+\.?\d*)/i);
    const liqMatch = text.match(/Liquidation[^\d]*\$?([\d,]+\.?\d*)/i);
    
    return {
      btcPrice: btcMatch ? parseFloat(btcMatch[1].replace(/,/g, '')) : 0,
      volume: volumeMatch ? parseFloat(volumeMatch[1].replace(/,/g, '')) : 0,
      openInterest: oiMatch ? parseFloat(oiMatch[1].replace(/,/g, '')) : 0,
      liquidations: liqMatch ? parseFloat(liqMatch[1].replace(/,/g, '')) : 0
    };
  });
  
  data.btcPrice = liquidationStats.btcPrice;
  data.liquidationData = {
    volume24h: liquidationStats.volume,
    openInterest: liquidationStats.openInterest,
    liquidations24h: liquidationStats.liquidations
  };
  
  console.log(`   BTC Price: $${liquidationStats.btcPrice.toLocaleString()}`);
  console.log(`   24h Volume: $${liquidationStats.volume.toLocaleString()}`);
  console.log(`   Open Interest: $${liquidationStats.openInterest.toLocaleString()}`);
  console.log(`   24h Liquidations: $${liquidationStats.liquidations.toLocaleString()}\n`);
  
  // 2. Get funding rates
  console.log('💰 Loading funding rates...');
  await page.goto('https://www.coinglass.com/FundingRate', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const fundingData = await page.evaluate(() => {
    const rates: Array<{ exchange: string; rate: number }> = [];
    
    // Look for table rows with exchange names and rates
    const rows = Array.from(document.querySelectorAll('tr'));
    
    for (const row of rows) {
      const cells = Array.from(row.querySelectorAll('td'));
      if (cells.length >= 2) {
        const exchangeText = cells[0]?.textContent?.trim() || '';
        const rateText = cells[1]?.textContent?.trim() || '';
        
        const rateMatch = rateText.match(/([-+]?\d+\.?\d*)%/);
        
        if (exchangeText && rateMatch && 
            (exchangeText.includes('Binance') || 
             exchangeText.includes('OKX') ||
             exchangeText.includes('Bybit') ||
             exchangeText.includes('Deribit'))) {
          rates.push({
            exchange: exchangeText.split(/\s+/)[0],
            rate: parseFloat(rateMatch[1])
          });
        }
      }
    }
    
    return rates;
  });
  
  data.fundingRates = fundingData;
  console.log(`   Found ${fundingData.length} exchange funding rates`);
  fundingData.forEach(f => {
    console.log(`   ${f.exchange}: ${f.rate > 0 ? '+' : ''}${f.rate}%`);
  });
  console.log('');
  
  // 3. Get long/short ratio
  console.log('⚖️ Loading long/short ratio...');
  await page.goto('https://www.coinglass.com/LongShortRatio', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const lsRatio = await page.evaluate(() => {
    const text = document.body.textContent || '';
    
    // Look for percentage indicators
    const longMatch = text.match(/Long[^\d]*([\d]+\.?\d*)%/i);
    const shortMatch = text.match(/Short[^\d]*([\d]+\.?\d*)%/i);
    
    return {
      longs: longMatch ? parseFloat(longMatch[1]) : 50,
      shorts: shortMatch ? parseFloat(shortMatch[1]) : 50
    };
  });
  
  data.longShortRatio = lsRatio;
  console.log(`   Longs: ${lsRatio.longs}%`);
  console.log(`   Shorts: ${lsRatio.shorts}%\n`);
  
  // 4. Get exchange flows
  console.log('🔄 Loading exchange balance...');
  await page.goto('https://www.coinglass.com/Balance', {
    waitUntil: 'networkidle',
    timeout: 30000
  });
  await page.waitForTimeout(3000);
  
  const flowData = await page.evaluate(() => {
    const text = document.body.textContent || '';
    
    // Look for inflow/outflow numbers
    const inflowMatch = text.match(/Inflow[^\d]*([\d,]+\.?\d*)/i);
    const outflowMatch = text.match(/Outflow[^\d]*([\d,]+\.?\d*)/i);
    
    const inflow = inflowMatch ? parseFloat(inflowMatch[1].replace(/,/g, '')) : 0;
    const outflow = outflowMatch ? parseFloat(outflowMatch[1].replace(/,/g, '')) : 0;
    
    return {
      inflow,
      outflow,
      net: inflow - outflow
    };
  });
  
  data.exchangeFlows = flowData;
  console.log(`   24h Inflow: ${flowData.inflow > 0 ? '+' : ''}${flowData.inflow.toLocaleString()} BTC`);
  console.log(`   24h Outflow: ${flowData.outflow > 0 ? '+' : ''}${flowData.outflow.toLocaleString()} BTC`);
  console.log(`   Net Flow: ${flowData.net > 0 ? '+' : ''}${flowData.net.toLocaleString()} BTC\n`);
  
  await browser.close();
  
  return data;
}

// Run scraper
if (require.main === module) {
  scrapeMarketIntelligence()
    .then(data => {
      console.log('✅ Market intelligence data collected\n');
      console.log(JSON.stringify(data, null, 2));
    })
    .catch(error => {
      console.error('❌ Error:', error);
      process.exit(1);
    });
}

export { scrapeMarketIntelligence, MarketData };
