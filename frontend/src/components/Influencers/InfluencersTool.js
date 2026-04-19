import React, { useState, useEffect } from 'react';
import { apiGet, apiPut } from '../../services/api';
import toast from 'react-hot-toast';
import './Influencers.css';

const PLATFORM_ICONS = { twitter: '🐦', facebook: '📘', instagram: '📸', linkedin: '💼', tiktok: '🎵', youtube: '▶️' };
const TIER_COLORS = { nano: '#d3f9d8', micro: '#fff3bf', macro: '#e7f5ff', mega: '#f3d9fa' };
const TIER_TEXT = { nano: '#2b8a3e', micro: '#e67700', macro: '#1971c2', mega: '#7948a8' };
const STATUS_LABELS = {
  not_contacted: '📫 Not Contacted',
  contacted: '📨 Contacted',
  in_negotiation: '🤝 In Negotiation',
  partnered: '✅ Partnered',
  declined: '❌ Declined',
};

function InfluencerCard({ inf, onSave, onOutreachUpdate }) {
  const [showDetails, setShowDetails] = useState(false);
  const [outreachStatus, setOutreachStatus] = useState(inf.outreach_status);
  const [notes, setNotes] = useState(inf.outreach_notes || '');
  const [saving, setSaving] = useState(false);

  const handleStatusChange = async (newStatus) => {
    setSaving(true);
    try {
      const res = await onOutreachUpdate(inf.id, { outreach_status: newStatus, outreach_notes: notes });
      setOutreachStatus(res.influencer.outreach_status);
      toast.success('Outreach status updated');
    } catch (e) {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    setSaving(true);
    try {
      await onOutreachUpdate(inf.id, { outreach_notes: notes });
      toast.success('Notes saved');
    } catch (e) {}
    setSaving(false);
  };

  return (
    <div className={`influencer-card ${inf.is_saved ? 'saved' : ''}`}>
      <div className="inf-header">
        <div className="inf-avatar" style={{ background: TIER_COLORS[inf.tier] }}>
          <span style={{ color: TIER_TEXT[inf.tier] }}>{inf.name.charAt(0)}</span>
        </div>
        <div className="inf-main">
          <div className="inf-name-row">
            <h4>{inf.name}</h4>
            <span className="inf-handle">{inf.handle}</span>
          </div>
          <div className="inf-tags">
            <span className="inf-tier" style={{ background: TIER_COLORS[inf.tier], color: TIER_TEXT[inf.tier] }}>
              {inf.tier}
            </span>
            <span className="inf-platform">{PLATFORM_ICONS[inf.platform]} {inf.platform}</span>
            <span className="inf-category">{inf.category}</span>
          </div>
        </div>
        <div className="inf-actions">
          <button
            className={`save-btn ${inf.is_saved ? 'saved' : ''}`}
            onClick={() => onSave(inf.id)}
            title={inf.is_saved ? 'Unsave' : 'Save'}
          >
            {inf.is_saved ? '🔖' : '📌'}
          </button>
        </div>
      </div>

      <div className="inf-metrics">
        <div className="inf-metric">
          <span className="inf-metric-v">{(inf.followers || 0).toLocaleString()}</span>
          <span className="inf-metric-l">Followers</span>
        </div>
        <div className="inf-metric">
          <span className="inf-metric-v">{inf.avg_engagement_rate}%</span>
          <span className="inf-metric-l">Avg ER</span>
        </div>
        <div className="inf-metric">
          <span className="inf-metric-v">{inf.audience_match_score}</span>
          <span className="inf-metric-l">Match Score</span>
        </div>
        <div className="inf-metric">
          <span className="inf-metric-v">${(inf.partnership_value || 0).toLocaleString()}</span>
          <span className="inf-metric-l">Est. Value</span>
        </div>
      </div>

      <div className="inf-topics">
        {(inf.topics || []).slice(0, 4).map((t, i) => (
          <span key={i} className="topic-tag">{t}</span>
        ))}
      </div>

      <div className="inf-outreach-row">
        <span className="outreach-status-badge">
          {STATUS_LABELS[outreachStatus] || outreachStatus}
        </span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setShowDetails(!showDetails)}
        >
          {showDetails ? '▲ Less' : '▼ Manage'}
        </button>
      </div>

      {showDetails && (
        <div className="inf-details">
          <div className="form-group">
            <label>Update Outreach Status</label>
            <div className="status-selector">
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <button
                  key={k}
                  className={`status-btn ${outreachStatus === k ? 'active' : ''}`}
                  onClick={() => handleStatusChange(k)}
                  disabled={saving}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea
              className="form-input"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={2}
              placeholder="Add outreach notes..."
            />
            <button className="btn btn-primary btn-sm" onClick={handleSaveNotes} disabled={saving}>
              {saving ? '...' : 'Save Notes'}
            </button>
          </div>
          {inf.contact_email && (
            <div className="inf-contact">
              <span>✉️</span>
              <span>{inf.contact_email}</span>
            </div>
          )}
          {inf.location && (
            <div className="inf-contact">
              <span>📍</span>
              <span>{inf.location}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function InfluencersTool() {
  const [influencers, setInfluencers] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('discover');
  const [filters, setFilters] = useState({ platform: '', tier: '', category: '', status: '', search: '', saved: false });
  const [sortBy, setSortBy] = useState('audience_match_score');

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        sort_by: sortBy,
        per_page: 50,
        ...(filters.platform && { platform: filters.platform }),
        ...(filters.tier && { tier: filters.tier }),
        ...(filters.category && { category: filters.category }),
        ...(filters.status && { status: filters.status }),
        ...(filters.search && { search: filters.search }),
        ...(filters.saved && { saved: 'true' }),
      });
      const data = await apiGet(`/api/influencers?${params}`);
      setInfluencers(data.influencers || []);
      setStats(data.stats || {});
    } catch (e) {
      toast.error('Failed to load influencers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters, sortBy]);

  const handleSave = async (id) => {
    try {
      const res = await apiPut(`/api/influencers/${id}/save`, {});
      setInfluencers(prev => prev.map(i => i.id === id ? res.influencer : i));
    } catch (e) {
      toast.error('Failed to save');
    }
  };

  const handleOutreachUpdate = async (id, data) => {
    const res = await apiPut(`/api/influencers/${id}/outreach`, data);
    setInfluencers(prev => prev.map(i => i.id === id ? res.influencer : i));
    return res;
  };

  const byStatus = stats.by_status || {};
  const byTier = stats.by_tier || {};

  return (
    <div className="influencers-tool">
      <div className="tool-header">
        <h2>🌟 Influencer Discovery</h2>
        <p className="tool-subtitle">Find, evaluate, and manage influencer partnerships</p>
      </div>

      <div className="inf-stats-bar">
        <div className="inf-stat"><span>{stats.total || 0}</span> Total</div>
        <div className="inf-stat"><span>{stats.saved || 0}</span> Saved</div>
        <div className="inf-stat"><span>{byStatus.contacted || 0}</span> Contacted</div>
        <div className="inf-stat"><span>{byStatus.partnered || 0}</span> Partnered</div>
        <div className="inf-stat tier-nano"><span>{byTier.nano || 0}</span> Nano</div>
        <div className="inf-stat tier-micro"><span>{byTier.micro || 0}</span> Micro</div>
        <div className="inf-stat tier-macro"><span>{byTier.macro || 0}</span> Macro</div>
        <div className="inf-stat tier-mega"><span>{byTier.mega || 0}</span> Mega</div>
      </div>

      <div className="analytics-tabs">
        <button className={`analytics-tab ${activeTab === 'discover' ? 'active' : ''}`} onClick={() => setActiveTab('discover')}>🔍 Discover</button>
        <button className={`analytics-tab ${activeTab === 'saved' ? 'active' : ''}`} onClick={() => setActiveTab('saved')}>🔖 Saved</button>
        <button className={`analytics-tab ${activeTab === 'outreach' ? 'active' : ''}`} onClick={() => setActiveTab('outreach')}>📨 Outreach</button>
      </div>

      <div className="inf-filters">
        <input
          className="form-input search-input"
          placeholder="🔍 Search influencers..."
          value={filters.search}
          onChange={e => setFilters({...filters, search: e.target.value})}
        />
        <select className="form-input sm" value={filters.platform} onChange={e => setFilters({...filters, platform: e.target.value})}>
          <option value="">All Platforms</option>
          {['twitter', 'instagram', 'linkedin', 'facebook', 'tiktok', 'youtube'].map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="form-input sm" value={filters.tier} onChange={e => setFilters({...filters, tier: e.target.value})}>
          <option value="">All Tiers</option>
          <option value="nano">Nano (1K-10K)</option>
          <option value="micro">Micro (10K-100K)</option>
          <option value="macro">Macro (100K-1M)</option>
          <option value="mega">Mega (1M+)</option>
        </select>
        <select className="form-input sm" value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}>
          <option value="">All Categories</option>
          {['Technology', 'Fashion', 'Marketing', 'Business', 'Lifestyle', 'Education'].map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        {activeTab === 'outreach' && (
          <select className="form-input sm" value={filters.status} onChange={e => setFilters({...filters, status: e.target.value})}>
            <option value="">All Status</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
        <select className="form-input sm" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="audience_match_score">Sort: Match Score</option>
          <option value="followers">Sort: Followers</option>
          <option value="engagement_rate">Sort: Engagement</option>
          <option value="partnership_value">Sort: Est. Value</option>
        </select>
      </div>

      {loading && <div className="loading-spinner">⏳ Loading influencers...</div>}

      <div className="influencers-grid">
        {(() => {
          let filtered = influencers;
          if (activeTab === 'saved') filtered = filtered.filter(i => i.is_saved);
          if (activeTab === 'outreach') filtered = filtered.filter(i => i.outreach_status !== 'not_contacted');
          return filtered.map(inf => (
            <InfluencerCard
              key={inf.id}
              inf={inf}
              onSave={handleSave}
              onOutreachUpdate={handleOutreachUpdate}
            />
          ));
        })()}
      </div>

      {!loading && influencers.length === 0 && (
        <div className="empty-state">No influencers found.</div>
      )}
    </div>
  );
}
