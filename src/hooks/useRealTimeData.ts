import { useState, useEffect, useCallback } from 'react';
import { realTimeDataService, StockQuote, MarketIndex } from '@/services/realTimeDataService';

interface UseRealTimeDataOptions {
  symbols?: string[];
  refreshInterval?: number; // milliseconds
  enabled?: boolean;
}

export interface RealTimeDataState {
  stocks: StockQuote[];
  indices: MarketIndex[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export function useRealTimeData({
  symbols = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN'],
  refreshInterval = 30000, // 30 seconds default
  enabled = true
}: UseRealTimeDataOptions = {}) {
  const [data, setData] = useState<RealTimeDataState>({
    stocks: [],
    indices: [],
    loading: true,
    error: null,
    lastUpdated: null
  });

  const fetchData = useCallback(async () => {
    if (!enabled) return;

    try {
      setData(prev => ({ ...prev, loading: true, error: null }));

      const [stocksResponse, indicesResponse] = await Promise.allSettled([
        realTimeDataService.getStockQuotes(symbols),
        realTimeDataService.getMarketIndices()
      ]);

      const stocks = stocksResponse.status === 'fulfilled' ? stocksResponse.value : [];
      const indices = indicesResponse.status === 'fulfilled' ? indicesResponse.value : [];

      setData({
        stocks,
        indices,
        loading: false,
        error: null,
        lastUpdated: new Date()
      });

      // Clean expired cache periodically
      realTimeDataService.clearExpiredCache();

    } catch (error) {
      console.error('Failed to fetch real-time data:', error);
      setData(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch data'
      }));
    }
  }, [symbols, enabled]);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set up refresh interval
  useEffect(() => {
    if (!enabled || refreshInterval <= 0) return;

    const interval = setInterval(fetchData, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchData, refreshInterval, enabled]);

  const refresh = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return {
    ...data,
    refresh
  };
}

// Hook specifically for single stock quotes
export function useStockQuote(symbol: string, refreshInterval = 15000) {
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchQuote = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const stockQuote = await realTimeDataService.getStockQuote(symbol);
      setQuote(stockQuote);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch quote');
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    fetchQuote();

    if (refreshInterval > 0) {
      const interval = setInterval(fetchQuote, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchQuote, refreshInterval]);

  return { quote, loading, error, refresh: fetchQuote };
}

// Hook for WebSocket real-time updates
export function useRealTimeWebSocket(symbols: string[]) {
  const [quotes, setQuotes] = useState<Map<string, StockQuote>>(new Map());
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    setConnected(true);

    // Set up WebSocket connection
    const cleanup = realTimeDataService.setupWebSocketConnection(
      symbols,
      (quote: StockQuote) => {
        setQuotes(prev => new Map(prev.set(quote.symbol, quote)));
      }
    );

    return () => {
      setConnected(false);
      cleanup();
    };
  }, [symbols]);

  return {
    quotes: Array.from(quotes.values()),
    connected,
    getQuote: (symbol: string) => quotes.get(symbol)
  };
}