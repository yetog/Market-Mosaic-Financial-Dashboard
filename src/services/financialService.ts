import { mcpClient } from './mcpClient';
import type { Stock, MarketIndex, CurrencyPair, NewsItem } from '@/utils/stocksApi';

export interface EnhancedStock extends Stock {
  sector?: string;
  pe_ratio?: number;
  beta?: number;
  dividend_yield?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
}

export interface EconomicIndicator {
  name: string;
  value: number;
  change: number;
  changePercent: number;
  impact: 'positive' | 'negative' | 'neutral';
}

class FinancialService {
  async getStockData(symbols?: string[]): Promise<EnhancedStock[]> {
    const symbolsParam = symbols?.join(',') || 'AAPL,MSFT,GOOGL,AMZN,NVDA,TSLA,META,V';

    const response = await mcpClient.call('financial_scraper', 'get_stock_data', {
      symbols: symbolsParam
    }, { cache: true, ttl: 10000 });

    if (response.success && response.data?.stocks) {
      return response.data.stocks.map((stock: any) => ({
        symbol: stock.symbol,
        name: stock.name,
        price: typeof stock.price === 'number' ? stock.price : parseFloat(stock.price),
        change: typeof stock.change === 'number' ? stock.change : parseFloat(stock.change),
        changePercent: typeof stock.changePercent === 'number' ? stock.changePercent : parseFloat(stock.changePercent),
        volume: stock.volume || 0,
        marketCap: stock.marketCap || 0,
        lastUpdated: new Date(stock.lastUpdated || Date.now()),
        sector: stock.sector,
        pe_ratio: stock.pe_ratio,
        beta: stock.beta,
        dividend_yield: stock.dividend_yield,
        fiftyTwoWeekHigh: stock.fiftyTwoWeekHigh,
        fiftyTwoWeekLow: stock.fiftyTwoWeekLow
      }));
    }

    // Fallback to mock data
    return this.getMockStockData();
  }

  async getMarketIndices(): Promise<MarketIndex[]> {
    const response = await mcpClient.call('financial_scraper', 'get_economic_indicators', {}, {
      cache: true,
      ttl: 15000
    });

    if (response.success && response.data?.indices) {
      return response.data.indices.map((index: any) => ({
        symbol: index.symbol,
        name: index.name,
        value: typeof index.value === 'number' ? index.value : parseFloat(index.value),
        change: typeof index.change === 'number' ? index.change : parseFloat(index.change),
        changePercent: typeof index.changePercent === 'number' ? index.changePercent : parseFloat(index.changePercent),
        region: index.region || 'Unknown',
        lastUpdated: new Date(index.lastUpdated || Date.now())
      }));
    }

    return this.getMockMarketIndices();
  }

  async getCurrencyPairs(): Promise<CurrencyPair[]> {
    const response = await mcpClient.call('financial_scraper', 'get_high_yield_savings_rates', {}, {
      cache: true,
      ttl: 30000
    });

    // For now, return mock currency data as the scraper focuses on different data
    return this.getMockCurrencyPairs();
  }

  async getFinancialNews(): Promise<NewsItem[]> {
    const response = await mcpClient.call('financial_scraper', 'get_financial_news', {
      sources: 'reuters,bloomberg,marketwatch'
    }, { cache: true, ttl: 300000 }); // 5 minute cache

    if (response.success && response.data?.news) {
      return response.data.news.map((item: any) => ({
        id: item.id || Math.random().toString(36),
        title: item.title,
        summary: item.summary || item.description,
        source: item.source,
        url: item.url || '#',
        imageUrl: item.imageUrl,
        publishedAt: new Date(item.publishedAt || Date.now()),
        relatedSymbols: item.relatedSymbols || []
      }));
    }

    return this.getMockNews();
  }

  async getEconomicIndicators(): Promise<EconomicIndicator[]> {
    const response = await mcpClient.call('financial_scraper', 'get_economic_indicators', {}, {
      cache: true,
      ttl: 60000
    });

    if (response.success && response.data?.indicators) {
      return response.data.indicators;
    }

    // Return mock economic indicators
    return [
      {
        name: 'GDP Growth Rate',
        value: 2.3,
        change: 0.1,
        changePercent: 4.5,
        impact: 'positive'
      },
      {
        name: 'Unemployment Rate',
        value: 3.7,
        change: -0.1,
        changePercent: -2.6,
        impact: 'positive'
      },
      {
        name: 'Inflation Rate',
        value: 3.2,
        change: -0.2,
        changePercent: -5.9,
        impact: 'positive'
      },
      {
        name: 'Federal Funds Rate',
        value: 5.25,
        change: 0.0,
        changePercent: 0.0,
        impact: 'neutral'
      }
    ];
  }

  private getMockStockData(): EnhancedStock[] {
    return [
      {
        symbol: 'AAPL',
        name: 'Apple Inc.',
        price: 189.45,
        change: 1.28,
        changePercent: 0.69,
        volume: 58394210,
        marketCap: 2920000000000,
        lastUpdated: new Date(),
        sector: 'Technology',
        pe_ratio: 29.2,
        beta: 1.24,
        dividend_yield: 0.52,
        fiftyTwoWeekHigh: 199.62,
        fiftyTwoWeekLow: 164.08
      },
      {
        symbol: 'MSFT',
        name: 'Microsoft Corp.',
        price: 404.22,
        change: 3.71,
        changePercent: 0.93,
        volume: 22154780,
        marketCap: 2990000000000,
        lastUpdated: new Date(),
        sector: 'Technology',
        pe_ratio: 35.1,
        beta: 0.89,
        dividend_yield: 0.72,
        fiftyTwoWeekHigh: 420.82,
        fiftyTwoWeekLow: 309.45
      }
    ];
  }

  private getMockMarketIndices(): MarketIndex[] {
    return [
      {
        symbol: 'SPX',
        name: 'S&P 500',
        value: 5125.67,
        change: 34.85,
        changePercent: 0.68,
        region: 'United States',
        lastUpdated: new Date()
      },
      {
        symbol: 'COMP',
        name: 'NASDAQ',
        value: 16820.45,
        change: 183.05,
        changePercent: 1.10,
        region: 'United States',
        lastUpdated: new Date()
      }
    ];
  }

  private getMockCurrencyPairs(): CurrencyPair[] {
    return [
      {
        symbol: 'EUR/USD',
        fromCurrency: 'EUR',
        toCurrency: 'USD',
        rate: 1.0834,
        change: 0.0023,
        changePercent: 0.21,
        lastUpdated: new Date()
      },
      {
        symbol: 'USD/JPY',
        fromCurrency: 'USD',
        toCurrency: 'JPY',
        rate: 151.59,
        change: -0.43,
        changePercent: -0.28,
        lastUpdated: new Date()
      }
    ];
  }

  private getMockNews(): NewsItem[] {
    return [
      {
        id: '1',
        title: 'Federal Reserve Signals Potential Rate Cuts Later This Year',
        summary: 'The Federal Reserve indicated it may begin cutting interest rates later this year if inflation continues to moderate.',
        source: 'Financial Times',
        url: '#',
        publishedAt: new Date(Date.now() - 3600000 * 2),
        relatedSymbols: ['SPX', 'DJI']
      },
      {
        id: '2',
        title: 'Apple Announces New AI Features for iPhone',
        summary: 'Apple unveiled new AI capabilities for the upcoming iPhone models at its annual developer conference.',
        source: 'Tech Insider',
        url: '#',
        imageUrl: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?q=80&w=1470&auto=format&fit=crop',
        publishedAt: new Date(Date.now() - 3600000 * 5),
        relatedSymbols: ['AAPL']
      }
    ];
  }
}

export const financialService = new FinancialService();