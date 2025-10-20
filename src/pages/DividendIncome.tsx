import React, { useState, useEffect } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { dividendService, type DividendAristocrat, type DividendLadder, type REITAnalysis } from '@/services/dividendService';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Crown, TrendingUp, Building2, DollarSign, Calendar, Target } from 'lucide-react';

const DividendIncome = () => {
  const [aristocrats, setAristocrats] = useState<DividendAristocrat[]>([]);
  const [dividendLadder, setDividendLadder] = useState<DividendLadder | null>(null);
  const [reitAnalysis, setREITAnalysis] = useState<REITAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [targetMonthly, setTargetMonthly] = useState('1000');
  const [riskLevel, setRiskLevel] = useState<'conservative' | 'moderate' | 'aggressive'>('moderate');
  const [selectedStock, setSelectedStock] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [aristocratsData, reitData] = await Promise.all([
        dividendService.getDividendAristocrats(),
        dividendService.analyzeREITs()
      ]);

      setAristocrats(aristocratsData);
      setREITAnalysis(reitData);
    } catch (error) {
      console.error('Failed to load dividend data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateDividendLadder = async () => {
    try {
      const ladder = await dividendService.createDividendLadder(
        parseFloat(targetMonthly),
        riskLevel
      );
      setDividendLadder(ladder);
    } catch (error) {
      console.error('Failed to generate dividend ladder:', error);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const getYieldColor = (yieldValue: number) => {
    if (yieldValue >= 5) return 'text-green-600';
    if (yieldValue >= 3) return 'text-blue-600';
    return 'text-gray-600';
  };

  const getRecommendationColor = (rec: string) => {
    if (rec.toLowerCase().includes('strong buy')) return 'bg-green-100 text-green-800';
    if (rec.toLowerCase().includes('buy')) return 'bg-blue-100 text-blue-800';
    if (rec.toLowerCase().includes('hold')) return 'bg-yellow-100 text-yellow-800';
    return 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <PageLayout title="Dividend Income Analysis">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Loading dividend analysis...</p>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="Dividend Income Analysis">
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Dividend Aristocrats</p>
                <p className="text-2xl font-bold">{aristocrats.length}</p>
                <p className="text-sm text-muted-foreground">25+ years growth</p>
              </div>
              <Crown className="h-8 w-8 text-yellow-500" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Aristocrat Yield</p>
                <p className="text-2xl font-bold">
                  {aristocrats.length > 0
                    ? (aristocrats.reduce((sum, stock) => sum + stock.dividendYield, 0) / aristocrats.length).toFixed(2)
                    : '0.00'
                  }%
                </p>
                <p className="text-sm text-green-600">Quality income</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">REITs Analyzed</p>
                <p className="text-2xl font-bold">{reitAnalysis?.reits.length || 0}</p>
                <p className="text-sm text-muted-foreground">Real estate income</p>
              </div>
              <Building2 className="h-8 w-8 text-blue-500" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Target Monthly</p>
                <p className="text-2xl font-bold">${targetMonthly}</p>
                <p className="text-sm text-muted-foreground">Income goal</p>
              </div>
              <Target className="h-8 w-8 text-purple-500" />
            </div>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="aristocrats" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="aristocrats">Dividend Aristocrats</TabsTrigger>
            <TabsTrigger value="ladder">Dividend Ladder</TabsTrigger>
            <TabsTrigger value="reits">REITs</TabsTrigger>
            <TabsTrigger value="calculator">Income Calculator</TabsTrigger>
          </TabsList>

          <TabsContent value="aristocrats" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Crown className="h-5 w-5 text-yellow-500 mr-2" />
                S&P 500 Dividend Aristocrats
              </h3>
              <p className="text-muted-foreground mb-6">
                Companies with 25+ consecutive years of dividend increases. These are the gold standard for dividend investing.
              </p>

              {aristocrats.length > 0 && (
                <div className="space-y-4">
                  {/* Yield Chart */}
                  <div className="h-64 mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={aristocrats.slice(0, 10)}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="symbol" />
                        <YAxis />
                        <Tooltip
                          formatter={(value, name) => [`${Number(value).toFixed(2)}%`, 'Dividend Yield']}
                          labelFormatter={(label) => `${label}`}
                        />
                        <Bar dataKey="dividendYield" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Aristocrats Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4">Rank</th>
                          <th className="text-left py-3 px-4">Symbol</th>
                          <th className="text-left py-3 px-4">Company</th>
                          <th className="text-right py-3 px-4">Price</th>
                          <th className="text-right py-3 px-4">Yield</th>
                          <th className="text-right py-3 px-4">Annual Dividend</th>
                          <th className="text-right py-3 px-4">Years</th>
                          <th className="text-center py-3 px-4">Rating</th>
                          <th className="text-center py-3 px-4">Recommendation</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aristocrats.map((stock) => (
                          <tr key={stock.symbol} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-4">
                              <div className="flex items-center">
                                {stock.aristocratRank <= 3 && (
                                  <Crown className="h-4 w-4 text-yellow-500 mr-1" />
                                )}
                                <span className="font-medium">#{stock.aristocratRank}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-medium">{stock.symbol}</td>
                            <td className="py-3 px-4">{stock.name}</td>
                            <td className="py-3 px-4 text-right">{formatCurrency(stock.currentPrice)}</td>
                            <td className={`py-3 px-4 text-right font-medium ${getYieldColor(stock.dividendYield)}`}>
                              {stock.dividendYield.toFixed(2)}%
                            </td>
                            <td className="py-3 px-4 text-right">{formatCurrency(stock.annualDividend)}</td>
                            <td className="py-3 px-4 text-right">
                              <Badge variant="outline">{stock.consecutiveYears}</Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="secondary">{stock.sustainabilityScore}</Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge className={getRecommendationColor(stock.recommendation)}>
                                {stock.recommendation}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="ladder" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4">Dividend Ladder Strategy</h3>
              <p className="text-muted-foreground mb-6">
                Build a diversified dividend portfolio to generate consistent monthly income.
              </p>

              {/* Configuration */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <Label htmlFor="targetMonthly">Target Monthly Income</Label>
                  <Input
                    id="targetMonthly"
                    type="number"
                    value={targetMonthly}
                    onChange={(e) => setTargetMonthly(e.target.value)}
                    placeholder="1000"
                  />
                </div>
                <div>
                  <Label htmlFor="riskLevel">Risk Level</Label>
                  <Select value={riskLevel} onValueChange={(value: any) => setRiskLevel(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="conservative">Conservative (3.5% yield)</SelectItem>
                      <SelectItem value="moderate">Moderate (4.5% yield)</SelectItem>
                      <SelectItem value="aggressive">Aggressive (6.0% yield)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button onClick={generateDividendLadder} className="w-full">
                    Generate Strategy
                  </Button>
                </div>
              </div>

              {/* Dividend Ladder Results */}
              {dividendLadder && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Required Investment</p>
                        <p className="text-2xl font-bold">{formatCurrency(dividendLadder.requiredInvestment)}</p>
                      </div>
                    </Card>
                    <Card className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Target Yield</p>
                        <p className="text-2xl font-bold text-green-600">{dividendLadder.targetYield.toFixed(1)}%</p>
                      </div>
                    </Card>
                    <Card className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Annual Income</p>
                        <p className="text-2xl font-bold">{formatCurrency(dividendLadder.totalAnnualIncome)}</p>
                      </div>
                    </Card>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4">Symbol</th>
                          <th className="text-left py-3 px-4">Company</th>
                          <th className="text-right py-3 px-4">Allocation</th>
                          <th className="text-right py-3 px-4">Shares</th>
                          <th className="text-right py-3 px-4">Annual Income</th>
                          <th className="text-right py-3 px-4">Yield</th>
                          <th className="text-center py-3 px-4">Frequency</th>
                          <th className="text-center py-3 px-4">Sector</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dividendLadder.recommendations.map((rec) => (
                          <tr key={rec.symbol} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-4 font-medium">{rec.symbol}</td>
                            <td className="py-3 px-4">{rec.name}</td>
                            <td className="py-3 px-4 text-right">{formatCurrency(rec.allocation)}</td>
                            <td className="py-3 px-4 text-right">{rec.shares}</td>
                            <td className="py-3 px-4 text-right">{formatCurrency(rec.annualIncome)}</td>
                            <td className={`py-3 px-4 text-right font-medium ${getYieldColor(rec.yield)}`}>
                              {rec.yield.toFixed(2)}%
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="outline">{rec.frequency}</Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="secondary">{rec.sector}</Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="reits" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <Building2 className="h-5 w-5 text-blue-500 mr-2" />
                REIT Dividend Analysis
              </h3>
              <p className="text-muted-foreground mb-6">
                Real Estate Investment Trusts often provide monthly dividends and inflation protection.
              </p>

              {reitAnalysis && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Average REIT Yield</p>
                        <p className="text-2xl font-bold text-blue-600">
                          {reitAnalysis.averageYield.toFixed(2)}%
                        </p>
                      </div>
                    </Card>
                    <Card className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">Total Market Cap</p>
                        <p className="text-2xl font-bold">
                          ${(reitAnalysis.totalMarketCap / 1000000000).toFixed(1)}B
                        </p>
                      </div>
                    </Card>
                    <Card className="p-4">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">REITs Analyzed</p>
                        <p className="text-2xl font-bold">{reitAnalysis.reits.length}</p>
                      </div>
                    </Card>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4">Symbol</th>
                          <th className="text-left py-3 px-4">Name</th>
                          <th className="text-right py-3 px-4">Price</th>
                          <th className="text-right py-3 px-4">Yield</th>
                          <th className="text-right py-3 px-4">Annual Dividend</th>
                          <th className="text-center py-3 px-4">Frequency</th>
                          <th className="text-center py-3 px-4">Sector</th>
                          <th className="text-right py-3 px-4">Market Cap</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reitAnalysis.reits.map((reit) => (
                          <tr key={reit.symbol} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-4 font-medium">{reit.symbol}</td>
                            <td className="py-3 px-4">{reit.name}</td>
                            <td className="py-3 px-4 text-right">{formatCurrency(reit.price)}</td>
                            <td className={`py-3 px-4 text-right font-medium ${getYieldColor(reit.dividendYield)}`}>
                              {reit.dividendYield.toFixed(2)}%
                            </td>
                            <td className="py-3 px-4 text-right">{formatCurrency(reit.annualDividend)}</td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="outline">{reit.frequency}</Badge>
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="secondary">{reit.sector}</Badge>
                            </td>
                            <td className="py-3 px-4 text-right">
                              ${(reit.marketCap / 1000000000).toFixed(1)}B
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-6">
                    <h4 className="font-semibold mb-3">REIT Investment Benefits</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {reitAnalysis.recommendations.map((rec, index) => (
                        <div key={index} className="p-3 bg-blue-50 border-l-4 border-blue-400 rounded-r-lg">
                          <p className="text-sm">{rec}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="calculator" className="space-y-4">
            <Card className="p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center">
                <DollarSign className="h-5 w-5 text-green-500 mr-2" />
                Dividend Income Calculator
              </h3>
              <p className="text-muted-foreground mb-6">
                Calculate potential dividend income from your stock holdings.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-semibold">Portfolio Input</h4>
                  <div className="space-y-3">
                    <div>
                      <Label>Stock Symbol</Label>
                      <Input
                        value={selectedStock}
                        onChange={(e) => setSelectedStock(e.target.value.toUpperCase())}
                        placeholder="Enter stock symbol (e.g., AAPL)"
                      />
                    </div>
                    <div>
                      <Label>Number of Shares</Label>
                      <Input type="number" placeholder="100" />
                    </div>
                    <Button className="w-full">Add to Portfolio</Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold">Income Projection</h4>
                  <div className="space-y-3">
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground">Monthly Income</p>
                      <p className="text-2xl font-bold">$0.00</p>
                    </div>
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground">Annual Income</p>
                      <p className="text-2xl font-bold">$0.00</p>
                    </div>
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm text-muted-foreground">Portfolio Yield</p>
                      <p className="text-2xl font-bold">0.00%</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default DividendIncome;