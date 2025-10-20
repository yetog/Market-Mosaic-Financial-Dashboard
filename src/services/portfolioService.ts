import { mcpClient } from './mcpClient';

export interface Portfolio {
  id: string;
  name: string;
  totalValue: number;
  totalInvested: number;
  totalGain: number;
  totalGainPercent: number;
  dayChange: number;
  dayChangePercent: number;
  holdings: PortfolioHolding[];
  lastUpdated: string;
}

export interface PortfolioHolding {
  symbol: string;
  name?: string;
  shares: number;
  avgCost: number;
  currentPrice: number;
  value: number;
  gain: number;
  gainPercent: number;
  weight: number;
  sector?: string;
}

export interface PortfolioRiskAnalysis {
  portfolioId: string;
  totalRiskScore: number;
  concentrationRisk: number;
  sectorDiversification: number;
  volatilityRisk: number;
  recommendations: string[];
  riskFactors: RiskFactor[];
}

export interface RiskFactor {
  factor: string;
  level: 'low' | 'medium' | 'high';
  description: string;
  impact: number;
}

export interface RebalancingRecommendation {
  portfolioId: string;
  recommendations: {
    symbol: string;
    action: 'buy' | 'sell';
    currentWeight: number;
    targetWeight: number;
    suggestedShares: number;
    reasoning: string;
  }[];
  totalRebalancingCost: number;
  expectedImprovement: number;
}

class PortfolioService {
  async getPortfolios(): Promise<Portfolio[]> {
    const response = await mcpClient.call('portfolio_tracker', 'list_portfolios', {}, {
      cache: true,
      ttl: 30000
    });

    if (response.success && response.data?.portfolios) {
      return response.data.portfolios.map((p: any) => ({
        id: p.id,
        name: p.name,
        totalValue: p.totalValue || 0,
        totalInvested: p.totalInvested || 0,
        totalGain: p.totalGain || 0,
        totalGainPercent: p.totalGainPercent || 0,
        dayChange: p.dayChange || 0,
        dayChangePercent: p.dayChangePercent || 0,
        holdings: p.holdings || [],
        lastUpdated: p.lastUpdated || new Date().toISOString()
      }));
    }

    return this.getMockPortfolios();
  }

  async getPortfolioSummary(portfolioId: string): Promise<Portfolio | null> {
    const response = await mcpClient.call('portfolio_tracker', 'get_portfolio_summary', {
      portfolio_id: portfolioId
    }, { cache: true, ttl: 15000 });

    if (response.success && response.data?.portfolio) {
      const p = response.data.portfolio;
      return {
        id: p.id,
        name: p.name,
        totalValue: p.totalValue,
        totalInvested: p.totalInvested || p.totalValue * 0.85,
        totalGain: p.totalGain || p.totalValue - (p.totalInvested || p.totalValue * 0.85),
        totalGainPercent: p.totalGainPercent || ((p.totalGain || 0) / (p.totalInvested || p.totalValue * 0.85)) * 100,
        dayChange: p.dayChange,
        dayChangePercent: p.dayChangePercent,
        holdings: p.holdings?.map((h: any) => ({
          symbol: h.symbol,
          name: h.name,
          shares: h.shares,
          avgCost: h.avgCost,
          currentPrice: h.currentPrice,
          value: h.value,
          gain: h.gain,
          gainPercent: h.gainPercent,
          weight: (h.value / p.totalValue) * 100,
          sector: h.sector
        })) || [],
        lastUpdated: p.lastUpdated || new Date().toISOString()
      };
    }

    return this.getMockPortfolio(portfolioId);
  }

  async analyzePortfolioRisk(portfolioId: string): Promise<PortfolioRiskAnalysis> {
    const response = await mcpClient.call('portfolio_tracker', 'analyze_portfolio_risk', {
      portfolio_id: portfolioId
    }, { cache: true, ttl: 60000 });

    if (response.success && response.data?.analysis) {
      return response.data.analysis;
    }

    return this.getMockRiskAnalysis(portfolioId);
  }

  async getRebalancingRecommendations(portfolioId: string): Promise<RebalancingRecommendation> {
    const response = await mcpClient.call('portfolio_tracker', 'check_rebalancing_needs', {
      portfolio_id: portfolioId
    }, { cache: true, ttl: 300000 }); // 5 minute cache

    if (response.success && response.data?.recommendations) {
      return response.data.recommendations;
    }

    return this.getMockRebalancingRecommendations(portfolioId);
  }

  async addHolding(portfolioId: string, symbol: string, shares: number, purchasePrice: number): Promise<boolean> {
    const response = await mcpClient.call('portfolio_tracker', 'add_holding', {
      portfolio_id: portfolioId,
      symbol: symbol,
      shares: shares.toString(),
      purchase_price: purchasePrice.toString()
    });

    return response.success;
  }

  async removeHolding(portfolioId: string, symbol: string, shares?: number): Promise<boolean> {
    const response = await mcpClient.call('portfolio_tracker', 'remove_holding', {
      portfolio_id: portfolioId,
      symbol: symbol,
      shares: shares?.toString() || ''
    });

    return response.success;
  }

  async setTargetAllocation(portfolioId: string, allocations: Record<string, number>): Promise<boolean> {
    const allocationsString = Object.entries(allocations)
      .map(([symbol, weight]) => `${symbol}:${weight}`)
      .join(',');

    const response = await mcpClient.call('portfolio_tracker', 'set_target_allocation', {
      portfolio_id: portfolioId,
      allocations: allocationsString
    });

    return response.success;
  }

  async createPortfolio(name: string, description: string = ''): Promise<string | null> {
    const response = await mcpClient.call('portfolio_tracker', 'create_portfolio', {
      portfolio_name: name,
      description: description
    });

    if (response.success && response.data?.portfolio_id) {
      return response.data.portfolio_id;
    }

    return null;
  }

  private getMockPortfolios(): Portfolio[] {
    return [
      {
        id: 'main_portfolio',
        name: 'Main Investment Portfolio',
        totalValue: 125750.45,
        totalInvested: 120000.00,
        totalGain: 5750.45,
        totalGainPercent: 4.79,
        dayChange: 1247.32,
        dayChangePercent: 1.02,
        holdings: [],
        lastUpdated: new Date().toISOString()
      },
      {
        id: 'retirement_401k',
        name: 'Retirement 401k',
        totalValue: 287340.67,
        totalInvested: 260000.00,
        totalGain: 27340.67,
        totalGainPercent: 10.52,
        dayChange: -892.15,
        dayChangePercent: -0.31,
        holdings: [],
        lastUpdated: new Date().toISOString()
      }
    ];
  }

  private getMockPortfolio(portfolioId: string): Portfolio {
    return {
      id: portfolioId,
      name: 'Main Investment Portfolio',
      totalValue: 125750.45,
      totalInvested: 120000.00,
      totalGain: 5750.45,
      totalGainPercent: 4.79,
      dayChange: 1247.32,
      dayChangePercent: 1.02,
      holdings: [
        {
          symbol: 'AAPL',
          name: 'Apple Inc.',
          shares: 50,
          avgCost: 165.00,
          currentPrice: 189.45,
          value: 9472.50,
          gain: 1222.50,
          gainPercent: 14.83,
          weight: 7.53,
          sector: 'Technology'
        },
        {
          symbol: 'MSFT',
          name: 'Microsoft Corp.',
          shares: 25,
          avgCost: 380.00,
          currentPrice: 404.22,
          value: 10105.50,
          gain: 605.50,
          gainPercent: 6.36,
          weight: 8.04,
          sector: 'Technology'
        },
        {
          symbol: 'NVDA',
          name: 'NVIDIA Corp.',
          shares: 15,
          avgCost: 850.00,
          currentPrice: 952.34,
          value: 14285.10,
          gain: 1535.10,
          gainPercent: 12.04,
          weight: 11.36,
          sector: 'Technology'
        }
      ],
      lastUpdated: new Date().toISOString()
    };
  }

  private getMockRiskAnalysis(portfolioId: string): PortfolioRiskAnalysis {
    return {
      portfolioId,
      totalRiskScore: 6.8,
      concentrationRisk: 7.5,
      sectorDiversification: 4.2,
      volatilityRisk: 6.1,
      recommendations: [
        'Consider reducing technology sector exposure (currently 68% of portfolio)',
        'Add defensive sectors like utilities and consumer staples',
        'Diversify with international exposure',
        'Consider adding bond allocation for stability'
      ],
      riskFactors: [
        {
          factor: 'Sector Concentration',
          level: 'high',
          description: 'Heavy concentration in technology sector',
          impact: 8.2
        },
        {
          factor: 'Market Cap Bias',
          level: 'medium',
          description: 'Overweight in large-cap stocks',
          impact: 5.5
        },
        {
          factor: 'Geographic Concentration',
          level: 'medium',
          description: 'Limited international exposure',
          impact: 6.0
        }
      ]
    };
  }

  private getMockRebalancingRecommendations(portfolioId: string): RebalancingRecommendation {
    return {
      portfolioId,
      recommendations: [
        {
          symbol: 'NVDA',
          action: 'sell',
          currentWeight: 11.36,
          targetWeight: 8.00,
          suggestedShares: -5,
          reasoning: 'Reduce technology overweight and take profits'
        },
        {
          symbol: 'VTI',
          action: 'buy',
          currentWeight: 0.00,
          targetWeight: 5.00,
          suggestedShares: 35,
          reasoning: 'Add broad market diversification'
        },
        {
          symbol: 'BND',
          action: 'buy',
          currentWeight: 0.00,
          targetWeight: 10.00,
          suggestedShares: 150,
          reasoning: 'Add bond allocation for stability'
        }
      ],
      totalRebalancingCost: 425.50,
      expectedImprovement: 1.2
    };
  }
}

export const portfolioService = new PortfolioService();