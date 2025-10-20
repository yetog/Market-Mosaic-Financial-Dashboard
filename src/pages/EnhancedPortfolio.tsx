import React, { useState, useEffect } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { portfolioService, type Portfolio, type PortfolioRiskAnalysis } from '@/services/portfolioService';
import { PieChart, Cell, Pie, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, TrendingDown, AlertTriangle, Target, BarChart3, PieChart as PieChartIcon } from 'lucide-react';

const EnhancedPortfolio = () => {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null);
  const [riskAnalysis, setRiskAnalysis] = useState<PortfolioRiskAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPortfolios();
  }, []);

  useEffect(() => {
    if (selectedPortfolio) {
      loadRiskAnalysis(selectedPortfolio.id);
    }
  }, [selectedPortfolio]);

  const loadPortfolios = async () => {
    try {
      setLoading(true);
      const portfolioList = await portfolioService.getPortfolios();
      setPortfolios(portfolioList);

      if (portfolioList.length > 0) {
        const detailedPortfolio = await portfolioService.getPortfolioSummary(portfolioList[0].id);
        setSelectedPortfolio(detailedPortfolio);
      }
    } catch (error) {
      console.error('Failed to load portfolios:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadRiskAnalysis = async (portfolioId: string) => {
    try {
      const analysis = await portfolioService.analyzePortfolioRisk(portfolioId);
      setRiskAnalysis(analysis);
    } catch (error) {
      console.error('Failed to load risk analysis:', error);
    }
  };

  if (loading) {
    return (
      <PageLayout title="Portfolio Management">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Loading portfolio data...</p>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (!selectedPortfolio) {
    return (
      <PageLayout title="Portfolio Management">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">No portfolios found</p>
          <Button onClick={() => window.location.reload()}>Refresh</Button>
        </div>
      </PageLayout>
    );
  }

  // Prepare chart data
  const pieData = selectedPortfolio.holdings.map(holding => ({
    name: holding.symbol,
    value: holding.value,
    weight: holding.weight
  }));

  const performanceData = selectedPortfolio.holdings.map(holding => ({
    symbol: holding.symbol,
    gainPercent: holding.gainPercent,
    value: holding.value
  }));

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#ff7c7c'];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const getRiskColor = (score: number) => {
    if (score <= 3) return 'text-green-500';
    if (score <= 6) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getRiskLevel = (score: number) => {
    if (score <= 3) return 'Low';
    if (score <= 6) return 'Medium';
    return 'High';
  };

  return (
    <PageLayout title="Portfolio Management">
      <div className="space-y-6">
        {/* Portfolio Selector */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">{selectedPortfolio.name}</h2>
            <p className="text-muted-foreground">Last updated: {new Date(selectedPortfolio.lastUpdated).toLocaleDateString()}</p>
          </div>
          {portfolios.length > 1 && (
            <select
              className="px-3 py-2 border rounded-md"
              value={selectedPortfolio.id}
              onChange={(e) => {
                const portfolio = portfolios.find(p => p.id === e.target.value);
                if (portfolio) setSelectedPortfolio(portfolio);
              }}
            >
              {portfolios.map(portfolio => (
                <option key={portfolio.id} value={portfolio.id}>
                  {portfolio.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold">{formatCurrency(selectedPortfolio.totalValue)}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-primary" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Gain/Loss</p>
                <div className="flex items-center space-x-2">
                  <p className={`text-2xl font-bold ${selectedPortfolio.totalGain >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatCurrency(selectedPortfolio.totalGain)}
                  </p>
                  {selectedPortfolio.totalGain >= 0 ?
                    <TrendingUp className="h-5 w-5 text-green-500" /> :
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  }
                </div>
                <p className={`text-sm ${selectedPortfolio.totalGainPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {selectedPortfolio.totalGainPercent >= 0 ? '+' : ''}{selectedPortfolio.totalGainPercent.toFixed(2)}%
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Day Change</p>
                <p className={`text-2xl font-bold ${selectedPortfolio.dayChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {formatCurrency(selectedPortfolio.dayChange)}
                </p>
                <p className={`text-sm ${selectedPortfolio.dayChangePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {selectedPortfolio.dayChangePercent >= 0 ? '+' : ''}{selectedPortfolio.dayChangePercent.toFixed(2)}%
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Holdings</p>
                <p className="text-2xl font-bold">{selectedPortfolio.holdings.length}</p>
                <p className="text-sm text-muted-foreground">Securities</p>
              </div>
              <PieChartIcon className="h-8 w-8 text-primary" />
            </div>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="holdings">Holdings</TabsTrigger>
            <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Allocation Chart */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Asset Allocation</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, weight }) => `${name} (${weight.toFixed(1)}%)`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [formatCurrency(Number(value)), 'Value']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Performance Chart */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Holdings Performance</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="symbol" />
                      <YAxis />
                      <Tooltip
                        formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Gain/Loss']}
                        labelFormatter={(label) => `Symbol: ${label}`}
                      />
                      <Bar
                        dataKey="gainPercent"
                        fill={(entry) => entry >= 0 ? '#22c55e' : '#ef4444'}
                      >
                        {performanceData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.gainPercent >= 0 ? '#22c55e' : '#ef4444'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="holdings" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Portfolio Holdings</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-3 px-4">Symbol</th>
                      <th className="text-left py-3 px-4">Name</th>
                      <th className="text-right py-3 px-4">Shares</th>
                      <th className="text-right py-3 px-4">Avg Cost</th>
                      <th className="text-right py-3 px-4">Current Price</th>
                      <th className="text-right py-3 px-4">Value</th>
                      <th className="text-right py-3 px-4">Weight</th>
                      <th className="text-right py-3 px-4">Gain/Loss</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPortfolio.holdings.map((holding) => (
                      <tr key={holding.symbol} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4 font-medium">{holding.symbol}</td>
                        <td className="py-3 px-4">{holding.name || holding.symbol}</td>
                        <td className="py-3 px-4 text-right">{holding.shares.toLocaleString()}</td>
                        <td className="py-3 px-4 text-right">{formatCurrency(holding.avgCost)}</td>
                        <td className="py-3 px-4 text-right">{formatCurrency(holding.currentPrice)}</td>
                        <td className="py-3 px-4 text-right font-medium">{formatCurrency(holding.value)}</td>
                        <td className="py-3 px-4 text-right">{holding.weight.toFixed(1)}%</td>
                        <td className="py-3 px-4 text-right">
                          <div className={holding.gain >= 0 ? 'text-green-500' : 'text-red-500'}>
                            <div className="font-medium">{formatCurrency(holding.gain)}</div>
                            <div className="text-sm">
                              {holding.gainPercent >= 0 ? '+' : ''}{holding.gainPercent.toFixed(2)}%
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="risk" className="space-y-4">
            {riskAnalysis ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Risk Overview</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span>Overall Risk Score</span>
                      <div className="flex items-center space-x-2">
                        <span className={`font-bold text-lg ${getRiskColor(riskAnalysis.totalRiskScore)}`}>
                          {riskAnalysis.totalRiskScore.toFixed(1)}/10
                        </span>
                        <Badge variant={riskAnalysis.totalRiskScore <= 3 ? 'default' : riskAnalysis.totalRiskScore <= 6 ? 'secondary' : 'destructive'}>
                          {getRiskLevel(riskAnalysis.totalRiskScore)}
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {riskAnalysis.riskFactors.map((factor, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div className="flex items-center space-x-2">
                            <AlertTriangle className={`h-4 w-4 ${
                              factor.level === 'high' ? 'text-red-500' :
                              factor.level === 'medium' ? 'text-yellow-500' : 'text-green-500'
                            }`} />
                            <span className="font-medium">{factor.factor}</span>
                          </div>
                          <Badge variant={factor.level === 'high' ? 'destructive' : factor.level === 'medium' ? 'secondary' : 'default'}>
                            {factor.level}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>

                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Risk Recommendations</h3>
                  <div className="space-y-3">
                    {riskAnalysis.recommendations.map((recommendation, index) => (
                      <div key={index} className="p-3 bg-blue-50 border-l-4 border-blue-400 rounded-r-lg">
                        <p className="text-sm">{recommendation}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            ) : (
              <Card className="p-6">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p>Loading risk analysis...</p>
                </div>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Performance Analytics</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Total Return</p>
                  <p className={`text-2xl font-bold ${selectedPortfolio.totalGainPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {selectedPortfolio.totalGainPercent >= 0 ? '+' : ''}{selectedPortfolio.totalGainPercent.toFixed(2)}%
                  </p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Total Invested</p>
                  <p className="text-2xl font-bold">{formatCurrency(selectedPortfolio.totalInvested)}</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Current Value</p>
                  <p className="text-2xl font-bold">{formatCurrency(selectedPortfolio.totalValue)}</p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold">Top Performers</h4>
                {selectedPortfolio.holdings
                  .sort((a, b) => b.gainPercent - a.gainPercent)
                  .slice(0, 3)
                  .map((holding) => (
                    <div key={holding.symbol} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div>
                        <span className="font-medium">{holding.symbol}</span>
                        <p className="text-sm text-muted-foreground">{holding.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-green-600">+{holding.gainPercent.toFixed(2)}%</p>
                        <p className="text-sm text-green-600">{formatCurrency(holding.gain)}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default EnhancedPortfolio;