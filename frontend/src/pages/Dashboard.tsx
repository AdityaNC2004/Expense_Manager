import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  InputNumber,
  List,
  Progress,
  Row,
  Skeleton,
  Space,
  Statistic,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DollarCircleOutlined,
  RiseOutlined,
  WalletOutlined,
} from '@ant-design/icons';
import {
  ArcElement,
  CategoryScale,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  Chart as ChartJS,
} from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { Doughnut, Line } from 'react-chartjs-2';
import dayjs from 'dayjs';
import api from '../services/api';
import type { DashboardSummary } from '../types';
import { openPrintableSummary } from '../utils/export';

ChartJS.register(ArcElement, CategoryScale, Filler, Legend, LineElement, LinearScale, PointElement, Tooltip);

const { Title, Text, Paragraph } = Typography;

const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [budgetInput, setBudgetInput] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingBudget, setSavingBudget] = useState(false);
  const categoryChartRef = useRef<ChartJS<'doughnut'> | null>(null);
  const trendChartRef = useRef<ChartJS<'line'> | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get<DashboardSummary>('/expenses/summary');
      setSummary(response.data);
      setBudgetInput(response.data.budget.monthlyLimit);
    } catch {
      message.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const handler = () => {
      fetchData();
    };

    window.addEventListener('expenses-updated', handler);
    window.addEventListener('budget-updated', handler);

    return () => {
      window.removeEventListener('expenses-updated', handler);
      window.removeEventListener('budget-updated', handler);
    };
  }, []);

  const saveBudget = async () => {
    if (!budgetInput || budgetInput <= 0) {
      message.warning('Enter a valid monthly budget');
      return;
    }

    try {
      setSavingBudget(true);
      await api.post('/budgets', {
        monthlyLimit: budgetInput,
        month: summary?.month,
        year: summary?.year,
      });
      message.success('Monthly budget updated');
      window.dispatchEvent(new Event('budget-updated'));
    } catch {
      message.error('Failed to save budget');
    } finally {
      setSavingBudget(false);
    }
  };

  const categoryChartData = useMemo<ChartData<'doughnut'>>(() => {
    const entries = Object.entries(summary?.byCategory || {});

    return {
      labels: entries.map(([label]) => label),
      datasets: [
        {
          data: entries.map(([, value]) => value),
          borderWidth: 0,
          backgroundColor: ['#60a5fa', '#818cf8', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#38bdf8'],
          hoverOffset: 8,
        },
      ],
    };
  }, [summary]);

  const trendChartData = useMemo<ChartData<'line'>>(
    () => ({
      labels: summary?.monthlyTrend.map((point) => point.label) || [],
      datasets: [
        {
          label: 'Monthly spend',
          data: summary?.monthlyTrend.map((point) => point.total) || [],
          fill: true,
          tension: 0.35,
          borderColor: '#8b5cf6',
          pointRadius: 4,
          pointHoverRadius: 6,
          backgroundColor: (context) => {
            const chart = context.chart;
            const { ctx, chartArea } = chart;
            if (!chartArea) {
              return 'rgba(139, 92, 246, 0.24)';
            }
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, 'rgba(139, 92, 246, 0.42)');
            gradient.addColorStop(1, 'rgba(15, 23, 42, 0.02)');
            return gradient;
          },
        },
      ],
    }),
    [summary],
  );

  const commonChartOptions = useMemo<ChartOptions<'line' | 'doughnut'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: 'easeOutQuart',
      },
      plugins: {
        legend: {
          labels: {
            color: '#e2e8f0',
            padding: 18,
          },
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          borderColor: 'rgba(148, 163, 184, 0.2)',
          borderWidth: 1,
          padding: 14,
        },
      },
      scales: {
        x: {
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(148, 163, 184, 0.10)' },
        },
        y: {
          ticks: { color: '#94a3b8' },
          grid: { color: 'rgba(148, 163, 184, 0.10)' },
        },
      },
    }),
    [],
  );

  const exportPdfSummary = () => {
    if (!summary) {
      return;
    }

    const chartImages = [
      trendChartRef.current?.toBase64Image()
        ? { title: 'Monthly spending trend', dataUrl: trendChartRef.current.toBase64Image() }
        : null,
      categoryChartRef.current?.toBase64Image()
        ? { title: 'Category split', dataUrl: categoryChartRef.current.toBase64Image() }
        : null,
    ].filter(Boolean) as Array<{ title: string; dataUrl: string }>;

    openPrintableSummary({
      title: 'Expense summary',
      subtitle: `${dayjs().format('MMMM D, YYYY')} · ${summary.month}/${summary.year}`,
      sections: [
        {
          heading: 'Overview',
          content: `<p>Total spent this month: <strong>$${summary.totalSpent.toFixed(
            2,
          )}</strong></p><p>Remaining budget: <strong>$${(summary.budget.remaining ?? 0).toFixed(2)}</strong></p>`,
        },
        {
          heading: 'Insights',
          content: `<p>${summary.insights.summary}</p>`,
        },
        {
          heading: 'Recent transactions',
          content: `<ul>${summary.recentExpenses
            .map(
              (expense) =>
                `<li>${dayjs(expense.date).format('MMM D')} · ${expense.category} · $${expense.amount.toFixed(2)}</li>`,
            )
            .join('')}</ul>`,
        },
      ],
      chartImages,
    });
  };

  if (loading || !summary) {
    return (
      <div className="stack-gap">
        <Skeleton active paragraph={{ rows: 2 }} className="glass-card" />
        <Row gutter={[20, 20]}>
          {Array.from({ length: 4 }).map((_, index) => (
            <Col xs={24} md={12} xl={6} key={index}>
              <Card className="glass-card">
                <Skeleton active paragraph={{ rows: 2 }} />
              </Card>
            </Col>
          ))}
        </Row>
        <Card className="glass-card">
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    );
  }

  const budgetColor =
    summary.budget.status === 'danger' ? '#fb7185' : summary.budget.status === 'warning' ? '#fbbf24' : '#34d399';

  return (
    <div className="stack-gap">
      <div className="hero-strip glass-card">
        <div>
          <Text className="eyebrow">Smart financial dashboard</Text>
          <Title level={2} style={{ marginTop: 8, marginBottom: 8 }}>
            See where your money is moving before the month slips away.
          </Title>
          <Paragraph className="muted-text" style={{ maxWidth: 640, marginBottom: 0 }}>
            Budgets, recurring payments, category trends, and unusual-spend alerts now live in one premium workspace.
          </Paragraph>
        </div>

        <Space wrap>
          <Button size="large" className="glass-button" onClick={exportPdfSummary}>
            Export PDF Summary
          </Button>
        </Space>
      </div>

      <Row gutter={[20, 20]}>
        <Col xs={24} md={12} xl={6}>
          <Card className="glass-card metric-card hover-lift">
            <Statistic
              title="Total spent this month"
              value={summary.totalSpent}
              precision={2}
              prefix={<DollarCircleOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="glass-card metric-card hover-lift">
            <Statistic
              title="Remaining budget"
              value={summary.budget.remaining ?? 0}
              precision={2}
              prefix={<WalletOutlined />}
              valueStyle={{ color: budgetColor }}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="glass-card metric-card hover-lift">
            <Statistic
              title="Top category"
              value={summary.insights.topCategory.category}
              prefix={<RiseOutlined />}
              suffix={`$${summary.insights.topCategory.total.toFixed(0)}`}
            />
          </Card>
        </Col>
        <Col xs={24} md={12} xl={6}>
          <Card className="glass-card metric-card hover-lift">
            <Statistic
              title="Month-over-month"
              value={summary.insights.monthlyChange.percentage}
              precision={1}
              suffix="%"
              prefix={
                summary.insights.monthlyChange.direction === 'increase' ? <ArrowUpOutlined /> : <ArrowDownOutlined />
              }
              valueStyle={{
                color: summary.insights.monthlyChange.direction === 'increase' ? '#fb7185' : '#34d399',
              }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={15}>
          <Card className="glass-card hover-lift" title="Spending trend">
            <div style={{ height: 320 }}>
              <Line ref={trendChartRef} data={trendChartData} options={commonChartOptions as ChartOptions<'line'>} />
            </div>
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card className="glass-card hover-lift" title="Category breakdown">
            <div style={{ height: 320 }}>
              {Object.keys(summary.byCategory).length > 0 ? (
                <Doughnut
                  ref={categoryChartRef}
                  data={categoryChartData}
                  options={{
                    ...(commonChartOptions as ChartOptions<'doughnut'>),
                    cutout: '68%',
                  }}
                />
              ) : (
                <div className="empty-chart">No spending categories yet.</div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={10}>
          <Card className="glass-card hover-lift" title="Budget tracking">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <div>
                <Text className="muted-text">Monthly budget</Text>
                <div className="budget-edit-row">
                  <InputNumber
                    value={budgetInput ?? undefined}
                    onChange={(value) => setBudgetInput(value)}
                    min={1}
                    prefix="$"
                    size="large"
                    style={{ width: '100%' }}
                  />
                  <Button type="primary" loading={savingBudget} onClick={saveBudget} className="gradient-button">
                    Save
                  </Button>
                </div>
              </div>

              <div>
                <Progress percent={Number(summary.budget.usagePercent.toFixed(0))} strokeColor={budgetColor} trailColor="rgba(148, 163, 184, 0.16)" />
                <div className="budget-meta">
                  <Text className="muted-text">
                    Spent ${summary.budget.spent.toFixed(2)} of ${summary.budget.monthlyLimit?.toFixed(2) || '0.00'}
                  </Text>
                  <Tag color={summary.budget.status === 'danger' ? 'error' : summary.budget.status === 'warning' ? 'warning' : 'success'}>
                    {summary.budget.status.toUpperCase()}
                  </Tag>
                </div>
              </div>

              {summary.notifications.map((notification) => (
                <Alert
                  key={notification.id}
                  type={notification.level === 'danger' ? 'error' : notification.level === 'warning' ? 'warning' : 'info'}
                  showIcon
                  message={notification.title}
                  description={notification.description}
                />
              ))}
            </Space>
          </Card>
        </Col>

        <Col xs={24} xl={14}>
          <Card className="glass-card hover-lift" title="Smart insights">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <Paragraph style={{ fontSize: 16, marginBottom: 0 }}>{summary.insights.summary}</Paragraph>
              <div className="insight-grid">
                <div className="insight-pill">
                  <Text className="muted-text">Highest spending category</Text>
                  <Title level={4} style={{ margin: '8px 0 0' }}>
                    {summary.insights.topCategory.category}
                  </Title>
                </div>
                <div className="insight-pill">
                  <Text className="muted-text">Monthly movement</Text>
                  <Title level={4} style={{ margin: '8px 0 0' }}>
                    {summary.insights.monthlyChange.direction === 'increase' ? 'Up' : 'Down'}{' '}
                    {summary.insights.monthlyChange.percentage.toFixed(1)}%
                  </Title>
                </div>
              </div>
            </Space>
          </Card>
        </Col>
      </Row>

      <Card className="glass-card hover-lift" title="Recent transactions">
        <List
          itemLayout="horizontal"
          dataSource={summary.recentExpenses}
          renderItem={(item) => (
            <List.Item>
              <List.Item.Meta
                title={
                  <Space>
                    <Text strong>{item.category}</Text>
                    {item.recurringFlag && <Tag color="processing">Recurring</Tag>}
                  </Space>
                }
                description={<Text className="muted-text">{item.notes || 'No notes added'}</Text>}
              />
              <div className="transaction-amount">
                <strong>${item.amount.toFixed(2)}</strong>
                <Text className="muted-text">{dayjs(item.date).format('MMM D, YYYY')}</Text>
              </div>
            </List.Item>
          )}
        />
      </Card>
    </div>
  );
};

export default Dashboard;
