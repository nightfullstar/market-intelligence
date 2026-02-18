#!/usr/bin/env tsx

import { chromium } from 'playwright-extra';
import stealth from 'puppeteer-extra-plugin-stealth';

// Add stealth plugin
chromium.use(stealth());

interface ArkhamEntity {
  name: string;
  btcHoldings: number;
  portfolioValue: number;
  change24h: number;
  url: string;
}

async function scrapeArkhamEntity(url: string, name: string): Promise<ArkhamEntity> {
  console.log(`📊 Scraping Arkham (stealth mode): ${name}...`);
  
  const browser = await chromium.launch({
    headless: false, // Visible browser is less suspicious
    args: [
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--no-sandbox'
    ]
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 },
    locale: 'en-US',
    timezoneId: 'America/New_York',
    // Add extra browser features
    hasTouch: false,
    isMobile: false,
    deviceScaleFactor: 1
  });
  
  const page = await context.newPage();
  
  // Add random delay before navigation (human-like)
  await page.waitForTimeout(Math.random() * 1000 + 500);
  
  try {
    await page.goto(url, {
      waitUntil: 'domcontentloaded', // Less strict than networkidle
      timeout: 45000
    });
    
    // Human-like behavior: scroll a bit
    await page.waitForTimeout(Math.random() * 2000 + 1000);
    await page.evaluate(() => {
      window.scrollBy(0, Math.random() * 300);
    });
    
    // Wait longer for dynamic content to load via API
    console.log('   Waiting for content to load...');
    await page.waitForTimeout(8000);
    
    const data = await page.evaluate(() => {
      const allText = document.body.textContent || '';
      
      // Extract all BTC amounts
      const btcMatches = allText.match(/([\d,]+\.?\d*)\s*([KM])?\s*BTC/gi) || [];
      
      // Extract portfolio values
      const valueMatches = allText.match(/\$\s*([\d,]+\.?\d*)\s*([BMK])/gi) || [];
      
      // Extract percentage changes
      const changeMatches = allText.match(/([+-]?\d+\.?\d*)%/g) || [];
      
      // Parse BTC holdings (look for reasonable exchange amounts: 100K - 2M BTC)
      let btcHoldings = 0;
      for (const match of btcMatches) {
        const parsed = match.match(/([\d,]+\.?\d*)\s*([KM])?\s*BTC/i);
        if (parsed) {
          let value = parseFloat(parsed[1].replace(/,/g, ''));
          const suffix = parsed[2]?.toUpperCase();
          
          if (suffix === 'K') value *= 1000;
          else if (suffix === 'M') value *= 1000000;
          
          if (value > 100000 && value < 2000000) {
            btcHoldings = value;
            break;
          }
        }
      }
      
      // Parse portfolio value (first large value >$1B)
      let portfolioValue = 0;
      for (const match of valueMatches) {
        const parsed = match.match(/\$\s*([\d,]+\.?\d*)\s*([BMK])/i);
        if (parsed) {
          let value = parseFloat(parsed[1].replace(/,/g, ''));
          const suffix = parsed[2].toUpperCase();
          
          if (suffix === 'B') value *= 1000000000;
          else if (suffix === 'M') value *= 1000000;
          else if (suffix === 'K') value *= 1000;
          
          if (value > 1000000000) {
            portfolioValue = value;
            break;
          }
        }
      }
      
      // Parse 24h change (first reasonable percentage)
      let change24h = 0;
      for (const match of changeMatches) {
        const value = parseFloat(match.replace('%', ''));
        if (!isNaN(value) && Math.abs(value) < 50) {
          change24h = value;
          break;
        }
      }
      
      return {
        btcHoldings,
        portfolioValue,
        change24h,
        pageTitle: document.title
      };
    });
    
    console.log(`   Page loaded: "${data.pageTitle}"`);
    console.log(`   BTC Holdings: ${data.btcHoldings.toLocaleString()} BTC`);
    console.log(`   Portfolio Value: $${(data.portfolioValue / 1000000000).toFixed(2)}B`);
    console.log(`   24h Change: ${data.change24h > 0 ? '+' : ''}${data.change24h}%\n`);
    
    await browser.close();
    
    return {
      name,
      btcHoldings: data.btcHoldings,
      portfolioValue: data.portfolioValue,
      change24h: data.change24h,
      url
    };
    
  } catch (error: any) {
    await browser.close();
    throw error;
  }
}

async function scrapeTopExchanges() {
  console.log('🏦 Scraping Arkham Intelligence (Stealth Mode)\n');
  console.log('⚡ Using playwright-extra with stealth plugin');
  console.log('🔒 Bypassing bot detection...\n');
  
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
      
      // Random delay between requests (human-like)
      await new Promise(resolve => setTimeout(resolve, Math.random() * 3000 + 2000));
      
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
  const validResults = results.filter(r => r.btcHoldings > 0);
  const avgChange = validResults.length > 0
    ? validResults.reduce((sum, e) => sum + e.change24h, 0) / validResults.length
    : 0;
  
  console.log(`📊 Total BTC on Top 3 Exchanges: ${totalBTC.toLocaleString()} BTC`);
  console.log(`📈 Average 24h Change: ${avgChange > 0 ? '+' : ''}${avgChange.toFixed(2)}%`);
  console.log(`✅ Successfully scraped: ${validResults.length}/3 exchanges\n`);
  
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
    if (ex.btcHoldings > 0) {
      const changeIcon = ex.change24h > 0 ? '📈' : ex.change24h < 0 ? '📉' : '➖';
      console.log(`   ${changeIcon} ${ex.name}: ${ex.btcHoldings.toLocaleString()} BTC (${ex.change24h > 0 ? '+' : ''}${ex.change24h}%)`);
    } else {
      console.log(`   ❌ ${ex.name}: Failed to scrape`);
    }
  });
  
  console.log('\n' + '=' .repeat(80));
  console.log('\n📄 Raw JSON Data:\n');
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    exchanges: results,
    summary: {
      totalBTC,
      avgChange,
      signal,
      successRate: `${validResults.length}/3`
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
