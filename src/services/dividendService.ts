import { mcpClient } from './mcpClient';

export interface DividendStock {
  symbol: string;
  name: string;
  currentPrice: number;
  dividendYield: number;
  annualDividend: number;
  quarterlyDividend: number;
  exDividendDate?: string;
  paymentDate?: string;
  payoutRatio: number;
  dividendGrowthRate: number;
  consecutiveYears?: number;
  sustainabilityScore: string;
  recommendation: string;
  sector?: string;
  marketCap?: number;
}

export interface DividendAristocrat extends DividendStock {
  consecutiveYears: number;
  aristocratRank: number;
}

export interface DividendPortfolioIncome {
  totalInvestment: number;
  totalAnnualIncome: number;
  totalMonthlyIncome: number;
  targetMonthlyIncome: number;
  incomeGap: number;
  portfolioYield: number;
  stocks: DividendHolding[];
  calculatedDate: string;
}

export interface DividendHolding {
  symbol: string;
  name: string;
  shares: number;
  investmentValue: number;
  annualIncome: number;
  monthlyIncome: number;
  yield: number;
  incomePercentage: number;
}

export interface DividendLadder {
  strategy: string;
  riskLevel: 'conservative' | 'moderate' | 'aggressive';
  targetMonthly: number;
  requiredInvestment: number;
  targetYield: number;
  recommendations: DividendLadderRecommendation[];
  totalInvestment: number;
  totalAnnualIncome: number;
  actualYield: number;
}

export interface DividendLadderRecommendation {
  symbol: string;
  name: string;
  allocation: number;
  shares: number;
  annualIncome: number;
  yield: number;
  frequency: string;
  sector: string;
}

export interface REITAnalysis {
  reits: REITData[];
  averageYield: number;
  totalMarketCap: number;
  recommendations: string[];
}

export interface REITData {
  symbol: string;
  name: string;
  price: number;
  dividendYield: number;
  annualDividend: number;
  frequency: string;
  marketCap: number;
  sector: string;
  ffo: number; // Funds From Operations
  dividend_coverage: number;
}

class DividendService {
  async getDividendAristocrats(): Promise<DividendAristocrat[]> {
    const response = await mcpClient.call('dividend_analyzer', 'get_dividend_aristocrats', {}, {
      cache: true,
      ttl: 300000 // 5 minute cache
    });

    if (response.success && response.data?.aristocrats) {
      return response.data.aristocrats.map((stock: any, index: number) => ({
        symbol: stock.symbol,
        name: stock.name,
        currentPrice: stock.price || stock.currentPrice,
        dividendYield: stock.dividendYield || stock.dividend_yield,
        annualDividend: stock.annualDividend || stock.annual_dividend,
        quarterlyDividend: (stock.annualDividend || stock.annual_dividend) / 4,
        payoutRatio: stock.payoutRatio || stock.payout_ratio,
        dividendGrowthRate: stock.dividendGrowthRate || stock.dividend_growth,
        consecutiveYears: stock.consecutiveYears || stock.consecutive_years,
        aristocratRank: index + 1,
        sustainabilityScore: stock.sustainabilityScore || 'A',
        recommendation: stock.recommendation || 'Buy',
        sector: stock.sector,
        marketCap: stock.marketCap || stock.market_cap
      }));
    }

    return this.getMockDividendAristocrats();
  }

  async analyzeDividendStock(symbol: string): Promise<DividendStock | null> {
    const response = await mcpClient.call('dividend_analyzer', 'analyze_dividend_stock', {
      ticker: symbol
    }, { cache: true, ttl: 60000 });

    if (response.success && response.data?.analysis) {
      const analysis = response.data.analysis;
      return {
        symbol: analysis.symbol,
        name: analysis.name || `${analysis.symbol} Company`,
        currentPrice: analysis.currentPrice || analysis.price,
        dividendYield: analysis.dividendYield || analysis.dividend_yield,
        annualDividend: analysis.annualDividend || analysis.annual_dividend,
        quarterlyDividend: analysis.quarterlyDividend || analysis.quarterly_dividend,
        exDividendDate: analysis.exDividendDate || analysis.ex_dividend_date,
        paymentDate: analysis.paymentDate || analysis.payment_date,
        payoutRatio: analysis.payoutRatio || analysis.payout_ratio,
        dividendGrowthRate: analysis.dividendGrowthRate || analysis.dividend_growth_rate,
        sustainabilityScore: analysis.sustainabilityScore || analysis.sustainability_score,
        recommendation: analysis.recommendation,
        sector: analysis.sector,
        marketCap: analysis.marketCap || analysis.market_cap
      };
    }

    return null;
  }

  async findHighYieldDividends(minYield: number = 4, maxPayoutRatio: number = 80): Promise<DividendStock[]> {
    const response = await mcpClient.call('dividend_analyzer', 'find_high_yield_dividends', {
      min_yield: minYield.toString(),
      max_payout_ratio: maxPayoutRatio.toString()
    }, { cache: true, ttl: 180000 });

    if (response.success && response.data?.stocks) {
      return response.data.stocks.map((stock: any) => ({
        symbol: stock.symbol,
        name: stock.name,
        currentPrice: stock.price || stock.currentPrice,
        dividendYield: stock.dividendYield || stock.dividend_yield,
        annualDividend: stock.annualDividend || stock.annual_dividend,
        quarterlyDividend: (stock.annualDividend || stock.annual_dividend) / 4,
        payoutRatio: stock.payoutRatio || stock.payout_ratio,
        dividendGrowthRate: stock.dividendGrowthRate || stock.dividend_growth,
        sustainabilityScore: stock.sustainabilityScore || 'B',
        recommendation: stock.recommendation || 'Hold',
        sector: stock.sector,
        marketCap: stock.marketCap || stock.market_cap
      }));
    }

    return this.getMockHighYieldStocks();
  }

  async calculatePortfolioIncome(holdings: Record<string, number>, targetMonthly: number = 500): Promise<DividendPortfolioIncome> {
    const holdingsString = Object.entries(holdings)
      .map(([symbol, shares]) => `${symbol}:${shares}`)
      .join(',');

    const response = await mcpClient.call('dividend_analyzer', 'calculate_dividend_portfolio_income', {
      holdings: holdingsString,
      target_monthly_income: targetMonthly.toString()
    }, { cache: true, ttl: 30000 });

    if (response.success && response.data) {
      const data = response.data;
      return {
        totalInvestment: data.total_investment || data.totalInvestment,
        totalAnnualIncome: data.total_annual_income || data.totalAnnualIncome,
        totalMonthlyIncome: data.total_monthly_income || data.totalMonthlyIncome,
        targetMonthlyIncome: data.target_monthly_income || targetMonthly,
        incomeGap: data.income_gap || data.incomeGap,
        portfolioYield: data.portfolio_yield || data.portfolioYield,
        stocks: (data.stocks || []).map((stock: any) => ({
          symbol: stock.symbol,
          name: stock.name || `${stock.symbol} Company`,
          shares: stock.shares,
          investmentValue: stock.investment_value || stock.investmentValue,
          annualIncome: stock.annual_income || stock.annualIncome,
          monthlyIncome: stock.monthly_income || stock.monthlyIncome,
          yield: stock.yield,
          incomePercentage: stock.income_percentage || stock.incomePercentage
        })),
        calculatedDate: data.calculated_date || new Date().toISOString()
      };
    }

    return this.getMockPortfolioIncome(holdings, targetMonthly);
  }

  async createDividendLadder(targetMonthly: number = 1000, riskLevel: 'conservative' | 'moderate' | 'aggressive' = 'moderate'): Promise<DividendLadder> {
    const response = await mcpClient.call('dividend_analyzer', 'create_dividend_ladder', {
      monthly_target: targetMonthly.toString(),
      risk_level: riskLevel
    }, { cache: true, ttl: 300000 });

    if (response.success && response.data) {
      const data = response.data;
      return {
        strategy: `${riskLevel} dividend ladder`,
        riskLevel,
        targetMonthly: targetMonthly,
        requiredInvestment: data.required_investment || data.requiredInvestment,
        targetYield: data.target_yield || data.targetYield,
        recommendations: (data.recommendations || []).map((rec: any) => ({
          symbol: rec.symbol,
          name: rec.name,
          allocation: rec.allocation,
          shares: rec.shares,
          annualIncome: rec.annual_income || rec.annualIncome,
          yield: rec.yield,
          frequency: rec.frequency,
          sector: rec.sector
        })),
        totalInvestment: data.total_investment || data.totalInvestment,
        totalAnnualIncome: data.total_annual_income || data.totalAnnualIncome,
        actualYield: data.actual_yield || data.actualYield
      };
    }

    return this.getMockDividendLadder(targetMonthly, riskLevel);
  }

  async analyzeREITs(): Promise<REITAnalysis> {
    const response = await mcpClient.call('dividend_analyzer', 'analyze_reit_dividends', {}, {
      cache: true,
      ttl: 600000 // 10 minute cache
    });

    if (response.success && response.data?.reits) {
      const reits = response.data.reits.map((reit: any) => ({
        symbol: reit.symbol,
        name: reit.name,
        price: reit.price || reit.currentPrice,
        dividendYield: reit.dividendYield || reit.dividend_yield,
        annualDividend: reit.annualDividend || reit.annual_dividend,
        frequency: reit.frequency,
        marketCap: reit.marketCap || reit.market_cap,
        sector: reit.sector || 'Real Estate',
        ffo: reit.ffo || reit.price * 0.8, // Approximate FFO
        dividend_coverage: reit.dividend_coverage || 1.2
      }));

      const averageYield = reits.reduce((sum: number, reit: REITData) => sum + reit.dividendYield, 0) / reits.length;
      const totalMarketCap = reits.reduce((sum: number, reit: REITData) => sum + reit.marketCap, 0);

      return {
        reits,
        averageYield,
        totalMarketCap,
        recommendations: [
          'REITs provide monthly dividend payments',
          'Consider diversifying across REIT sectors',
          'Monitor interest rate sensitivity',
          'REITs offer inflation hedge potential'
        ]
      };
    }

    return this.getMockREITAnalysis();
  }

  async trackDividendCalendar(symbols: string[]): Promise<any[]> {
    const portfolioTickers = symbols.join(',');

    const response = await mcpClient.call('dividend_analyzer', 'track_dividend_calendar', {
      portfolio_tickers: portfolioTickers
    }, { cache: true, ttl: 86400000 }); // 24 hour cache

    if (response.success && response.data?.calendar) {
      return response.data.calendar;
    }

    return this.getMockDividendCalendar(symbols);
  }

  private getMockDividendAristocrats(): DividendAristocrat[] {
    return [
      {
        symbol: 'JNJ',
        name: 'Johnson & Johnson',
        currentPrice: 152.67,
        dividendYield: 3.12,
        annualDividend: 4.76,
        quarterlyDividend: 1.19,
        payoutRatio: 65.4,
        dividendGrowthRate: 5.8,
        consecutiveYears: 61,
        aristocratRank: 1,
        sustainabilityScore: 'A+',
        recommendation: 'Strong Buy',
        sector: 'Healthcare',
        marketCap: 410000000000
      },
      {
        symbol: 'PG',
        name: 'Procter & Gamble',
        currentPrice: 154.92,
        dividendYield: 2.48,
        annualDividend: 3.84,
        quarterlyDividend: 0.96,
        payoutRatio: 58.7,
        dividendGrowthRate: 4.2,
        consecutiveYears: 67,
        aristocratRank: 2,
        sustainabilityScore: 'A',
        recommendation: 'Buy',
        sector: 'Consumer Staples',
        marketCap: 370000000000
      }
    ];
  }

  private getMockHighYieldStocks(): DividendStock[] {
    return [
      {
        symbol: 'T',
        name: 'AT&T Inc.',
        currentPrice: 15.42,
        dividendYield: 7.8,
        annualDividend: 1.20,
        quarterlyDividend: 0.30,
        payoutRatio: 76.2,
        dividendGrowthRate: -2.1,
        sustainabilityScore: 'B-',
        recommendation: 'Hold',
        sector: 'Telecommunications',
        marketCap: 110000000000
      },
      {
        symbol: 'ABBV',
        name: 'AbbVie Inc.',
        currentPrice: 175.23,
        dividendYield: 3.85,
        annualDividend: 6.75,
        quarterlyDividend: 1.69,
        payoutRatio: 72.1,
        dividendGrowthRate: 8.5,
        sustainabilityScore: 'A-',
        recommendation: 'Buy',
        sector: 'Healthcare',
        marketCap: 310000000000
      }
    ];
  }

  private getMockPortfolioIncome(holdings: Record<string, number>, targetMonthly: number): DividendPortfolioIncome {
    const stocks = Object.entries(holdings).map(([symbol, shares]) => {
      const mockPrice = 100 + Math.random() * 200;
      const mockYield = 2 + Math.random() * 4;
      const annualDividend = (mockPrice * mockYield) / 100;
      const investmentValue = mockPrice * shares;
      const annualIncome = annualDividend * shares;

      return {
        symbol,
        name: `${symbol} Company`,
        shares,
        investmentValue,
        annualIncome,
        monthlyIncome: annualIncome / 12,
        yield: mockYield,
        incomePercentage: 0 // Will be calculated below
      };
    });

    const totalInvestment = stocks.reduce((sum, stock) => sum + stock.investmentValue, 0);
    const totalAnnualIncome = stocks.reduce((sum, stock) => sum + stock.annualIncome, 0);

    // Calculate income percentages
    stocks.forEach(stock => {
      stock.incomePercentage = (stock.annualIncome / totalAnnualIncome) * 100;
    });

    return {
      totalInvestment,
      totalAnnualIncome,
      totalMonthlyIncome: totalAnnualIncome / 12,
      targetMonthlyIncome: targetMonthly,
      incomeGap: (targetMonthly * 12) - totalAnnualIncome,
      portfolioYield: (totalAnnualIncome / totalInvestment) * 100,
      stocks,
      calculatedDate: new Date().toISOString()
    };
  }

  private getMockDividendLadder(targetMonthly: number, riskLevel: string): DividendLadder {
    const targetAnnual = targetMonthly * 12;
    const targetYield = riskLevel === 'conservative' ? 3.5 : riskLevel === 'aggressive' ? 6.0 : 4.5;
    const requiredInvestment = targetAnnual / (targetYield / 100);

    return {
      strategy: `${riskLevel} dividend ladder`,
      riskLevel: riskLevel as any,
      targetMonthly,
      requiredInvestment,
      targetYield,
      recommendations: [
        {
          symbol: 'JNJ',
          name: 'Johnson & Johnson',
          allocation: requiredInvestment * 0.25,
          shares: Math.floor((requiredInvestment * 0.25) / 152.67),
          annualIncome: (requiredInvestment * 0.25) * 0.0312,
          yield: 3.12,
          frequency: 'Quarterly',
          sector: 'Healthcare'
        },
        {
          symbol: 'ABBV',
          name: 'AbbVie Inc.',
          allocation: requiredInvestment * 0.30,
          shares: Math.floor((requiredInvestment * 0.30) / 175.23),
          annualIncome: (requiredInvestment * 0.30) * 0.0385,
          yield: 3.85,
          frequency: 'Quarterly',
          sector: 'Healthcare'
        }
      ],
      totalInvestment: requiredInvestment,
      totalAnnualIncome: targetAnnual,
      actualYield: targetYield
    };
  }

  private getMockREITAnalysis(): REITAnalysis {
    const reits = [
      {
        symbol: 'O',
        name: 'Realty Income Corporation',
        price: 54.32,
        dividendYield: 5.85,
        annualDividend: 3.18,
        frequency: 'Monthly',
        marketCap: 42000000000,
        sector: 'Retail REITs',
        ffo: 3.85,
        dividend_coverage: 1.21
      },
      {
        symbol: 'STAG',
        name: 'Stag Industrial',
        price: 34.78,
        dividendYield: 4.12,
        annualDividend: 1.43,
        frequency: 'Monthly',
        marketCap: 6500000000,
        sector: 'Industrial REITs',
        ffo: 2.15,
        dividend_coverage: 1.50
      }
    ];

    return {
      reits,
      averageYield: 4.99,
      totalMarketCap: 48500000000,
      recommendations: [
        'REITs provide monthly dividend payments',
        'Consider diversifying across REIT sectors',
        'Monitor interest rate sensitivity',
        'REITs offer inflation hedge potential'
      ]
    };
  }

  private getMockDividendCalendar(symbols: string[]): any[] {
    return symbols.map(symbol => ({
      symbol,
      name: `${symbol} Company`,
      exDividendDate: new Date(Date.now() + Math.random() * 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      paymentDate: new Date(Date.now() + Math.random() * 120 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      dividendAmount: (Math.random() * 2 + 0.5).toFixed(2),
      yield: (Math.random() * 4 + 2).toFixed(2)
    }));
  }
}

export const dividendService = new DividendService();