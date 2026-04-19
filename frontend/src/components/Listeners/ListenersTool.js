import React, { useState, useEffect } from 'react';
import { listenersApi } from '../../services/api';
import { PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import './ListenersTool.css';

const SENTIMENT_COLORS = { positive: '#20c997', negative: '#dc3545', neutral: '#6c757d' };
const PLATFORMS = ['twitter', 'facebook', 'instagram', 'linkedin'];

function SentimentBadge({ sentiment }) {
  const colors = { positive: '#20c997', negative: '#dc3545', neutral: '#6c757d' };
  const icons = { positive: '😊', negative: '😠', neutral: '😐' };
  return (
    <span className="sentiment-badge" style={{ background: `${colors[sentiment]}20`, color: colors[sentiment] }}>
      {icons[sentiment]} {sentiment}
    </span>
  );
}

function MentionCard({ mention }) {
  return (
    <div className="mention-card">
      <div className="mention-card__header">
        <div className="mention-card__platform">{mention.platform}</div>
        <div className="mention-card__author">@{mention.author_username}</div>
        <SentimentBadge sentiment={mention.sentiment} />
        <div className="mention-card__time">
          {new Date(mention.mentioned_at).toLocaleDateString()}
        </div>
      </div>
      <div className="mention-card__content">{mention.content}</div>
      <div className="mention-card__engagement">
        {mention.engagement?.likes > 0 && <span>❤️ {mention.engagement.likes}</span>}
        {mention.engagement?.shares > 0 && <span>🔁 {mention.engagement.shares}</span>}
        {mention.engagement?.comments > 0 && <span>💬 {mention.engagement.comments}</span>}
        {mention.url && <a href={mention.url} target="_blank" rel="noopener noreferrer" className="mention-link">View →</a>}
      </div>
    </div>
  );
}

export default function ListenersTool() {
  const [listeners, setListeners] = useState([]);
  const [selectedListener, setSelectedListener] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ keyword: '', platforms: ['twitter', 'facebook'] });
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [listenersRes, dashRes] = await Promise.all([
        listenersApi.list(),
        listenersApi.dashboard(),
      ]);
      setListeners(listenersRes.data);
      setDashboard(dashRes.data);
    } catch (err) {
      toast.error('Failed to load social listening data');
    } finally {
      setLoading(false);
    }
  }

  async function loadListenerDetail(id) {
    try {
      const { data } = await listenersApi.get(id);
      setSelectedListener(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await listenersApi.create(createForm);
      setListeners(prev => [...prev, data]);
      await loadListenerDetail(data.id);
      await loadData();
      setShowCreateModal(false);
      setCreateForm({ keyword: '', platforms: ['twitter', 'facebook'] });
      toast.success(`Listening for "${data.keyword}"`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create listener');
    } finally {
      setSaving(false);
    }
  }

  async function handleRefresh(listenerId) {
    setRefreshing(true);
    try {
      const { data } = await listenersApi.refresh(listenerId);
      toast.success(data.message);
      await loadListenerDetail(listenerId);
      await loadData();
    } catch (err) {
      toast.error('Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this listener?')) return;
    try {
      await listenersApi.delete(id);
      setListeners(prev => prev.filter(l => l.id !== id));
      if (selectedListener?.id === id) setSelectedListener(null);
      await loadData();
      toast.success('Listener deleted');
    } catch (err) {
      toast.error('Failed to delete listener');
    }
  }

  function togglePlatform(p) {
    setCreateForm(f => ({
      ...f,
      platforms: f.platforms.includes(p) ? f.platforms.filter(x => x !== p) : [...f.platforms, p],
    }));
  }

  const pieData = dashboard ? [
    { name: 'Positive', value: dashboard.sentiment_breakdown.positive, color: SENTIMENT_COLORS.positive },
    { name: 'Negative', value: dashboard.sentiment_breakdown.negative, color: SENTIMENT_COLORS.negative },
    { name: 'Neutral', value: dashboard.sentiment_breakdown.neutral, color: SENTIMENT_COLORS.neutral },
  ] : [];

  const platformData = dashboard ? Object.entries(dashboard.platform_breakdown || {}).map(([k, v]) => ({
    platform: k, mentions: v
  })) : [];

  return (
    <div className="listeners-tool">
      <div className="listeners-tool__header">
        <div>
          <h2>Social Listening Dashboard</h2>
          <p className="subtitle">Track keyword mentions and sentiment across platforms</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>+ Add Keyword</button>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'dashboard' ? 'tab--active' : ''}`} onClick={() => setActiveTab('dashboard')}>📊 Overview</button>
        <button className={`tab ${activeTab === 'mentions' ? 'tab--active' : ''}`} onClick={() => setActiveTab('mentions')}>💬 Mentions</button>
        <button className={`tab ${activeTab === 'keywords' ? 'tab--active' : ''}`} onClick={() => setActiveTab('keywords')}>🔑 Keywords</button>
      </div>

      {loading ? (
        <div className="loading-state">Loading social listening data...</div>
      ) : (
        <>
          {activeTab === 'dashboard' && dashboard && (
            <div className="dashboard-tab">
              {/* KPI Cards */}
              <div className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-value">{dashboard.total_mentions}</div>
                  <div className="kpi-label">Total Mentions</div>
                </div>
                <div className="kpi-card kpi-card--positive">
                  <div className="kpi-value">{dashboard.sentiment_breakdown.positive}</div>
                  <div className="kpi-label">😊 Positive</div>
                </div>
                <div className="kpi-card kpi-card--negative">
                  <div className="kpi-value">{dashboard.sentiment_breakdown.negative}</div>
                  <div className="kpi-label">😠 Negative</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-value">{dashboard.sentiment_score > 0 ? '+' : ''}{dashboard.sentiment_score}%</div>
                  <div className="kpi-label">Sentiment Score</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-value">{dashboard.active_listeners}</div>
                  <div className="kpi-label">Active Keywords</div>
                </div>
              </div>

              {/* Charts */}
              <div className="charts-row">
                <div className="chart-card">
                  <div className="chart-title">Sentiment Distribution</div>
                  {dashboard.total_mentions > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`}>
                          {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="chart-empty">No data yet</div>
                  )}
                </div>
                <div className="chart-card">
                  <div className="chart-title">Mentions by Platform</div>
                  {platformData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={platformData}>
                        <XAxis dataKey="platform" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="mentions" fill="#3b5bdb" radius={[4,4,0,0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="chart-empty">No data yet</div>
                  )}
                </div>
              </div>

              <div className="tracked-keywords">
                <div className="tracked-keywords__title">Tracked Keywords</div>
                <div className="keyword-chips">
                  {dashboard.keywords.map(k => (
                    <span key={k} className="keyword-chip">{k}</span>
                  ))}
                  {dashboard.keywords.length === 0 && <span className="empty-chips">No keywords yet</span>}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mentions' && (
            <div className="mentions-tab">
              <div className="mentions-layout">
                <div className="listeners-sidebar">
                  <div className="listeners-sidebar__title">Keywords</div>
                  {listeners.map(l => (
                    <button
                      key={l.id}
                      className={`listener-btn ${selectedListener?.id === l.id ? 'listener-btn--active' : ''}`}
                      onClick={() => loadListenerDetail(l.id)}
                    >
                      <span>"{l.keyword}"</span>
                      <span className="listener-count">{l.mention_count}</span>
                    </button>
                  ))}
                  {listeners.length === 0 && <div className="empty-chips">Add keywords to start listening</div>}
                </div>
                <div className="mentions-feed">
                  {selectedListener ? (
                    <>
                      <div className="mentions-feed__header">
                        <span>Mentions for "{selectedListener.keyword}"</span>
                        <button className="btn btn--secondary btn--sm" disabled={refreshing} onClick={() => handleRefresh(selectedListener.id)}>
                          {refreshing ? '⏳' : '🔄'} Refresh
                        </button>
                      </div>
                      {(selectedListener.mentions || []).map(m => <MentionCard key={m.id} mention={m} />)}
                      {(!selectedListener.mentions?.length) && <div className="empty-chips">No mentions yet. Try refreshing.</div>}
                    </>
                  ) : (
                    <div className="empty-state">
                      <div className="empty-icon">💬</div>
                      <p>Select a keyword to view mentions</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'keywords' && (
            <div className="keywords-tab">
              <div className="keywords-list">
                {listeners.map(l => (
                  <div key={l.id} className="keyword-row">
                    <div className="keyword-row__keyword">"{l.keyword}"</div>
                    <div className="keyword-row__platforms">
                      {l.platforms.map(p => <span key={p} className="platform-tag">{p}</span>)}
                    </div>
                    <div className="keyword-row__count">{l.mention_count} mentions</div>
                    <div className="keyword-row__actions">
                      <button className="btn btn--secondary btn--sm" onClick={() => { loadListenerDetail(l.id); setActiveTab('mentions'); }}>View</button>
                      <button className="btn btn--danger btn--sm" onClick={() => handleDelete(l.id)}>Delete</button>
                    </div>
                  </div>
                ))}
                {listeners.length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">🔑</div>
                    <h3>No keywords tracked</h3>
                    <p>Add keywords to start monitoring social media mentions</p>
                    <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>+ Add Keyword</button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Add Keyword to Monitor</h3>
              <button className="modal__close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate} style={{ padding: '20px 24px' }}>
              <div className="form-group">
                <label>Keyword *</label>
                <input type="text" value={createForm.keyword} onChange={e => setCreateForm(f => ({ ...f, keyword: e.target.value }))} placeholder="e.g., your brand name" required />
              </div>
              <div className="form-group">
                <label>Monitor on Platforms</label>
                <div className="platform-checkboxes">
                  {PLATFORMS.map(p => (
                    <label key={p} className="platform-checkbox">
                      <input type="checkbox" checked={createForm.platforms.includes(p)} onChange={() => togglePlatform(p)} />
                      {p}
                    </label>
                  ))}
                </div>
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Adding...' : 'Start Listening'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
