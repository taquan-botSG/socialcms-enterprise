import React, { useState, useEffect } from 'react';
import { apiGet, apiPost, apiDelete } from '../../services/api';
import toast from 'react-hot-toast';
import './Competitors.css';

const PLATFORM_ICONS = { twitter: '🐦', facebook: '📘', instagram: '📸', linkedin: '💼', rednote: '📕', all: '🌐' };

function CompetitorCard({ comp, onDelete }) {
  return (
    <div className="competitor-card">
      <div className="comp-header">
        <div className="comp-avatar">{comp.name.charAt(0)}</div>
        <div className="comp-info">
          <h4>{comp.name}</h4>
          <span className="comp-handle">{comp.handle}</span>
          <span className="comp-platform">{PLATFORM_ICONS[comp.platform]} {comp.platform}</span>
        </div>
        <button className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(comp)}>🗑️</button>
      </div>
      <div className="comp-metrics">
        <div className="comp-metric">
          <span className="comp-metric-value">{(comp.followers || 0).toLocaleString()}</span>
          <span className="comp-metric-label">Followers</span>
        </div>
        <div className="comp-metric">
          <span className="comp-metric-value">{comp.avg_engagement_rate}%</span>
          <span className="comp-metric-label">Avg ER</span>
        </div>
        <div className="comp-metric">
          <span className="comp-metric-value">{comp.posts_per_week}/wk</span>
          <span className="comp-metric-label">Post Freq</span>
        </div>
        <div className="comp-metric">
          <span className="comp-metric-value">{comp.audience_overlap}%</span>
          <span className="comp-metric-label">Audience Overlap</span>
        </div>
      </div>
      {comp.top_content_types && comp.top_content_types.length > 0 && (
        <div className="comp-content-types">
          {comp.top_content_types.map((t, i) => (
            <span key={i} className="content-type-tag">{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function ComparisonView({ data }) {
  if (!data) return null;
  const { own_data, competitors } = data;
  const all = [{ ...own_data, isYou: true }, ...competitors];

  const maxFollowers = Math.max(...all.map(c => c.followers || 0));
  const maxER = Math.max(...all.map(c => c.avg_engagement_rate || 0));

  return (
    <div className="comparison-view">
      <h4>📊 Side-by-Side Comparison</h4>
      <div className="comparison-table-wrapper">
        <table className="comparison-table">
          <thead>
            <tr>
              <th>Account</th>
              <th>Followers</th>
              <th>Avg ER</th>
              <th>Posts/Week</th>
              <th>Platform</th>
            </tr>
          </thead>
          <tbody>
            {all.map((c, i) => (
              <tr key={i} className={c.isYou ? 'you-row' : ''}>
                <td>
                  <strong>{c.name}</strong>
                  {c.isYou && <span className="you-badge">YOU</span>}
                  <div className="comp-handle-small">{c.handle}</div>
                </td>
                <td>
                  <div className="bar-row">
                    <div className="bar-track"><div className="bar-fill" style={{ width: `${Math.min(((c.followers || 0) / maxFollowers) * 100, 100)}%` }} /></div>
                    <span>{(c.followers || 0).toLocaleString()}</span>
                  </div>
                </td>
                <td>
                  <div className="bar-row">
                    <div className="bar-track"><div className="bar-fill bar-fill--green" style={{ width: `${Math.min(((c.avg_engagement_rate || 0) / maxER) * 100, 100)}%` }} /></div>
                    <span>{c.avg_engagement_rate}%</span>
                  </div>
                </td>
                <td>{c.posts_per_week || 'N/A'}</td>
                <td>{c.platform ? `${PLATFORM_ICONS[c.platform]} ${c.platform}` : 'All'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EngagementTrend({ comp }) {
  if (!comp || !comp.weekly_data || comp.weekly_data.length === 0) return null;
  const data = comp.weekly_data.slice(-8);
  const maxER = Math.max(...data.map(d => d.engagement_rate || 0));

  return (
    <div className="engagement-trend-comp">
      <h5>{comp.name} — Engagement Rate Trend</h5>
      <div className="mini-chart tall">
        {data.map((w, i) => {
          const h = Math.max(10, (w.engagement_rate / maxER) * 100);
          return (
            <div key={i} className="mini-bar-wrapper" title={`${w.week}: ${w.engagement_rate}%`}>
              <div className="mini-bar blue" style={{ height: `${h}%` }} />
              <span className="mini-label">{w.week.slice(5)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CompetitorsTool() {
  const [competitors, setCompetitors] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('list');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [selectedComp, setSelectedComp] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newComp, setNewComp] = useState({ name: '', handle: '', platform: 'twitter', category: '' });

  const loadData = async () => {
    setLoading(true);
    try {
      const params = platformFilter !== 'all' ? `?platform=${platformFilter}` : '';
      const [compsData, compData] = await Promise.all([
        apiGet(`/api/competitors${params}`),
        apiGet('/api/competitors/comparison'),
      ]);
      setCompetitors(compsData.competitors || []);
      setComparison(compData);
    } catch (e) {
      toast.error('Failed to load competitors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [platformFilter]);

  const handleDelete = async (comp) => {
    if (!window.confirm(`Remove "${comp.name}"?`)) return;
    try {
      await apiDelete(`/api/competitors/${comp.id}`);
      setCompetitors(prev => prev.filter(c => c.id !== comp.id));
      toast.success('Competitor removed');
    } catch (e) {
      toast.error('Failed to remove');
    }
  };

  const handleAdd = async () => {
    try {
      const res = await apiPost('/api/competitors', newComp);
      setCompetitors(prev => [res.competitor, ...prev]);
      setShowAdd(false);
      setNewComp({ name: '', handle: '', platform: 'twitter', category: '' });
      toast.success('Competitor added');
    } catch (e) {
      toast.error('Failed to add competitor');
    }
  };

  return (
    <div className="competitors-tool">
      <div className="tool-header">
        <h2>🏆 Competitor Analysis</h2>
        <p className="tool-subtitle">Track and benchmark against your competition</p>
      </div>

      <div className="analytics-tabs">
        <button className={`analytics-tab ${activeTab === 'list' ? 'active' : ''}`} onClick={() => setActiveTab('list')}>📋 Competitors</button>
        <button className={`analytics-tab ${activeTab === 'comparison' ? 'active' : ''}`} onClick={() => setActiveTab('comparison')}>📊 Comparison</button>
        <button className={`analytics-tab ${activeTab === 'trends' ? 'active' : ''}`} onClick={() => setActiveTab('trends')}>📈 Trends</button>
      </div>

      {activeTab === 'list' && (
        <>
          <div className="comp-toolbar">
            <div className="platform-tabs">
              {['all', 'twitter', 'facebook', 'instagram', 'linkedin'].map(p => (
                <button key={p} className={`platform-tab ${platformFilter === p ? 'active' : ''}`} onClick={() => setPlatformFilter(p)}>
                  {PLATFORM_ICONS[p]} {p === 'all' ? 'All' : p}
                </button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>➕ Add Competitor</button>
          </div>

          {showAdd && (
            <div className="add-comp-form">
              <div className="form-grid">
                <input className="form-input" placeholder="Brand name" value={newComp.name} onChange={e => setNewComp({...newComp, name: e.target.value})} />
                <input className="form-input" placeholder="@handle" value={newComp.handle} onChange={e => setNewComp({...newComp, handle: e.target.value})} />
                <select className="form-input" value={newComp.platform} onChange={e => setNewComp({...newComp, platform: e.target.value})}>
                  {['twitter', 'facebook', 'instagram', 'linkedin', 'rednote'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <input className="form-input" placeholder="Category" value={newComp.category} onChange={e => setNewComp({...newComp, category: e.target.value})} />
              </div>
              <div className="add-comp-actions">
                <button className="btn btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleAdd} disabled={!newComp.name}>Add</button>
              </div>
            </div>
          )}

          {loading && <div className="loading-spinner">⏳ Loading...</div>}
          <div className="competitors-grid">
            {competitors.map(c => (
              <CompetitorCard key={c.id} comp={c} onDelete={handleDelete} />
            ))}
          </div>
          {!loading && competitors.length === 0 && (
            <div className="empty-state">No competitors tracked yet.</div>
          )}
        </>
      )}

      {activeTab === 'comparison' && <ComparisonView data={comparison} />}

      {activeTab === 'trends' && (
        <div className="trends-panel">
          <div className="comp-selector">
            {competitors.map(c => (
              <button key={c.id} className={`btn btn-ghost btn-sm ${selectedComp?.id === c.id ? 'active' : ''}`} onClick={() => setSelectedComp(c)}>
                {c.name}
              </button>
            ))}
          </div>
          {selectedComp && <EngagementTrend comp={selectedComp} />}
          {!selectedComp && <div className="empty-state">Select a competitor to view trends</div>}
        </div>
      )}
    </div>
  );
}
