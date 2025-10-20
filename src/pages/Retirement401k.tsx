import React, { useState, useEffect } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { optimizer401kService } from '@/services/optimizer401kService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line } from 'recharts';
import { TrendingUp, DollarSign, Target, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';

interface Account401k {
  id: string;
  name: string;
  provider: string;
  balance: number;
  vested_balance: number;
  contribution_limit: number;
  employer_match: number;
  employer_match_limit: number;
  last_updated: string;
}

interface Fund {
  id: string;
  name: string;
  symbol: string;
  expense_ratio: number;
  category: string;
  allocation_percentage: number;
  balance: number;
  performance_1y: number;
  performance_5y: number;
  rating: number;
}

interface OptimizedAllocation {
  total_score: number;
  recommended_allocations: Array<{
    fund_id: string;
    fund_name: string;
    recommended_percentage: number;
    current_percentage: number;
    reason: string;
  }>;
  risk_analysis: {
    risk_level: string;
    expected_return: number;
    volatility: number;
    sharpe_ratio: number;
  };
  projections: {
    retirement_balance: number;
    monthly_income: number;
    replacement_ratio: number;
  };
}

const Retirement401k = () => {
  const [accounts, setAccounts] = useState<Account401k[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [funds, setFunds] = useState<Fund[]>([]);
  const [optimization, setOptimization] = useState<OptimizedAllocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [riskTolerance, setRiskTolerance] = useState<'conservative' | 'moderate' | 'aggressive'>('moderate');
  const [targetRetirementYears, setTargetRetirementYears] = useState(30);
  const [currentAge, setCurrentAge] = useState(35);
  const [targetIncome, setTargetIncome] = useState(80000);

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      loadAccountDetails(selectedAccount);
    }
  }, [selectedAccount]);

  const loadAccounts = async () => {
    try {
      setLoading(true);
      const accountsData = await optimizer401kService.get401kAccounts();
      setAccounts(accountsData);
      if (accountsData.length > 0) {
        setSelectedAccount(accountsData[0].id);
      }
    } catch (error) {
      console.error('Error loading 401k accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAccountDetails = async (accountId: string) => {
    try {
      const fundsData = await optimizer401kService.getAccountFunds(accountId);
      setFunds(fundsData);
    } catch (error) {
      console.error('Error loading account funds:', error);
    }
  };

  const optimizeAllocation = async () => {
    if (!selectedAccount) return;

    try {
      setOptimizing(true);
      const result = await optimizer401kService.optimizeAllocation(
        selectedAccount,
        riskTolerance,
        targetRetirementYears
      );
      setOptimization(result);
    } catch (error) {
      console.error('Error optimizing allocation:', error);
    } finally {
      setOptimizing(false);
    }
  };

  const currentAccount = accounts.find(acc => acc.id === selectedAccount);
  const totalBalance = currentAccount?.balance || 0;
  const vestedBalance = currentAccount?.vested_balance || 0;
  const vestingPercentage = totalBalance > 0 ? (vestedBalance / totalBalance) * 100 : 0;

  const allocationData = funds.map(fund => ({
    name: fund.symbol,
    value: fund.balance,
    percentage: fund.allocation_percentage
  }));

  const performanceData = funds.map(fund => ({
    name: fund.symbol,
    '1Y': fund.performance_1y,
    '5Y': fund.performance_5y,
    expense: fund.expense_ratio
  }));

  const projectionData = Array.from({ length: targetRetirementYears }, (_, i) => {
    const year = new Date().getFullYear() + i;
    const baseGrowth = Math.pow(1.07, i);
    const contribution = 22500; // 2024 limit
    const projectedBalance = (totalBalance + (contribution * i)) * baseGrowth;
    return {
      year,
      balance: projectedBalance,
      contributions: contribution * i
    };
  });

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  if (loading) {
    return (
      <PageLayout title="401(k) Retirement Planning">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading 401(k) accounts...</div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="401(k) Retirement Planning">
      <div className="space-y-6">
        {/* Account Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Account Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div>
                <Label htmlFor="account-select">Select Account</Label>
                <Select value={selectedAccount} onValueChange={setSelectedAccount}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map(account => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} - {account.provider}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="risk-tolerance">Risk Tolerance</Label>
                <Select value={riskTolerance} onValueChange={(value: 'conservative' | 'moderate' | 'aggressive') => setRiskTolerance(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conservative">Conservative</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="aggressive">Aggressive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="retirement-years">Years to Retirement</Label>
                <Input
                  id="retirement-years"
                  type="number"
                  value={targetRetirementYears}
                  onChange={(e) => setTargetRetirementYears(Number(e.target.value))}
                  min="1"
                  max="50"
                />
              </div>

              <div className="flex items-end">
                <Button
                  onClick={optimizeAllocation}
                  disabled={optimizing || !selectedAccount}
                  className="w-full"
                >
                  {optimizing ? 'Optimizing...' : 'Optimize Portfolio'}
                </Button>
              </div>
            </div>

            {currentAccount && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="text-sm text-blue-600 font-medium">Total Balance</div>
                  <div className="text-2xl font-bold text-blue-900">${totalBalance.toLocaleString()}</div>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="text-sm text-green-600 font-medium">Vested Balance</div>
                  <div className="text-2xl font-bold text-green-900">${vestedBalance.toLocaleString()}</div>
                  <div className="text-xs text-green-600">{vestingPercentage.toFixed(1)}% vested</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="text-sm text-purple-600 font-medium">Annual Limit</div>
                  <div className="text-2xl font-bold text-purple-900">${currentAccount.contribution_limit.toLocaleString()}</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="funds">Fund Analysis</TabsTrigger>
            <TabsTrigger value="optimization">Optimization</TabsTrigger>
            <TabsTrigger value="projections">Projections</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Current Allocation</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={allocationData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percentage }) => `${name} ${percentage.toFixed(1)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {allocationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Value']} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Vesting Progress</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span>Vesting Progress</span>
                      <span>{vestingPercentage.toFixed(1)}%</span>
                    </div>
                    <Progress value={vestingPercentage} className="w-full" />
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-6">
                    <div>
                      <div className="text-sm text-muted-foreground">Vested Amount</div>
                      <div className="text-lg font-semibold">${vestedBalance.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Unvested Amount</div>
                      <div className="text-lg font-semibold">${(totalBalance - vestedBalance).toLocaleString()}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="funds" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Fund Performance & Expenses</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="1Y" fill="#8884d8" name="1 Year Return %" />
                      <Bar dataKey="5Y" fill="#82ca9d" name="5 Year Return %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2">Fund</th>
                        <th className="text-right py-2">Balance</th>
                        <th className="text-right py-2">Allocation</th>
                        <th className="text-right py-2">1Y Return</th>
                        <th className="text-right py-2">Expense Ratio</th>
                        <th className="text-right py-2">Rating</th>
                      </tr>
                    </thead>
                    <tbody>
                      {funds.map((fund) => (
                        <tr key={fund.id} className="border-b">
                          <td className="py-3">
                            <div>
                              <div className="font-medium">{fund.symbol}</div>
                              <div className="text-sm text-muted-foreground">{fund.name}</div>
                            </div>
                          </td>
                          <td className="py-3 text-right">${fund.balance.toLocaleString()}</td>
                          <td className="py-3 text-right">{fund.allocation_percentage.toFixed(1)}%</td>
                          <td className={`py-3 text-right ${fund.performance_1y >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {fund.performance_1y >= 0 ? '+' : ''}{fund.performance_1y.toFixed(2)}%
                          </td>
                          <td className="py-3 text-right">{fund.expense_ratio.toFixed(2)}%</td>
                          <td className="py-3 text-right">
                            <Badge variant={fund.rating >= 4 ? 'default' : fund.rating >= 3 ? 'secondary' : 'destructive'}>
                              {fund.rating}/5
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="optimization" className="space-y-4">
            {optimization ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="w-5 h-5" />
                      Optimization Score
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <div className="text-4xl font-bold text-blue-600">{optimization.total_score}/100</div>
                      <div className="text-sm text-muted-foreground">Portfolio Score</div>
                    </div>

                    <div className="mt-6 space-y-4">
                      <div className="flex justify-between">
                        <span>Risk Level</span>
                        <Badge>{optimization.risk_analysis.risk_level}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Expected Return</span>
                        <span className="font-medium">{optimization.risk_analysis.expected_return.toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Volatility</span>
                        <span className="font-medium">{optimization.risk_analysis.volatility.toFixed(2)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sharpe Ratio</span>
                        <span className="font-medium">{optimization.risk_analysis.sharpe_ratio.toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recommended Changes</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {optimization.recommended_allocations.map((rec, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                        <div>
                          <div className="font-medium">{rec.fund_name}</div>
                          <div className="text-sm text-muted-foreground">{rec.reason}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">
                            {rec.current_percentage.toFixed(1)}% → {rec.recommended_percentage.toFixed(1)}%
                          </div>
                          <div className={`text-sm ${rec.recommended_percentage > rec.current_percentage ? 'text-green-600' : 'text-red-600'}`}>
                            {rec.recommended_percentage > rec.current_percentage ? '+' : ''}{(rec.recommended_percentage - rec.current_percentage).toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center h-64">
                  <AlertTriangle className="w-12 h-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Click "Optimize Portfolio" to see recommendations</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="projections" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Balance Projection
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={projectionData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="year" />
                        <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`} />
                        <Tooltip formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Balance']} />
                        <Line type="monotone" dataKey="balance" stroke="#8884d8" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {optimization && (
                <Card>
                  <CardHeader>
                    <CardTitle>Retirement Projections</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div className="p-4 bg-green-50 rounded-lg">
                        <div className="text-sm text-green-600 font-medium">Projected Balance</div>
                        <div className="text-2xl font-bold text-green-900">
                          ${optimization.projections.retirement_balance.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <div className="text-sm text-blue-600 font-medium">Monthly Income</div>
                        <div className="text-2xl font-bold text-blue-900">
                          ${optimization.projections.monthly_income.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-4 bg-purple-50 rounded-lg">
                        <div className="text-sm text-purple-600 font-medium">Income Replacement</div>
                        <div className="text-2xl font-bold text-purple-900">
                          {optimization.projections.replacement_ratio.toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 p-4 border rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        {optimization.projections.replacement_ratio >= 80 ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-yellow-600" />
                        )}
                        <span className="font-medium">Retirement Readiness</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {optimization.projections.replacement_ratio >= 80
                          ? "You're on track for a comfortable retirement!"
                          : "Consider increasing contributions to reach the 80% replacement target."
                        }
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default Retirement401k;