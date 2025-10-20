# 🚀 Real-Time Financial Data Setup Guide

This guide will help you configure real-time financial data feeds for your Market Mosaic dashboard.

## 📊 Overview

Your dashboard now supports multiple real-time data providers with automatic fallbacks:

- **IEX Cloud** (Recommended - 50,000 free requests/month)
- **Yahoo Finance** (Free, no API key required)
- **Alpha Vantage** (25 free requests/day)
- **Polygon.io** (5 free requests/minute)

## 🛠️ Quick Setup

### 1. Copy Environment Variables

```bash
cp .env.example .env
```

### 2. Get API Keys (Optional but Recommended)

#### IEX Cloud (Best Option)
1. Visit [IEX Cloud](https://iexcloud.io/)
2. Sign up for free account
3. Get your publishable token
4. Add to `.env`: `REACT_APP_IEX_CLOUD_API_KEY=pk_test_your_token_here`

#### Alpha Vantage
1. Visit [Alpha Vantage](https://www.alphavantage.co/support/#api-key)
2. Get free API key
3. Add to `.env`: `REACT_APP_ALPHA_VANTAGE_API_KEY=your_key_here`

#### Polygon.io
1. Visit [Polygon.io](https://polygon.io/)
2. Sign up for free tier
3. Add to `.env`: `REACT_APP_POLYGON_API_KEY=your_key_here`

### 3. Test the Setup

Start your development server:

```bash
npm run dev
```

Open the browser console and look for these messages:
- `✅ Got quote for AAPL from iexCloud` (Success!)
- `⚠️ Real-time data failed, using mock data` (Fallback working)
- `❌ All providers failed for AAPL` (Check your setup)

## 🔄 How It Works

### Smart Provider Selection
The system automatically tries providers in this order:
1. **IEX Cloud** (if API key provided)
2. **Yahoo Finance** (no key required)
3. **Alpha Vantage** (if API key provided)
4. **Polygon.io** (if API key provided)
5. **Mock Data** (fallback)

### Caching & Rate Limiting
- **IEX Cloud**: 15-second cache, 100 req/min limit
- **Yahoo Finance**: 30-second cache, 100 req/min limit
- **Alpha Vantage**: 5-minute cache, 5 req/min limit
- **Polygon.io**: 5-minute cache, 5 req/min limit

### Real-Time Updates
Data refreshes automatically every 30 seconds by default. You can customize this:

```typescript
const { stocks, indices, loading } = useRealTimeData({
  symbols: ['AAPL', 'MSFT', 'NVDA'],
  refreshInterval: 15000, // 15 seconds
  enabled: true
});
```

## 🎯 Usage in Components

### Basic Stock Data Hook

```typescript
import { useRealTimeData } from '@/hooks/useRealTimeData';

function MyComponent() {
  const { stocks, indices, loading, error, refresh } = useRealTimeData({
    symbols: ['AAPL', 'MSFT', 'TSLA'],
    refreshInterval: 30000
  });

  if (loading) return <div>Loading real-time data...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {stocks.map(stock => (
        <div key={stock.symbol}>
          {stock.name}: ${stock.price} ({stock.changePercent}%)
        </div>
      ))}
    </div>
  );
}
```

### Single Stock Quote Hook

```typescript
import { useStockQuote } from '@/hooks/useRealTimeData';

function StockWidget({ symbol }: { symbol: string }) {
  const { quote, loading, error } = useStockQuote(symbol, 15000);

  if (loading) return <div>Loading {symbol}...</div>;
  if (error) return <div>Error loading {symbol}</div>;
  if (!quote) return <div>No data for {symbol}</div>;

  return (
    <div>
      <h3>{quote.name}</h3>
      <p>${quote.price}</p>
      <p className={quote.changePercent >= 0 ? 'green' : 'red'}>
        {quote.changePercent >= 0 ? '+' : ''}{quote.changePercent.toFixed(2)}%
      </p>
    </div>
  );
}
```

### WebSocket Real-Time Updates

```typescript
import { useRealTimeWebSocket } from '@/hooks/useRealTimeData';

function LiveTicker() {
  const { quotes, connected } = useRealTimeWebSocket(['AAPL', 'MSFT']);

  return (
    <div>
      <div>Status: {connected ? 'Live' : 'Disconnected'}</div>
      {quotes.map(quote => (
        <div key={quote.symbol}>
          {quote.symbol}: ${quote.price}
        </div>
      ))}
    </div>
  );
}
```

## ⚙️ Configuration Options

### Environment Variables

```bash
# Required for production use
REACT_APP_IEX_CLOUD_API_KEY=pk_your_key_here
REACT_APP_ALPHA_VANTAGE_API_KEY=your_key_here
REACT_APP_POLYGON_API_KEY=your_key_here
REACT_APP_FINNHUB_API_KEY=your_key_here
```

### Service Configuration

You can modify the data service in `src/services/realTimeDataService.ts`:

```typescript
// Customize rate limits
rateLimits: { requestsPerMinute: 100, requestsPerDay: 1666 }

// Adjust cache TTL
ttl: 30000 // 30 seconds

// Change provider priority
const providers = ['yahooFinance', 'iexCloud', 'alphaVantage'];
```

## 🚨 Troubleshooting

### No Real Data Showing
1. Check browser console for error messages
2. Verify API keys in `.env` file
3. Ensure you haven't exceeded rate limits
4. Try refreshing the page

### CORS Errors
Some providers may have CORS restrictions in development. Solutions:
1. Use IEX Cloud (best CORS support)
2. Run a local proxy server
3. Deploy to production (CORS usually not an issue)

### Rate Limit Exceeded
- **Alpha Vantage**: Wait for the next day (25 req/day limit)
- **Polygon.io**: Wait 1 minute (5 req/min limit)
- **IEX Cloud**: Very generous limits, rarely hit

## 📈 Supported Data Points

### Stock Quotes
- Symbol, Company Name
- Current Price
- Price Change ($ and %)
- Trading Volume
- Market Cap
- Last Updated Time

### Market Indices
- S&P 500, NASDAQ, Dow Jones
- Real-time values and changes
- Regional information

## 🔮 Next Steps

### Add More Data Sources
- **Finnhub**: Add support for news and fundamentals
- **Quandl**: Economic data
- **CoinGecko**: Cryptocurrency data

### Enhanced Features
- Price alerts and notifications
- Historical data charting
- Portfolio performance tracking
- Options and futures data

### Production Deployment
- Set up proper API key management
- Configure CDN for static assets
- Implement server-side data caching
- Add monitoring and alerting

## 💡 Tips

1. **Start with Yahoo Finance** - Works immediately, no setup required
2. **Add IEX Cloud** - Best real-time experience with generous free tier
3. **Monitor your usage** - Keep track of API call limits
4. **Test fallbacks** - Ensure your app works even when APIs are down
5. **Cache aggressively** - Reduce API calls and improve performance

## 🆘 Support

If you encounter issues:
1. Check the browser console for detailed error messages
2. Verify your API keys are correct and active
3. Test individual providers by modifying the provider priority
4. Ensure your .env file is properly formatted

---

🎉 **Congratulations!** Your Market Mosaic dashboard now has real-time financial data capabilities!