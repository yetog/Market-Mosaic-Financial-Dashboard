interface MarketDataConfig {
  apiKey?: string;
  baseUrl: string;
  rateLimits: {
    requestsPerMinute: number;
    requestsPerDay: number;
  };
}

interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap?: number;
  lastUpdated: string;
}

interface MarketIndex {
  symbol: string;
  name: string;
  value: number;
  change: number;
  changePercent: number;
  region: string;
  lastUpdated: string;
}

class RealTimeDataService {
  private configs: Record<string, MarketDataConfig> = {
    // Alpha Vantage (Free tier: 25 requests/day)
    alphaVantage: {
      apiKey: process.env.REACT_APP_ALPHA_VANTAGE_API_KEY,
      baseUrl: 'https://www.alphavantage.co/query',
      rateLimits: { requestsPerMinute: 5, requestsPerDay: 25 }
    },

    // IEX Cloud (Free tier: 50,000 requests/month)
    iexCloud: {
      apiKey: process.env.REACT_APP_IEX_CLOUD_API_KEY,
      baseUrl: 'https://cloud.iexapis.com/stable',
      rateLimits: { requestsPerMinute: 100, requestsPerDay: 1666 }
    },

    // Yahoo Finance (Free but unofficial)
    yahooFinance: {
      baseUrl: 'https://query1.finance.yahoo.com/v8/finance/chart',
      rateLimits: { requestsPerMinute: 100, requestsPerDay: 10000 }
    },

    // Polygon.io (Free tier: 5 API calls/minute)
    polygon: {
      apiKey: process.env.REACT_APP_POLYGON_API_KEY,
      baseUrl: 'https://api.polygon.io/v2',
      rateLimits: { requestsPerMinute: 5, requestsPerDay: 7200 }
    }
  };

  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private requestCounts = new Map<string, { minute: number; day: number; lastReset: number }>();

  // Rate limiting check
  private canMakeRequest(provider: string): boolean {
    const config = this.configs[provider];
    if (!config) return false;

    const counts = this.requestCounts.get(provider) || { minute: 0, day: 0, lastReset: Date.now() };
    const now = Date.now();

    // Reset counters if needed
    if (now - counts.lastReset > 60000) { // 1 minute
      counts.minute = 0;
      counts.lastReset = now;
    }
    if (now - counts.lastReset > 86400000) { // 1 day
      counts.day = 0;
    }

    if (counts.minute >= config.rateLimits.requestsPerMinute ||
        counts.day >= config.rateLimits.requestsPerDay) {
      return false;
    }

    counts.minute++;
    counts.day++;
    this.requestCounts.set(provider, counts);
    return true;
  }

  // Get cached data or fetch new
  private async getCachedOrFetch<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttl: number = 60000 // 1 minute default
  ): Promise<T | null> {
    const cached = this.cache.get(key);
    const now = Date.now();

    if (cached && now - cached.timestamp < cached.ttl) {
      return cached.data as T;
    }

    try {
      const data = await fetchFn();
      this.cache.set(key, { data, timestamp: now, ttl });
      return data;
    } catch (error) {
      console.error(`Failed to fetch data for ${key}:`, error);
      return cached ? cached.data as T : null;
    }
  }

  // Alpha Vantage Implementation
  async getStockQuoteAlphaVantage(symbol: string): Promise<StockQuote | null> {
    const config = this.configs.alphaVantage;
    if (!config.apiKey || !this.canMakeRequest('alphaVantage')) {
      return null;
    }

    return this.getCachedOrFetch(
      `av_quote_${symbol}`,
      async () => {
        const url = `${config.baseUrl}?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${config.apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        const quote = data['Global Quote'];
        if (!quote) throw new Error('No data received');

        return {
          symbol: quote['01. symbol'],
          name: symbol, // Alpha Vantage doesn't provide company name in this endpoint
          price: parseFloat(quote['05. price']),
          change: parseFloat(quote['09. change']),
          changePercent: parseFloat(quote['10. change percent'].replace('%', '')),
          volume: parseInt(quote['06. volume']),
          lastUpdated: new Date().toISOString()
        };
      },
      300000 // 5 minutes cache for Alpha Vantage due to rate limits
    );
  }

  // IEX Cloud Implementation (Better for real-time)
  async getStockQuoteIEX(symbol: string): Promise<StockQuote | null> {
    const config = this.configs.iexCloud;
    if (!config.apiKey || !this.canMakeRequest('iexCloud')) {
      return null;
    }

    return this.getCachedOrFetch(
      `iex_quote_${symbol}`,
      async () => {
        const url = `${config.baseUrl}/stock/${symbol}/quote?token=${config.apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        return {
          symbol: data.symbol,
          name: data.companyName,
          price: data.latestPrice,
          change: data.change,
          changePercent: data.changePercent * 100,
          volume: data.latestVolume,
          marketCap: data.marketCap,
          lastUpdated: new Date().toISOString()
        };
      },
      15000 // 15 seconds cache for IEX (more frequent updates)
    );
  }

  // Yahoo Finance Implementation (Free but unofficial)
  async getStockQuoteYahoo(symbol: string): Promise<StockQuote | null> {
    if (!this.canMakeRequest('yahooFinance')) {
      return null;
    }

    return this.getCachedOrFetch(
      `yahoo_quote_${symbol}`,
      async () => {
        const url = `${this.configs.yahooFinance.baseUrl}/${symbol}`;
        const response = await fetch(url);
        const data = await response.json();

        const result = data.chart.result[0];
        const meta = result.meta;
        const quote = result.indicators.quote[0];

        return {
          symbol: meta.symbol,
          name: meta.longName || meta.symbol,
          price: meta.regularMarketPrice,
          change: meta.regularMarketPrice - meta.previousClose,
          changePercent: ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100,
          volume: meta.regularMarketVolume,
          marketCap: meta.marketCap,
          lastUpdated: new Date().toISOString()
        };
      },
      30000 // 30 seconds cache
    );
  }

  // Polygon.io Implementation
  async getStockQuotePolygon(symbol: string): Promise<StockQuote | null> {
    const config = this.configs.polygon;
    if (!config.apiKey || !this.canMakeRequest('polygon')) {
      return null;
    }

    return this.getCachedOrFetch(
      `polygon_quote_${symbol}`,
      async () => {
        const url = `${config.baseUrl}/aggs/ticker/${symbol}/prev?adjusted=true&apikey=${config.apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        const result = data.results[0];
        return {
          symbol: symbol,
          name: symbol, // Polygon doesn't provide company name in this endpoint
          price: result.c, // close price
          change: result.c - result.o, // close - open
          changePercent: ((result.c - result.o) / result.o) * 100,
          volume: result.v,
          lastUpdated: new Date().toISOString()
        };
      },
      300000 // 5 minutes cache due to rate limits
    );
  }

  // Smart fetch - tries multiple providers with fallbacks
  async getStockQuote(symbol: string): Promise<StockQuote | null> {
    const providers = ['iexCloud', 'yahooFinance', 'alphaVantage', 'polygon'];

    for (const provider of providers) {
      try {
        let quote: StockQuote | null = null;

        switch (provider) {
          case 'iexCloud':
            quote = await this.getStockQuoteIEX(symbol);
            break;
          case 'yahooFinance':
            quote = await this.getStockQuoteYahoo(symbol);
            break;
          case 'alphaVantage':
            quote = await this.getStockQuoteAlphaVantage(symbol);
            break;
          case 'polygon':
            quote = await this.getStockQuotePolygon(symbol);
            break;
        }

        if (quote) {
          console.log(`✅ Got quote for ${symbol} from ${provider}`);
          return quote;
        }
      } catch (error) {
        console.warn(`❌ Failed to get quote for ${symbol} from ${provider}:`, error);
        continue;
      }
    }

    console.error(`❌ All providers failed for ${symbol}`);
    return null;
  }

  // Get multiple stocks efficiently
  async getStockQuotes(symbols: string[]): Promise<StockQuote[]> {
    const promises = symbols.map(symbol => this.getStockQuote(symbol));
    const results = await Promise.allSettled(promises);

    return results
      .filter((result): result is PromiseFulfilledResult<StockQuote> =>
        result.status === 'fulfilled' && result.value !== null
      )
      .map(result => result.value);
  }

  // Get market indices (S&P 500, NASDAQ, DOW)
  async getMarketIndices(): Promise<MarketIndex[]> {
    const indices = ['SPY', 'QQQ', 'DIA']; // ETFs that track major indices
    const quotes = await this.getStockQuotes(indices);

    return quotes.map(quote => ({
      symbol: quote.symbol === 'SPY' ? 'SPX' : quote.symbol === 'QQQ' ? 'COMP' : 'DJI',
      name: quote.symbol === 'SPY' ? 'S&P 500' : quote.symbol === 'QQQ' ? 'NASDAQ' : 'Dow Jones',
      value: quote.price,
      change: quote.change,
      changePercent: quote.changePercent,
      region: 'United States',
      lastUpdated: quote.lastUpdated
    }));
  }

  // WebSocket connection for real-time updates (if provider supports it)
  setupWebSocketConnection(symbols: string[], callback: (data: StockQuote) => void) {
    // This would implement WebSocket connections to providers that support them
    // For now, we'll use polling as a fallback

    const pollInterval = setInterval(async () => {
      for (const symbol of symbols) {
        const quote = await this.getStockQuote(symbol);
        if (quote) {
          callback(quote);
        }
      }
    }, 15000); // Poll every 15 seconds

    return () => clearInterval(pollInterval);
  }

  // Clear expired cache entries
  clearExpiredCache() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > value.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

export const realTimeDataService = new RealTimeDataService();
export type { StockQuote, MarketIndex };