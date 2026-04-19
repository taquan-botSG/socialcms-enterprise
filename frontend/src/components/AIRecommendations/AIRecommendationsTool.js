import React, { useState, useEffect } from 'react';
import { apiGet, apiPost } from '../../services/api';
import toast from 'react-hot-toast';
import './AIRecommendations.css';

const PLATFORMS = ['twitter', 'facebook', 'instagram', 'linkedin', 'rednote'];
const PLATFORM_ICONS = { twitter: '🐦', facebook: '📘', instagram: '📸', linkedin: '💼', rednote: '📕' };
const ENGAGEMENT_COLORS = { 'Very High': '#2b8a3e', 'High': '#1971c2', 'Medium-High': '#5f3dc4', 'Medium': '#e67700', 'Low': '#c92a2a' };

function RecommendationCard({ rec, index }) {
  const [copied, setCopied] = useState(false);

  const copyHook = () => {
    navigator.clipboard.writeText(rec.hook).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="rec-card">
      <div className="rec-header">
        <span className="rec-number">#{index + 1}</span>
        <div className="rec-type">{rec.type}</div>
        <span
          className="rec-engagement"
          style={{ color: ENGAGEMENT_COLORS[rec.predicted_engagement] || '#495057' }}
        >
          🔥 {rec.predicted_engagement}
        </span>
      </div>
      <div className="rec-hook">
        <span className="rec-hook-label">Hook / Opening Line</span>
        <blockquote className="rec-hook-text">"{rec.hook}"</blockquote>
        <button className="copy-btn" onClick={copyHook}>{copied ? '✓ Copied!' : '📋 Copy'}</button>
      </div>
      <div className="rec-details">
        <div className="rec-detail">
          <span className="detail-icon">📱</span>
          <span><strong>Format:</strong> {rec.format}</span>
        </div>
        <div className="rec-detail">
          <span className="detail-icon">⏰</span>
          <span><strong>Best Time:</strong> {rec.best_time}</span>
        </div>
        <div className="rec-detail">
          <span className="detail-icon">💡</span>
          <span><strong>Why it works:</strong> {rec.reason}</span>
        </div>
      </div>
    </div>
  );
}

function ContentTypesPanel({ platform }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiGet(`/api/ai-recommendations/best-content-types?platform=${platform}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [platform]);

  if (loading) return <div className="loading-spinner">⏳ Analyzing...</div>;
  if (!data) return null;

  return (
    <div className="content-types-panel">
      <div className="top-performer-card">
        <span className="top-badge">🏆 Top Performer</span>
        <h3>{data.top_performer?.type}</h3>
        <div className="top-metrics">
          <div><strong>{data.top_performer?.avg_engagement}%</strong> avg engagement</div>
          <div><strong>{(data.top_performer?.avg_reach || 0).toLocaleString()}</strong> avg reach</div>
        </div>
        <span className="recommendation-tag">{data.top_performer?.recommendation}</span>
      </div>

      <div className="content-type-table">
        <h4>📊 All Content Types Performance</h4>
        {(data.content_performance || []).map((cp, i) => (
          <div key={i} className={`ct-row ${i === 0 ? 'top' : ''}`}>
            <div className="ct-rank">{i + 1}</div>
            <div className="ct-type">{cp.type}</div>
            <div className="ct-stats">
              <div className="ct-stat">
                <span className="ct-stat-val">{cp.avg_engagement}%</span>
                <span className="ct-stat-l">Avg ER</span>
              </div>
              <div className="ct-stat">
                <span className="ct-stat-val">{(cp.avg_reach || 0).toLocaleString()}</span>
                <span className="ct-stat-l">Avg Reach</span>
              </div>
              <div className="ct-stat">
                <span className="ct-stat-val">{cp.post_count}</span>
                <span className="ct-stat-l">Posts</span>
              </div>
            </div>
            <div className="ct-bar-wrap">
              <div className="ct-bar" style={{ width: `${Math.min((cp.avg_engagement / 10) * 100, 100)}%` }} />
            </div>
            <div className="ct-recommendation">{cp.recommendation}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomGenerator({ platform }) {
  const [goal, setGoal] = useState('increase engagement');
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await apiPost('/api/ai-recommendations/generate', { platform, goal, topic });
      setResult(res);
    } catch (e) {
      toast.error('Generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="custom-gen-panel">
      <h4>🤖 AI Content Generator</h4>
      <p className="panel-hint">Describe your goal and topic for a custom AI recommendation.</p>

      <div className="gen-form">
        <div className="form-group">
          <label>Goal</label>
          <select className="form-input" value={goal} onChange={e => setGoal(e.target.value)}>
            <option value="increase engagement">Increase Engagement</option>
            <option value="grow followers">Grow Followers</option>
            <option value="drive website traffic">Drive Website Traffic</option>
            <option value="build brand awareness">Build Brand Awareness</option>
            <option value="generate leads">Generate Leads</option>
            <option value="educate audience">Educate Audience</option>
          </select>
        </div>
        <div className="form-group">
          <label>Topic / Niche (optional)</label>
          <input
            className="form-input"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="E.g. social media marketing, AI tools, fashion..."
          />
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={loading}>
          {loading ? '🤖 Generating...' : '✨ Generate Recommendation'}
        </button>
      </div>

      {result && (
        <div className="gen-result">
          {result.ai_powered ? (
            <div className="ai-badge">🤖 AI-Powered by Claude</div>
          ) : (
            <div className="curated-badge">📚 Curated Recommendation</div>
          )}
          {typeof result.recommendation === 'string' ? (
            <div className="gen-text">{result.recommendation}</div>
          ) : (
            <RecommendationCard rec={result.recommendation} index={0} />
          )}
        </div>
      )}
    </div>
  );
}

export default function AIRecommendationsTool({ platform: propPlatform }) {
  const [platform, setPlatform] = useState(propPlatform || 'twitter');
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [aiPowered, setAiPowered] = useState(false);
  const [activeTab, setActiveTab] = useState('recommendations');

  const loadRecommendations = async () => {
    setLoading(true);
    try {
      const data = await apiGet(`/api/ai-recommendations?platform=${platform}`);
      setRecommendations(data.recommendations || []);
      setAiPowered(data.ai_powered || false);
    } catch (e) {
      toast.error('Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRecommendations(); }, [platform]);

  return (
    <div className="ai-recs-tool">
      <div className="tool-header">
        <h2>🤖 AI Content Recommendations</h2>
        <p className="tool-subtitle">Smart suggestions on what to post next, powered by analytics insights</p>
      </div>

      <div className="platform-tabs">
        {PLATFORMS.map(p => (
          <button
            key={p}
            className={`platform-tab ${platform === p ? 'active' : ''}`}
            onClick={() => setPlatform(p)}
          >
            {PLATFORM_ICONS[p]} {p.charAt(0).toUpperCase() + p.slice(1)}
          </button>
        ))}
      </div>

      <div className="analytics-tabs">
        <button className={`analytics-tab ${activeTab === 'recommendations' ? 'active' : ''}`} onClick={() => setActiveTab('recommendations')}>
          ✨ Top Recommendations
        </button>
        <button className={`analytics-tab ${activeTab === 'content-types' ? 'active' : ''}`} onClick={() => setActiveTab('content-types')}>
          📊 Content Performance
        </button>
        <button className={`analytics-tab ${activeTab === 'custom' ? 'active' : ''}`} onClick={() => setActiveTab('custom')}>
          🤖 Custom Generator
        </button>
      </div>

      {activeTab === 'recommendations' && (
        <>
          <div className="recs-toolbar">
            {aiPowered ? (
              <span className="ai-indicator">🤖 Powered by Claude AI</span>
            ) : (
              <span className="curated-indicator">📚 Curated Recommendations</span>
            )}
            <button className="btn btn-ghost btn-sm" onClick={loadRecommendations} disabled={loading}>
              🔄 Refresh
            </button>
          </div>
          {loading && <div className="loading-spinner">⏳ Analyzing your content...</div>}
          <div className="recommendations-grid">
            {recommendations.map((rec, i) => (
              <RecommendationCard key={i} rec={rec} index={i} />
            ))}
          </div>
        </>
      )}

      {activeTab === 'content-types' && <ContentTypesPanel platform={platform} />}
      {activeTab === 'custom' && <CustomGenerator platform={platform} />}
    </div>
  );
}
