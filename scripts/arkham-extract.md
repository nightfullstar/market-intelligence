# On-Chain Data Extraction Functions

## Arkham Intelligence - Extract Entity Holdings

```javascript
// Extract whale wallet holdings from Arkham Intelligence
// Usage: Call this function after navigating to an entity page
function extractArkhamEntity() {
  const pageText = document.body.innerText;
  const lines = pageText.split('\n').map(l => l.trim()).filter(l => l);
  
  const data = {
    entity: '',
    extractedAt: new Date().toISOString(),
    totalValue: null,
    change24h: null,
    btc: {},
    eth: {}
  };
  
  // Extract entity name from heading
  const entityHeading = document.querySelector('h1, h2');
  if (entityHeading) {
    data.entity = entityHeading.textContent.split('\n')[0].trim();
  }
  
  // Extract total portfolio value
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('$') && lines[i].includes(',') && lines[i].length > 10 && lines[i].length < 50) {
      const match = lines[i].match(/\$([\ d,]+(?:\.\d+)?)/);
      if (match && parseFloat(match[1].replace(/,/g, '')) > 1000000000) {
        data.totalValue = '$' + match[1];
        const percentMatch = lines[i].match(/([+-][\d.]+%)/);
        if (percentMatch) data.change24h = percentMatch[1];
        break;
      }
    }
  }
  
  // Extract BTC holdings
  const btcIdx = lines.findIndex(l => l === 'BTC');
  if (btcIdx !== -1) {
    data.btc = {
      price: lines[btcIdx + 2],
      priceChange: lines[btcIdx + 3],
      holdings: lines[btcIdx + 4],
      value: lines[btcIdx + 5],
      valueChange: lines[btcIdx + 6]
    };
  }
  
  // Extract ETH holdings
  const ethIdx = lines.findIndex(l => l === 'ETH');
  if (ethIdx !== -1) {
    data.eth = {
      price: lines[ethIdx + 2],
      priceChange: lines[ethIdx + 3],
      holdings: lines[ethIdx + 4],
      value: lines[ethIdx + 5],
      valueChange: lines[ethIdx + 6]
    };
  }
  
  return data;
}
```

## Example Usage in OpenClaw Browser

```javascript
// Navigate to entity
browser.open("https://intel.arkm.com/explorer/entity/coinbase")

// Extract data
const data = browser.evaluate(extractArkhamEntity)

// Returns:
{
  "entity": "Coinbase",
  "extractedAt": "2026-02-06T07:21:58.180Z",
  "totalValue": "$72,237,426,524.41",
  "change24h": "-9.47%",
  "btc": {
    "price": "$64,910",
    "priceChange": "-8.72%",
    "holdings": "990.292K BTC",
    "value": "$64.28B",
    "valueChange": "-8.72%"
  },
  "eth": {
    "price": "$1,901.94",
    "priceChange": "-9.44%",
    "holdings": "3.041M ETH",
    "value": "$5.78B",
    "valueChange": "-9.44%"
  }
}
```

## Analysis Use Case

When checking market intelligence, monitor major exchanges:

- **Coinbase** - https://intel.arkm.com/explorer/entity/coinbase
- **Binance** - https://intel.arkm.com/explorer/entity/binance  
- **Kraken** - https://intel.arkm.com/explorer/entity/kraken

**Bullish signals:**
- BTC holdings DECREASING = coins moving to cold storage (accumulation)
- Value dropping faster than price = net outflows

**Bearish signals:**
- BTC holdings INCREASING = coins flowing to exchange (distribution)  
- Value rising faster than price = net inflows

Compare current holdings vs historical to see trend.
