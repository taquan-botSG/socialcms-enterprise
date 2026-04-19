import React, { useState, useEffect } from 'react';
import { apiGet } from '../../services/api';
import './AdvancedAnalytics.css';

const PLATFORMS = ['twitter', 'facebook', 'instagram', 'linkedin', 'rednote'];
const PLATFORM_ICONS = { twitter: '🐦', facebook: '📘', instagram: '📸', linkedin: '💼', rednote: '📕' };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function HeatmapCell({ score }) {
  const intensity = Math.round((score / 100) * 5);
  const colors = ['#f8f9fa', '#d0ebff', '#74c0fc', '#339af0', '#1971c2', '#1339be'];
  const bg = colors[intensity] || colors[0];
  return (
    <div
      className="heatmap-cell"
      style={{ background: bg }}
      title={`Score: ${score}`}
    >
      {score >= 80 && <span className="heatmap-star">★</span>}
    </div>
  );
}

function PostingHeatmap({ platform }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/advanced-analytics/heatmap?platform=${platform}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [platform]);

  if (loading) return <div className="loading-spinner">⏳ Loading heatmap...</div>;
  if (!data) return null;

  // Build 7x24 grid
  const grid = {};
  (data.heatmap || []).forEach(cell => {
    grid[`${cell.day}_${cell.hour}`] = cell.score;
  });

  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="heatmap-wrapper">
      <div className="heatmap-grid">
        <div className="heatmap-corner" />
        {hours.map(h => (
          <div key={h} className="heatmap-hour-label">
            {h % 3 === 0 ? `${h}h` : ''}
          </div>
        ))}
        {DAYS.map((day, dayIdx) => (
          <React.Fragment key={day}>
            <div className="heatmap-day-label">{day}</div>
            {hours.map(h => (
              <HeatmapCell key={h} score={grid[`${dayIdx}_${h}`] || 0} />
            ))}
          </React.Fragment>
        ))}
      </div>
      {data.best_times && data.best_times.length > 0 && (
        <div className="best-times">
          <strong>⭐ Best posting times:</strong>
          {data.best_times.slice(0, 3).map((bt, i) => (
            <span key={i} className="best-time-badge">
              {DAYS[bt.day]} {bt.hour}:00 ({bt.score})
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function AudienceInsightsPanel({ platform }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/advanced-analytics/audience?platform=${platform}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [platform]);

  if (loading) return <div className="loading-spinner">⏳ Loading insights...</div>;
  if (!data || !data.insight) return <div className="empty-state">No audience data available.</div>;

  const { insight } = data;
  const ages = insight.age_distribution || {};
  const genders = insight.gender_distribution || {};
  const interests = insight.top_interests || [];
  const locations = insight.top_locations || [];

  return (
    <div className="audience-grid">
      <div className="audience-card">
        <h4>👤 Age Distribution</h4>
        <div className="bar-chart">
          {Object.entries(ages).map(([age, pct]) => (
            <div key={age} className="bar-row">
              <span className="bar-label">{age}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              <span className="bar-value">{pct}%</span>
            </div>
          ))}
        </div>
      </div>

      <div className="audience-card">
        <h4>⚥ Gender Split</h4>
        <div className="donut-labels">
          {Object.entries(genders).map(([g, pct]) => (
            <div key={g} className="donut-label">
              <span className={`dot dot--${g}`} />
              <span className="donut-label-text">{g.charAt(0).toUpperCase() + g.slice(1)}</span>
              <span className="donut-label-pct">{pct}%</span>
            </div>
          ))}
        </div>
        <div className="gender-bar">
          <div style={{ width: `${genders.male || 0}%`, background: '#339af0' }} title={`Male ${genders.male}%`} />
          <div style={{ width: `${genders.female || 0}%`, background: '#f783ac' }} title={`Female ${genders.female}%`} />
          <div style={{ width: `${genders.other || 0}%`, background: '#69db7c' }} title={`Other ${genders.other}%`} />
        </div>
      </div>

      <div className="audience-card">
        <h4>💡 Top Interests</h4>
        <div className="interest-tags">
          {interests.slice(0, 6).map((item, i) => (
            <span key={i} className="interest-tag">
              {item.topic} <small>{item.pct}%</small>
            </span>
          ))}
        </div>
      </div>

      <div className="audience-card">
        <h4>🌍 Top Locations</h4>
        {locations.slice(0, 5).map((loc, i) => (
          <div key={i} className="bar-row">
            <span className="bar-label small">{loc.country}</span>
            <div className="bar-track">
              <div className="bar-fill bar-fill--green" style={{ width: `${Math.min(loc.pct, 100)}%` }} />
            </div>
            <span className="bar-value">{loc.pct}%</span>
          </div>
        ))}
      </div>

      <div className="audience-card span-2">
        <h4>🌟 Top Followers / Influencers</h4>
        <table className="followers-table">
          <thead>
            <tr><th>Handle</th><th>Followers</th><th>Engagement</th></tr>
          </thead>
          <tbody>
            {(data.top_followers || []).map((f, i) => (
              <tr key={i}>
                <td>{f.name}</td>
                <td>{f.followers.toLocaleString()}</td>
                <td>{f.engagement_rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ConversionPanel({ platform }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/advanced-analytics/conversion?platform=${platform}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [platform]);

  if (loading) return <div className="loading-spinner">⏳ Loading...</div>;
  if (!data) return null;

  return (
    <div className="conversion-panel">
      <div className="funnel-chart">
        {(data.funnel || []).map((stage, i) => (
          <div key={i} className="funnel-stage" style={{ width: `${Math.max(stage.rate, 15)}%` }}>
            <span className="funnel-label">{stage.stage}</span>
            <span className="funnel-value">{stage.count.toLocaleString()}</span>
            <span className="funnel-rate">{stage.rate}%</span>
          </div>
        ))}
      </div>

      <div className="ctr-table-wrapper">
        <h4>📊 CTR by Content Type</h4>
        <table className="ctr-table">
          <thead>
            <tr><th>Type</th><th>CTR</th><th>Avg Conversions</th></tr>
          </thead>
          <tbody>
            {(data.content_ctr || []).map((row, i) => (
              <tr key={i}>
                <td>{row.content_type}</td>
                <td className="metric-badge">{row.ctr}%</td>
                <td>{row.avg_conversions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EngagementPanel({ platform }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/advanced-analytics/engagement?platform=${platform}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [platform]);

  if (loading) return <div className="loading-spinner">⏳ Loading...</div>;
  if (!data) return null;

  const byType = data.by_type || {};
  const ICONS = { reply: '💬', share: '🔁', save: '🔖', repost: '♻️', like: '❤️', click: '👆' };

  return (
    <div className="engagement-panel">
      <div className="engagement-summary">
        {Object.entries(byType).map(([type, count]) => (
          <div key={type} className="engagement-stat">
            <span className="engagement-icon">{ICONS[type] || '📊'}</span>
            <span className="engagement-count">{count.toLocaleString()}</span>
            <span className="engagement-label">{type.charAt(0).toUpperCase() + type.slice(1)}s</span>
          </div>
        ))}
      </div>

      <div className="engagement-trend">
        <h4>📈 7-Day Engagement Trend</h4>
        <div className="mini-chart">
          {(data.daily_trend || []).map((day, i) => {
            const total = (day.replies || 0) + (day.shares || 0) + (day.saves || 0) + (day.reposts || 0);
            const maxVal = 500;
            const height = Math.max(10, (total / maxVal) * 100);
            return (
              <div key={i} className="mini-bar-wrapper" title={`${day.date}: ${total} total`}>
                <div className="mini-bar" style={{ height: `${Math.min(height, 100)}%` }} />
                <span className="mini-label">{day.date.slice(5)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const TABS = [
  { id: 'heatmap', label: '🗓️ Posting Heatmap' },
  { id: 'audience', label: '👥 Audience Insights' },
  { id: 'engagement', label: '💬 Engagement Tracking' },
  { id: 'conversion', label: '🎯 Conversion Metrics' },
];

export default function AdvancedAnalyticsTool({ platform: propPlatform }) {
  const [activeTab, setActiveTab] = useState('heatmap');
  const [selectedPlatform, setSelectedPlatform] = useState(propPlatform || 'twitter');

  return (
    <div className="advanced-analytics">
      <div className="tool-header">
        <h2>📊 Advanced Analytics</h2>
        <p className="tool-subtitle">Deep insights — reach, engagement, audience, conversions</p>
      </div>

      <div className="platform-tabs">
        {PLATFORMS.map(p => (
          <button
            key={p}
            className={`platform-tab ${selectedPlatform === p ? 'active' : ''}`}
            onClick={() => setSelectedPlatform(p)}
          >
            {PLATFORM_ICONS[p]} {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <div className="analytics-tabs">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`analytics-tab ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="analytics-content">
        {activeTab === 'heatmap' && <PostingHeatmap platform={selectedPlatform} />}
        {activeTab === 'audience' && <AudienceInsightsPanel platform={selectedPlatform} />}
        {activeTab === 'engagement' && <EngagementPanel platform={selectedPlatform} />}
        {activeTab === 'conversion' && <ConversionPanel platform={selectedPlatform} />}
      </div>
    </div>
  );
}
