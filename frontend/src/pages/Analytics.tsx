import React, { useEffect, useMemo, useState } from 'react';
import { Card, Col, Row, Skeleton, Typography } from 'antd';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import type { ChartData, ChartOptions } from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import api from '../services/api';
import type { DashboardSummary } from '../types';

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, PointElement, Tooltip);

const { Title, Paragraph } = Typography;

const Analytics: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const response = await api.get<DashboardSummary>('/expenses/summary');
        setSummary(response.data);
      } finally {
        setLoading(false);
      }
    };

    fetchSummary();
    window.addEventListener('expenses-updated', fetchSummary);
    return () => window.removeEventListener('expenses-updated', fetchSummary);
  }, []);

  const trendData = useMemo<ChartData<'line'>>(
    () => ({
      labels: summary?.monthlyTrend.map((item) => item.label) || [],
      datasets: [
        {
          label: 'Monthly spend',
          data: summary?.monthlyTrend.map((item) => item.total) || [],
          fill: true,
          tension: 0.36,
          borderColor: '#60a5fa',
          backgroundColor: (context) => {
            const { chart } = context;
            const { ctx, chartArea } = chart;
            if (!chartArea) {
              return 'rgba(96, 165, 250, 0.24)';
            }
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, 'rgba(96, 165, 250, 0.45)');
            gradient.addColorStop(1, 'rgba(15, 23, 42, 0.03)');
            return gradient;
          },
        },
      ],
    }),
    [summary],
  );

  const categoryData = useMemo<ChartData<'bar'>>(
    () => ({
      labels: Object.keys(summary?.byCategory || {}),
      datasets: [
        {
          label: 'Category total',
          data: Object.values(summary?.byCategory || {}),
          borderRadius: 999,
          backgroundColor: (context) => {
            const { chart } = context;
            const { ctx, chartArea } = chart;
            if (!chartArea) {
              return '#8b5cf6';
            }
            const gradient = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0);
            gradient.addColorStop(0, '#60a5fa');
            gradient.addColorStop(1, '#8b5cf6');
            return gradient;
          },
        },
      ],
    }),
    [summary],
  );

  const chartOptions = useMemo<ChartOptions<'line' | 'bar'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: 'easeOutQuart',
      },
      plugins: {
        legend: {
          labels: { color: '#e2e8f0' },
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          borderColor: 'rgba(148, 163, 184, 0.2)',
          borderWidth: 1,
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

  if (loading || !summary) {
    return (
      <div className="stack-gap">
        <Skeleton active className="glass-card" paragraph={{ rows: 10 }} />
      </div>
    );
  }

  return (
    <div className="stack-gap">
      <Card className="glass-card hero-strip">
        <div>
          <Title level={2} style={{ marginBottom: 8 }}>
            Analytics
          </Title>
          <Paragraph className="muted-text" style={{ marginBottom: 0 }}>
            Premium chart styling with improved spacing, readable dark tooltips, and smooth motion on load.
          </Paragraph>
        </div>
      </Card>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={15}>
          <Card className="glass-card hover-lift" title="Monthly spending trend">
            <div style={{ height: 360 }}>
              <Line data={trendData} options={chartOptions as ChartOptions<'line'>} />
            </div>
          </Card>
        </Col>
        <Col xs={24} xl={9}>
          <Card className="glass-card hover-lift" title="Top categories this month">
            <div style={{ height: 360 }}>
              <Bar data={categoryData} options={chartOptions as ChartOptions<'bar'>} />
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Analytics;
