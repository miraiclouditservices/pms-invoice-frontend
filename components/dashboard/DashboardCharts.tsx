'use client';

import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export const getRootToken = (name: string, fallback: string) => {
  if (typeof window === 'undefined') return fallback;
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
};

const formatCompactINR = (value: number | string) => {
  const num = Number(value) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${num}`;
};

const sumArray = (arr?: number[]) =>
  Array.isArray(arr) ? arr.reduce((acc, n) => acc + (Number(n) || 0), 0) : 0;

export interface DashboardThemeTokens {
  primary: string;
  success: string;
  warning: string;
  danger: string;
  secondary: string;
  border: string;
  cardBg: string;
  sidebarBg: string;
}

export const readDashboardTheme = (): DashboardThemeTokens => ({
  primary: getRootToken('--pms-primary', '#2563EB'),
  success: getRootToken('--pms-success', '#16A34A'),
  warning: getRootToken('--pms-warning', '#F59E0B'),
  danger: getRootToken('--pms-danger', '#DC2626'),
  secondary: getRootToken('--pms-secondary', '#64748B'),
  border: getRootToken('--pms-border', '#E2E8F0'),
  cardBg: getRootToken('--pms-card-bg', '#FFFFFF'),
  sidebarBg: getRootToken('--pms-sidebar-bg', '#0F172A'),
});

interface DonutCardProps {
  title: string;
  subtitle: string;
  badge: string;
  labels: string[];
  values: number[];
  colors: string[];
  surfaceColor: string;
  centerLabel: string;
}

export const DonutMetricCard: React.FC<DonutCardProps> = React.memo(({
  title,
  subtitle,
  badge,
  labels,
  values,
  colors,
  surfaceColor,
  centerLabel,
}) => {
  const total = sumArray(values);
  const isEmpty = total === 0;

  const chartData = useMemo(
    () => ({
      labels: isEmpty ? ['No data'] : labels,
      datasets: [
        {
          data: isEmpty ? [1] : values,
          backgroundColor: isEmpty ? [getRootToken('--pms-border', '#E2E8F0')] : colors,
          borderWidth: 2,
          borderColor: surfaceColor,
          hoverOffset: isEmpty ? 0 : 4,
        },
      ],
    }),
    [isEmpty, labels, values, colors, surfaceColor]
  );

  const options: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '74%',
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: !isEmpty,
          backgroundColor: getRootToken('--pms-sidebar-bg', '#0F172A'),
          titleColor: surfaceColor,
          bodyColor: surfaceColor,
          padding: 10,
          cornerRadius: 8,
          displayColors: true,
          boxPadding: 4,
        },
      },
    }),
    [isEmpty, surfaceColor]
  );

  return (
    <article className="dash-card dash-chart-card">
      <div className="dash-card-head">
        <div>
          <h3 className="dash-card-title">{title}</h3>
          <p className="dash-card-sub">{subtitle}</p>
        </div>
        <span className="dash-meta-pill">{badge}</span>
      </div>

      <div className="dash-donut-wrap">
        <div className="dash-donut-canvas">
          <Doughnut data={chartData} options={options} />
          <div className="dash-donut-center" aria-hidden="true">
            <span className="dash-donut-total">{total}</span>
            <span className="dash-donut-caption">{centerLabel}</span>
          </div>
        </div>
      </div>

      <div className="dash-legend">
        {labels.map((label, idx) => (
          <div key={label} className="dash-legend-item">
            <span className="dash-legend-left">
              <span
                className="dash-legend-dot"
                style={{ backgroundColor: colors[idx % colors.length] }}
                aria-hidden="true"
              />
              <span className="dash-legend-label">{label}</span>
            </span>
            <span className="dash-legend-val">{values[idx] ?? 0}</span>
          </div>
        ))}
      </div>
    </article>
  );
});

DonutMetricCard.displayName = 'DonutMetricCard';

interface VisitorTrafficChartProps {
  theme: DashboardThemeTokens;
}

export const VisitorTrafficChart: React.FC<VisitorTrafficChartProps> = React.memo(({ theme }) => {
  const visitorTrendData = useMemo(
    () => ({
      labels: ['9 AM', '11 AM', '1 PM', '3 PM', '5 PM', '7 PM', '9 PM'],
      datasets: [
        {
          label: 'Gate Passes / Visitors',
          data: [2, 7, 14, 9, 18, 11, 4],
          fill: true,
          borderColor: theme.primary,
          borderWidth: 2,
          backgroundColor: (context: any) => {
            const chart = context.chart;
            const { ctx, chartArea } = chart;
            if (!chartArea) return 'transparent';
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, `${theme.primary}22`);
            gradient.addColorStop(1, `${theme.primary}00`);
            return gradient;
          },
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: theme.cardBg,
          pointBorderColor: theme.primary,
          pointBorderWidth: 2,
        },
      ],
    }),
    [theme]
  );

  const visitorTrendOptions: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.sidebarBg,
          titleColor: theme.cardBg,
          bodyColor: theme.cardBg,
          padding: 10,
          cornerRadius: 8,
          displayColors: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: theme.border },
          ticks: { font: { size: 11 }, color: theme.secondary, maxTicksLimit: 5 },
        },
        x: {
          border: { display: false },
          grid: { display: false },
          ticks: { font: { size: 11 }, color: theme.secondary },
        },
      },
    }),
    [theme]
  );

  return (
    <div className="dash-line-canvas">
      <Line data={visitorTrendData} options={visitorTrendOptions} />
    </div>
  );
});

VisitorTrafficChart.displayName = 'VisitorTrafficChart';

interface CollectionsBarChartProps {
  labels: string[];
  values: number[];
  theme: DashboardThemeTokens;
}

export const CollectionsBarChart: React.FC<CollectionsBarChartProps> = React.memo(({
  labels,
  values,
  theme,
}) => {
  const total = sumArray(values);

  const chartData = useMemo(
    () => ({
      labels,
      datasets: [
        {
          label: 'Amount (₹)',
          data: values,
          backgroundColor: [theme.sidebarBg, theme.success, theme.warning],
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 38,
        },
      ],
    }),
    [labels, values, theme]
  );

  const options: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: theme.sidebarBg,
          titleColor: theme.cardBg,
          bodyColor: theme.cardBg,
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => ` ${formatCompactINR(Number(ctx.parsed.y || 0))}`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: total === 0 ? 1000 : undefined,
          border: { display: false, dash: [4, 4] },
          grid: { color: theme.border },
          ticks: {
            font: { size: 11 },
            color: theme.secondary,
            maxTicksLimit: 5,
            callback: (val) => formatCompactINR(Number(val)),
          },
        },
        x: {
          border: { display: false },
          grid: { display: false },
          ticks: { font: { size: 11, weight: 500 }, color: theme.secondary },
        },
      },
    }),
    [total, theme]
  );

  return (
    <div className="dash-bar-canvas">
      <Bar data={chartData} options={options} />
    </div>
  );
});

CollectionsBarChart.displayName = 'CollectionsBarChart';
