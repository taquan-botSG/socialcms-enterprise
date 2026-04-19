import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { analyticsApi } from '../../services/api';
import { PLATFORMS, getPlatform } from '../../utils/platforms';
import toast from 'react-hot-toast';
import './AnalyticsTool.css';

const METRIC_CARDS = [
  { key: 'impressions', label: 'Impressions', icon: '👁️', color: '#3b5bdb' },
  { key: 'reach', label: 'Reach', icon: '📡', color: '#7950f2' },
  { key: 'likes', label: 'Likes', icon: '❤️', color: '#e64980' },
  { key: 'followers_gained', label: 'New Followers', icon: '👥', color: '#2f9e44' },
];

const COLORS = ['#3b5bdb', '#FF2442', '#FF4500', '#1DA1F2', '#0A66C2'];

export default function AnalyticsTool({ platform }) {
  const [overview, setOverview] = useState(null);
  const [byPlatform, setByPlatform] = useState([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = { days, platform: platform === 'all' ? undefined : platform };
      const [o, p] = await Promise.all([
        analyticsApi.overview(params),
        analyticsApi.byPlatform({ days }),
      ]);
      setOverview(o.data);
      setByPlatform(p.data.platforms || []);
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [platform, days]); // eslint-disable-line

  const platformInfo = getPlatform(platform);

  if (loading) {
    return (
      <div className="analytics-loading">
        <div className="spinner" />
        <p>Loading analytics...</p>
      </div>
    );
  }

  const totals = overview?.totals || {};
  const series = overview?.series || [];

  // Build chart data by date
  const dateMap = {};
  series.forEach((s) => {
    if (!dateMap[s.metric_date]) dateMap[s.metric_date] = { date: s.metric_date };
    dateMap[s.metric_date].impressions = (dateMap[s.metric_date].impressions || 0) + s.impressions;
    dateMap[s.metric_date].likes = (dateMap[s.metric_date].likes || 0) + s.likes;
    dateMap[s.metric_date].reach = (dateMap[s.metric_date].reach || 0) + s.reach;
  });
  const chartData = Object.values(dateMap).slice(-14);

  const pieData = byPlatform.map((p, i) => ({
    name: getPlatform(p.platform)?.name || p.platform,
    value: p.impressions,
    color: COLORS[i % COLORS.length],
  }));

  return (
    <div className="analytics">
      <div className="analytics__header">
        <div>
          <h2 className="analytics__title">📊 Analytics</h2>
          <p className="analytics__subtitle" style={{ color: platformInfo.color }}>
            {platformInfo.icon} {platformInfo.name} — Last {days} days
          </p>
        </div>
        <div className="analytics__controls">
          <select
            className="select"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="analytics__cards">
        {METRIC_CARDS.map((m) => (
          <div className="metric-card" key={m.key}>
            <div className="metric-card__icon" style={{ backgroundColor: `${m.color}15` }}>
              {m.icon}
            </div>
            <div>
              <div className="metric-card__value">
                {(totals[m.key] || 0).toLocaleString()}
              </div>
              <div className="metric-card__label">{m.label}</div>
            </div>
          </div>
        ))}
        <div className="metric-card">
          <div className="metric-card__icon" style={{ backgroundColor: '#e67700' + '20' }}>
            📈
          </div>
          <div>
            <div className="metric-card__value">
              {totals.avg_engagement_rate || 0}%
            </div>
            <div className="metric-card__label">Avg Engagement</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="analytics__charts">
        <div className="chart-card">
          <h3 className="chart-card__title">Impressions & Reach Over Time</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v?.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="impressions" stroke="#3b5bdb" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="reach" stroke="#7950f2" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-card__title">Engagement (Likes)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(v) => v?.slice(5)} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="likes" fill="#e64980" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Platform Breakdown */}
      <div className="analytics__charts">
        <div className="chart-card">
          <h3 className="chart-card__title">Platform Distribution (Impressions)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3 className="chart-card__title">Platform Comparison</h3>
          <div className="platform-table">
            <div className="platform-table__header">
              <span>Platform</span>
              <span>Impressions</span>
              <span>Engagement</span>
            </div>
            {byPlatform.map((p) => {
              const info = getPlatform(p.platform);
              return (
                <div className="platform-table__row" key={p.platform}>
                  <span style={{ color: info?.color }}>
                    {info?.icon} {info?.name || p.platform}
                  </span>
                  <span>{(p.impressions || 0).toLocaleString()}</span>
                  <span>{p.avg_engagement_rate || 0}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
