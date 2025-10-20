import { mcpClient } from './mcpClient';

export interface Account401k {
  id: string;
  planName: string;
  employer: string;
  currentBalance: number;
  availableFunds: number;
  hasAllocations: boolean;
  lastUpdated: string;
  contributionLimit: number;
  employerMatch: number;
  vestingSchedule?: string;
}

export interface CurrentAllocation {
  accountId: string;
  currentBalance: number;
  expectedAnnualReturn: number;
  portfolioVolatility: number;
  weightedExpenseRatio: number;
  sharpeRatio: number;
  annualFees: number;
  allocations: Record<string, number>;
  fundDetails: Fund401k[];
  analysisDate: string;
}

export interface Fund401k {
  ticker: string;
  name: string;
  category: string;
  expenseRatio: number;
  annualReturn: number;
  volatility: number;
  morningstarRating: number;
  fundFamily: string;
  inceptionDate?: string;
}

export interface OptimizedAllocation {
  accountId: string;
  riskTolerance: string;
  targetRetirementYears: number;
  recommendedAllocations: Record<string, number>;
  expectedReturn: number;
  portfolioVolatility: number;
  sharpeRatio: number;
  improvementOver: {
    currentReturn: number;
    expectedImprovement: number;
    feeReduction: number;
  };
  optimizationDate: string;
}

export interface RetirementProjection {
  accountId: string;
  currentBalance: number;
  monthlyContribution: number;
  employerMatch: number;
  projections: {
    years: number;
    balance: number;
    contributions: number;
    growth: number;
    totalValue: number;
  }[];
  scenarios: {
    conservative: ProjectionScenario;
    moderate: ProjectionScenario;
    aggressive: ProjectionScenario;
  };
  calculationDate: string;
}

export interface ProjectionScenario {
  expectedReturn: number;
  projectedBalance: {
    '10_years': number;
    '20_years': number;
    '30_years': number;
  };
  monthlyIncomeAtRetirement: number;
}

export interface FundAnalysis {
  ticker: string;
  name: string;
  category: string;
  price: number;
  expenseRatio: number;
  annualReturn: number;
  ytdReturn: number;
  volatility: number;
  maxDrawdown: number;
  sharpeRatio: number;
  sortinoRatio: number;
  morningstarRating: number;
  netAssets: number;
  fundFamily: string;
  inceptionDate: string;
  investmentStrategy: string;
  performanceMetrics: {
    '1_year': number;
    '3_year': number;
    '5_year': number;
    '10_year': number;
  };
  riskMetrics: {
    beta: number;
    alpha: number;
    standardDeviation: number;
    informationRatio: number;
  };
}

export interface ContributionLimits {
  year: number;
  employeeLimit: number;
  catchUpLimit: number;
  totalLimit: number;
  catchUpTotal: number;
  taxBenefits: string[];
  optimizationTips: string[];
}

class Optimizer401kService {
  async getAccounts(): Promise<Account401k[]> {
    const response = await mcpClient.call('optimizer_401k', 'list_401k_accounts', {}, {
      cache: true,
      ttl: 60000
    });

    if (response.success && response.data?.accounts) {
      return response.data.accounts.map((acc: any) => ({
        id: acc.id || acc.account_id,
        planName: acc.planName || acc.plan_name,
        employer: acc.employer,
        currentBalance: acc.currentBalance || acc.current_balance,
        availableFunds: acc.availableFunds || acc.fund_count,
        hasAllocations: acc.hasAllocations || acc.has_allocations,
        lastUpdated: acc.lastUpdated || acc.last_updated,
        contributionLimit: 23500, // 2024 limit
        employerMatch: 0.5, // Default 50% match
        vestingSchedule: acc.vestingSchedule || 'Immediate'
      }));
    }

    return this.getMockAccounts();
  }

  async analyzeCurrentAllocation(accountId: string): Promise<CurrentAllocation | null> {
    const response = await mcpClient.call('optimizer_401k', 'analyze_current_allocation', {
      account_id: accountId
    }, { cache: true, ttl: 30000 });

    if (response.success && response.data?.analysis) {
      const analysis = response.data.analysis;
      return {
        accountId,
        currentBalance: analysis.currentBalance || analysis.current_balance,
        expectedAnnualReturn: analysis.expectedAnnualReturn || analysis.expected_annual_return,
        portfolioVolatility: analysis.portfolioVolatility || analysis.portfolio_volatility,
        weightedExpenseRatio: analysis.weightedExpenseRatio || analysis.weighted_expense_ratio,
        sharpeRatio: analysis.sharpeRatio || analysis.sharpe_ratio,
        annualFees: analysis.annualFees || analysis.annual_fees,
        allocations: analysis.allocations || {},
        fundDetails: this.parseFundDetails(analysis.fund_performance || analysis.fundDetails || {}),
        analysisDate: analysis.analysisDate || analysis.analysis_date || new Date().toISOString()
      };
    }

    return this.getMockCurrentAllocation(accountId);
  }

  async optimizeAllocation(
    accountId: string,
    riskTolerance: 'conservative' | 'moderate' | 'aggressive' = 'moderate',
    targetRetirementYears: number = 30
  ): Promise<OptimizedAllocation | null> {
    const response = await mcpClient.call('optimizer_401k', 'optimize_401k_allocation', {
      account_id: accountId,
      risk_tolerance: riskTolerance,
      target_retirement_years: targetRetirementYears.toString()
    }, { cache: true, ttl: 300000 });

    if (response.success && response.data) {
      const data = response.data;
      return {
        accountId,
        riskTolerance,
        targetRetirementYears,
        recommendedAllocations: data.allocation || data.recommended_allocations || {},
        expectedReturn: data.portfolio_metrics?.expected_annual_return || data.expectedReturn || 7.5,
        portfolioVolatility: data.portfolio_metrics?.portfolio_volatility || data.portfolioVolatility || 12.0,
        sharpeRatio: data.portfolio_metrics?.sharpe_ratio || data.sharpeRatio || 1.2,
        improvementOver: {
          currentReturn: data.current_return || 6.8,
          expectedImprovement: data.expected_improvement || 0.7,
          feeReduction: data.fee_reduction || 0.15
        },
        optimizationDate: data.optimization_date || new Date().toISOString()
      };
    }

    return this.getMockOptimizedAllocation(accountId, riskTolerance, targetRetirementYears);
  }

  async calculateRetirementProjection(
    accountId: string,
    monthlyContribution: number = 500,
    annualRaise: number = 3,
    employerMatch: number = 0.5
  ): Promise<RetirementProjection | null> {
    const response = await mcpClient.call('optimizer_401k', 'calculate_retirement_projection', {
      account_id: accountId,
      monthly_contribution: monthlyContribution.toString(),
      annual_raise: annualRaise.toString(),
      employer_match: employerMatch.toString()
    }, { cache: true, ttl: 600000 });

    if (response.success && response.data) {
      const data = response.data;
      return {
        accountId,
        currentBalance: data.current_balance || 287340.67,
        monthlyContribution,
        employerMatch,
        projections: this.parseProjections(data.projections || {}),
        scenarios: this.parseScenarios(data.scenarios || {}),
        calculationDate: data.calculation_date || new Date().toISOString()
      };
    }

    return this.getMockRetirementProjection(accountId, monthlyContribution, employerMatch);
  }

  async analyzeFund(ticker: string): Promise<FundAnalysis | null> {
    const response = await mcpClient.call('optimizer_401k', 'analyze_fund_performance', {
      ticker: ticker
    }, { cache: true, ttl: 3600000 }); // 1 hour cache

    if (response.success && response.data) {
      const fund = response.data;
      return {
        ticker: fund.ticker,
        name: fund.name || `${ticker} Fund`,
        category: fund.category || 'Unknown',
        price: fund.current_price || fund.price || 100,
        expenseRatio: fund.expense_ratio || 0.75,
        annualReturn: fund.annual_return || 7.5,
        ytdReturn: fund.ytd_return || 5.2,
        volatility: fund.volatility || fund.annual_volatility || 12.0,
        maxDrawdown: fund.max_drawdown || fund.maximum_drawdown || -15.2,
        sharpeRatio: fund.sharpe_ratio || 1.2,
        sortinoRatio: fund.sortino_ratio || 1.5,
        morningstarRating: fund.morningstar_rating || 4,
        netAssets: fund.net_assets || 5000000000,
        fundFamily: fund.fund_family || 'Unknown',
        inceptionDate: fund.inception_date || '2010-01-01',
        investmentStrategy: fund.investment_strategy || 'Diversified growth strategy',
        performanceMetrics: {
          '1_year': fund.performance_1y || 8.2,
          '3_year': fund.performance_3y || 7.8,
          '5_year': fund.performance_5y || 9.1,
          '10_year': fund.performance_10y || 8.5
        },
        riskMetrics: {
          beta: fund.beta || 1.05,
          alpha: fund.alpha || 0.85,
          standardDeviation: fund.standard_deviation || 11.8,
          informationRatio: fund.information_ratio || 0.65
        }
      };
    }

    return this.getMockFundAnalysis(ticker);
  }

  async getContributionLimits(): Promise<ContributionLimits> {
    const response = await mcpClient.call('optimizer_401k', 'get_contribution_limits', {}, {
      cache: true,
      ttl: 86400000 // 24 hour cache
    });

    if (response.success && response.data) {
      const data = response.data;
      return {
        year: new Date().getFullYear(),
        employeeLimit: data.employee_limit || 23500,
        catchUpLimit: data.catch_up_limit || 7500,
        totalLimit: data.total_limit || 70000,
        catchUpTotal: data.catch_up_total || 77500,
        taxBenefits: data.tax_benefits || this.getDefaultTaxBenefits(),
        optimizationTips: data.optimization_tips || this.getDefaultOptimizationTips()
      };
    }

    return this.getMockContributionLimits();
  }

  async setCurrentAllocation(accountId: string, allocations: Record<string, number>): Promise<boolean> {
    const allocationsString = Object.entries(allocations)
      .map(([ticker, percentage]) => `${ticker}:${percentage}`)
      .join(',');

    const response = await mcpClient.call('optimizer_401k', 'set_current_allocation', {
      account_id: accountId,
      allocations: allocationsString
    });

    return response.success;
  }

  async createAccount(
    accountId: string,
    planName: string,
    employer: string,
    availableFunds: string[],
    currentBalance: number = 0
  ): Promise<boolean> {
    const response = await mcpClient.call('optimizer_401k', 'create_401k_account', {
      account_id: accountId,
      plan_name: planName,
      employer: employer,
      available_funds: availableFunds.join(','),
      current_balance: currentBalance.toString()
    });

    return response.success;
  }

  private parseFundDetails(fundData: any): Fund401k[] {
    if (Array.isArray(fundData)) return fundData;

    return Object.entries(fundData).map(([ticker, data]: [string, any]) => ({
      ticker,
      name: data.name || `${ticker} Fund`,
      category: data.category || 'Unknown',
      expenseRatio: data.expense_ratio || 0.75,
      annualReturn: data.annual_return || 7.5,
      volatility: data.volatility || 12.0,
      morningstarRating: data.morningstar_rating || 3,
      fundFamily: data.fund_family || 'Unknown',
      inceptionDate: data.inception_date
    }));
  }

  private parseProjections(projections: any): any[] {
    const yearsList = [10, 20, 30, 40];
    return yearsList.map(years => ({
      years,
      balance: projections[`${years}_years`]?.balance || years * 50000,
      contributions: projections[`${years}_years`]?.contributions || years * 15000,
      growth: projections[`${years}_years`]?.growth || years * 35000,
      totalValue: projections[`${years}_years`]?.total || years * 65000
    }));
  }

  private parseScenarios(scenarios: any): RetirementProjection['scenarios'] {
    return {
      conservative: {
        expectedReturn: scenarios.conservative?.expected_return || 5.0,
        projectedBalance: {
          '10_years': scenarios.conservative?.['10_years'] || 450000,
          '20_years': scenarios.conservative?.['20_years'] || 850000,
          '30_years': scenarios.conservative?.['30_years'] || 1200000
        },
        monthlyIncomeAtRetirement: scenarios.conservative?.monthly_income || 4800
      },
      moderate: {
        expectedReturn: scenarios.moderate?.expected_return || 7.0,
        projectedBalance: {
          '10_years': scenarios.moderate?.['10_years'] || 520000,
          '20_years': scenarios.moderate?.['20_years'] || 1100000,
          '30_years': scenarios.moderate?.['30_years'] || 1650000
        },
        monthlyIncomeAtRetirement: scenarios.moderate?.monthly_income || 6600
      },
      aggressive: {
        expectedReturn: scenarios.aggressive?.expected_return || 9.0,
        projectedBalance: {
          '10_years': scenarios.aggressive?.['10_years'] || 600000,
          '20_years': scenarios.aggressive?.['20_years'] || 1400000,
          '30_years': scenarios.aggressive?.['30_years'] || 2200000
        },
        monthlyIncomeAtRetirement: scenarios.aggressive?.monthly_income || 8800
      }
    };
  }

  private getMockAccounts(): Account401k[] {
    return [
      {
        id: 'fidelity_401k',
        planName: 'Company 401k Plan',
        employer: 'TechCorp Inc',
        currentBalance: 287340.67,
        availableFunds: 15,
        hasAllocations: true,
        lastUpdated: new Date().toISOString(),
        contributionLimit: 23500,
        employerMatch: 0.5,
        vestingSchedule: 'Immediate'
      }
    ];
  }

  private getMockCurrentAllocation(accountId: string): CurrentAllocation {
    return {
      accountId,
      currentBalance: 287340.67,
      expectedAnnualReturn: 7.8,
      portfolioVolatility: 12.4,
      weightedExpenseRatio: 0.42,
      sharpeRatio: 1.35,
      annualFees: 1207.23,
      allocations: {
        'VTSAX': 60.0,
        'VTIAX': 20.0,
        'VBTLX': 20.0
      },
      fundDetails: [
        {
          ticker: 'VTSAX',
          name: 'Vanguard Total Stock Market Index',
          category: 'Large Blend',
          expenseRatio: 0.03,
          annualReturn: 10.2,
          volatility: 15.1,
          morningstarRating: 5,
          fundFamily: 'Vanguard'
        }
      ],
      analysisDate: new Date().toISOString()
    };
  }

  private getMockOptimizedAllocation(accountId: string, riskTolerance: string, years: number): OptimizedAllocation {
    const allocations = riskTolerance === 'conservative'
      ? { 'VTSAX': 40, 'VTIAX': 15, 'VBTLX': 45 }
      : riskTolerance === 'aggressive'
      ? { 'VTSAX': 70, 'VTIAX': 25, 'VBTLX': 5 }
      : { 'VTSAX': 60, 'VTIAX': 20, 'VBTLX': 20 };

    return {
      accountId,
      riskTolerance,
      targetRetirementYears: years,
      recommendedAllocations: allocations,
      expectedReturn: 8.2,
      portfolioVolatility: 11.8,
      sharpeRatio: 1.45,
      improvementOver: {
        currentReturn: 7.8,
        expectedImprovement: 0.4,
        feeReduction: 0.12
      },
      optimizationDate: new Date().toISOString()
    };
  }

  private getMockRetirementProjection(accountId: string, monthlyContrib: number, match: number): RetirementProjection {
    return {
      accountId,
      currentBalance: 287340.67,
      monthlyContribution: monthlyContrib,
      employerMatch: match,
      projections: [
        { years: 10, balance: 520000, contributions: 180000, growth: 212000, totalValue: 520000 },
        { years: 20, balance: 1100000, contributions: 360000, growth: 653000, totalValue: 1100000 },
        { years: 30, balance: 1650000, contributions: 540000, growth: 823000, totalValue: 1650000 }
      ],
      scenarios: {
        conservative: {
          expectedReturn: 5.0,
          projectedBalance: { '10_years': 450000, '20_years': 850000, '30_years': 1200000 },
          monthlyIncomeAtRetirement: 4800
        },
        moderate: {
          expectedReturn: 7.0,
          projectedBalance: { '10_years': 520000, '20_years': 1100000, '30_years': 1650000 },
          monthlyIncomeAtRetirement: 6600
        },
        aggressive: {
          expectedReturn: 9.0,
          projectedBalance: { '10_years': 600000, '20_years': 1400000, '30_years': 2200000 },
          monthlyIncomeAtRetirement: 8800
        }
      },
      calculationDate: new Date().toISOString()
    };
  }

  private getMockFundAnalysis(ticker: string): FundAnalysis {
    return {
      ticker,
      name: `${ticker} Target Date Fund`,
      category: 'Target Date',
      price: 52.34,
      expenseRatio: 0.12,
      annualReturn: 8.5,
      ytdReturn: 6.2,
      volatility: 11.8,
      maxDrawdown: -12.4,
      sharpeRatio: 1.35,
      sortinoRatio: 1.62,
      morningstarRating: 4,
      netAssets: 85000000000,
      fundFamily: 'Vanguard',
      inceptionDate: '2010-06-15',
      investmentStrategy: 'Diversified target-date strategy with decreasing equity allocation over time',
      performanceMetrics: {
        '1_year': 8.2,
        '3_year': 7.8,
        '5_year': 9.1,
        '10_year': 8.5
      },
      riskMetrics: {
        beta: 0.98,
        alpha: 0.75,
        standardDeviation: 11.8,
        informationRatio: 0.68
      }
    };
  }

  private getMockContributionLimits(): ContributionLimits {
    return {
      year: 2024,
      employeeLimit: 23500,
      catchUpLimit: 7500,
      totalLimit: 70000,
      catchUpTotal: 77500,
      taxBenefits: this.getDefaultTaxBenefits(),
      optimizationTips: this.getDefaultOptimizationTips()
    };
  }

  private getDefaultTaxBenefits(): string[] {
    return [
      'Traditional 401k: Pre-tax contributions reduce current taxable income',
      'Roth 401k: After-tax contributions, tax-free growth and withdrawals',
      'Employer match: Free money, usually vests over time',
      'Required distributions start at age 73'
    ];
  }

  private getDefaultOptimizationTips(): string[] {
    return [
      'Contribute enough to get full employer match',
      'Consider Roth vs Traditional based on current/future tax rates',
      'Rebalance regularly to maintain target allocation',
      'Review and adjust for life changes and market conditions'
    ];
  }
}

export const optimizer401kService = new Optimizer401kService();