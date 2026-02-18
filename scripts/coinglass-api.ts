#!/usr/bin/env tsx

/**
 * CoinGlass API Client
 * Direct API access to avoid browser automation overhead
 */

interface LiquidationHeatmapData {
  symbol: string;
  timestamp: number;
  currentPrice: number;
  liquidationLevels: Array<{
    price: number;
    amount: number;
    type: 'long' | 'short';
  }>;
}

interface FundingRateData {
  symbol: string;
  exchanges: Array<{
    exchange: string;
    fundingRate: number;
    nextFundingTime: number;
  }>;
  average: number;
}

interface OpenInterestData {
  symbol: string;
  totalOI: number;
  change24h: number;
  byExchange: Array<{
    exchange: string;
    oi: number;
    change: number;
  }>;
}

interface LongShortRatioData {
  symbol: string;
  longRatio: number;
  shortRatio: number;
  topTraders: {
    longRatio: number;
    shortRatio: number;
  };
}

interface ExchangeFlowData {
  symbol: string;
  inflow24h: number;
  outflow24h: number;
  netFlow24h: number;
  byExchange: Array<{
    exchange: string;
    inflow: number;
    outflow: number;
    net: number;
  }>;
}

class CoinGlassAPI {
  private baseUrl = 'https://capi.coinglass.com';
  private headers = {
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept': 'application/json',
    'Referer': 'https://www.coinglass.com/'
  };

  async getLiquidationHeatmap(symbol = 'BTC'): Promise<LiquidationHeatmapData> {
    // The 'data' parameter appears to be some kind of token/signature
    // We'll try without it first, or extract it from the page
    const url = `${this.baseUrl}/api/index/v2/liqHeatMap?merge=true&symbol=Binance_${symbol}USDT&interval=5&limit=288`;
    
    const response = await fetch(url, { headers: this.headers });
    const data = await response.json();
    
    console.log('🔥 Liquidation Heatmap Response:', JSON.stringify(data, null, 2));
    
    return {
      symbol,
      timestamp: Date.now(),
      currentPrice: 0, // Extract from response
      liquidationLevels: []
    };
  }

  async getFundingRates(symbol = 'BTC'): Promise<FundingRateData> {
    const url = `${this.baseUrl}/api/futures/funding-rate/v2/last-funding-rate?exName=&symbol=${symbol}&unit=USDT&type=U`;
    
    const response = await fetch(url, { headers: this.headers });
    const data = await response.json();
    
    console.log('💰 Funding Rate Response:', JSON.stringify(data, null, 2));
    
    return {
      symbol,
      exchanges: [],
      average: 0
    };
  }

  async getOpenInterest(symbol = 'BTC'): Promise<OpenInterestData> {
    const url = `${this.baseUrl}/api/futures/openInterest/ohlc-aggregated-history?symbol=${symbol}&interval=h1`;
    
    const response = await fetch(url, { headers: this.headers });
    const data = await response.json();
    
    console.log('📈 Open Interest Response:', JSON.stringify(data, null, 2));
    
    return {
      symbol,
      totalOI: 0,
      change24h: 0,
      byExchange: []
    };
  }

  async getLongShortRatio(symbol = 'BTC'): Promise<LongShortRatioData> {
    const url = `${this.baseUrl}/api/futures/longShortRate?symbol=${symbol}&interval=h1`;
    
    const response = await fetch(url, { headers: this.headers });
    const data = await response.json();
    
    console.log('⚖️ Long/Short Ratio Response:', JSON.stringify(data, null, 2));
    
    return {
      symbol,
      longRatio: 50,
      shortRatio: 50,
      topTraders: {
        longRatio: 50,
        shortRatio: 50
      }
    };
  }

  async getExchangeFlows(symbol = 'BTC'): Promise<ExchangeFlowData> {
    const url = `${this.baseUrl}/api/balance/history?symbol=${symbol}&interval=d1`;
    
    const response = await fetch(url, { headers: this.headers });
    const data = await response.json();
    
    console.log('🔄 Exchange Flows Response:', JSON.stringify(data, null, 2));
    
    return {
      symbol,
      inflow24h: 0,
      outflow24h: 0,
      netFlow24h: 0,
      byExchange: []
    };
  }

  async getHomeStatistics(): Promise<any> {
    const url = `${this.baseUrl}/api/futures/home/statistics`;
    
    const response = await fetch(url, { headers: this.headers });
    const data = await response.json();
    
    console.log('📊 Home Statistics:', JSON.stringify(data, null, 2));
    
    return data;
  }
}

// Test all endpoints
async function testAPIs() {
  const client = new CoinGlassAPI();
  
  console.log('🧪 Testing CoinGlass API endpoints...\n');
  
  try {
    console.log('1️⃣ Home Statistics (price, volume, OI)');
    await client.getHomeStatistics();
    console.log('\n');
    
    console.log('2️⃣ Liquidation Heatmap');
    await client.getLiquidationHeatmap();
    console.log('\n');
    
    console.log('3️⃣ Funding Rates');
    await client.getFundingRates();
    console.log('\n');
    
    console.log('4️⃣ Open Interest');
    await client.getOpenInterest();
    console.log('\n');
    
    console.log('5️⃣ Long/Short Ratio');
    await client.getLongShortRatio();
    console.log('\n');
    
    console.log('6️⃣ Exchange Flows');
    await client.getExchangeFlows();
    console.log('\n');
    
    console.log('✅ All API tests complete');
  } catch (error: any) {
    console.error('❌ Error:', error.message);
  }
}

if (require.main === module) {
  testAPIs();
}

export { CoinGlassAPI };
export type { LiquidationHeatmapData, FundingRateData, OpenInterestData, LongShortRatioData, ExchangeFlowData };
