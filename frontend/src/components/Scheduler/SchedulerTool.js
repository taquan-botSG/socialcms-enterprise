import React, { useState, useEffect, useCallback } from 'react';
import { scheduledApi } from '../../services/api';
import { PLATFORMS, getPlatform } from '../../utils/platforms';
import toast from 'react-hot-toast';
import './SchedulerTool.css';

const STATUS_COLORS = {
  pending: { bg: '#fff3cd', color: '#856404', label: '⏳ Pending' },
  published: { bg: '#d1e7dd', color: '#0f5132', label: '✅ Published' },
  failed: { bg: '#f8d7da', color: '#721c24', label: '❌ Failed' },
  cancelled: { bg: '#e2e3e5', color: '#41464b', label: '🚫 Cancelled' },
};

export default function SchedulerTool({ platform }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '', content: '', platforms: [platform],
    scheduled_at: '', hashtags: [],
  });
  const [hashtagInput, setHashtagInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await scheduledApi.list({ status: statusFilter, per_page: 50 });
      setPosts(data.scheduled_posts || []);
    } catch {
      toast.error('Failed to load scheduled posts');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await scheduledApi.create({
        ...form,
        scheduled_at: new Date(form.scheduled_at).toISOString(),
      });
      toast.success('Post scheduled!');
      setShowForm(false);
      setForm({ title: '', content: '', platforms: [platform], scheduled_at: '', hashtags: [] });
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to schedule');
    } finally {
      setSubmitting(false);
    }
  };

  const cancelPost = async (id) => {
    if (!window.confirm('Cancel this scheduled post?')) return;
    try {
      await scheduledApi.cancel(id);
      toast.success('Post cancelled');
      load();
    } catch {
      toast.error('Failed to cancel');
    }
  };

  const togglePlatform = (pid) => {
    setForm((f) => ({
      ...f,
      platforms: f.platforms.includes(pid)
        ? f.platforms.filter((p) => p !== pid)
        : [...f.platforms, pid],
    }));
  };

  const addHashtag = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tag = hashtagInput.trim().replace(/^#/, '');
      if (tag) {
        setForm((f) => ({ ...f, hashtags: [...(f.hashtags || []), `#${tag}`] }));
        setHashtagInput('');
      }
    }
  };

  const getMinDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  return (
    <div className="scheduler">
      <div className="scheduler__header">
        <h2 className="scheduler__title">⏰ Post Scheduling</h2>
        <button className="btn btn--primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ Cancel' : '+ New Scheduled Post'}
        </button>
      </div>

      {/* New Post Form */}
      {showForm && (
        <div className="scheduler-form animate-fade-in">
          <h3 className="scheduler-form__title">Schedule a Post</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Title (optional)</label>
                <input
                  type="text"
                  placeholder="Post title..."
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Schedule Time *</label>
                <input
                  type="datetime-local"
                  min={getMinDateTime()}
                  value={form.scheduled_at}
                  onChange={(e) => setForm((f) => ({ ...f, scheduled_at: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Content *</label>
              <textarea
                className="textarea"
                rows={4}
                placeholder="Write your post content..."
                value={form.content}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label>Platforms *</label>
              <div className="platform-picker">
                {PLATFORMS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`platform-chip ${form.platforms.includes(p.id) ? 'active' : ''}`}
                    style={form.platforms.includes(p.id) ? {
                      backgroundColor: p.bgColor, borderColor: p.color, color: p.color,
                    } : {}}
                    onClick={() => togglePlatform(p.id)}
                  >
                    {p.icon} {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Hashtags (press Enter to add)</label>
              <input
                type="text"
                placeholder="#socialmedia"
                value={hashtagInput}
                onChange={(e) => setHashtagInput(e.target.value)}
                onKeyDown={addHashtag}
              />
              {form.hashtags?.length > 0 && (
                <div className="hashtag-chips">
                  {form.hashtags.map((h, i) => (
                    <span key={i} className="hashtag-chip">
                      {h}
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({
                          ...f,
                          hashtags: f.hashtags.filter((_, j) => j !== i)
                        }))}
                      >✕</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn--outline" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting ? '⟳ Scheduling...' : '⏰ Schedule Post'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="status-tabs">
        {Object.entries(STATUS_COLORS).map(([status, info]) => (
          <button
            key={status}
            className={`status-tab ${statusFilter === status ? 'active' : ''}`}
            style={statusFilter === status ? { backgroundColor: info.bg, color: info.color } : {}}
            onClick={() => setStatusFilter(status)}
          >
            {info.label}
          </button>
        ))}
      </div>

      {/* Posts List */}
      {loading ? (
        <div className="scheduler-loading"><div className="spinner" /> Loading...</div>
      ) : posts.length === 0 ? (
        <div className="scheduler-empty">
          <div className="scheduler-empty__icon">📭</div>
          <p>No {statusFilter} posts</p>
          <p className="scheduler-empty__hint">
            {statusFilter === 'pending' && 'Schedule a post using the button above'}
          </p>
        </div>
      ) : (
        <div className="scheduled-list">
          {posts.map((post) => {
            const info = STATUS_COLORS[post.status] || STATUS_COLORS.pending;
            const firstPlatform = getPlatform(post.platforms?.[0] || 'twitter');
            const scheduledAt = new Date(post.scheduled_at);

            return (
              <div className="scheduled-card" key={post.id}>
                <div className="scheduled-card__meta">
                  <div className="scheduled-card__platforms">
                    {(post.platforms || []).map((pid) => {
                      const p = getPlatform(pid);
                      return (
                        <span key={pid} className="platform-badge"
                          style={{ backgroundColor: p.bgColor, color: p.color }}>
                          {p.icon} {p.name}
                        </span>
                      );
                    })}
                  </div>
                  <span className="status-badge" style={{ backgroundColor: info.bg, color: info.color }}>
                    {info.label}
                  </span>
                </div>

                <div className="scheduled-card__content">
                  {post.title && <h4 className="scheduled-card__title">{post.title}</h4>}
                  <p className="scheduled-card__text">{post.content?.slice(0, 200)}{post.content?.length > 200 ? '...' : ''}</p>
                </div>

                <div className="scheduled-card__footer">
                  <span className="scheduled-card__time">
                    📅 {scheduledAt.toLocaleDateString()} at {scheduledAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {post.status === 'pending' && (
                    <button className="btn-danger-sm" onClick={() => cancelPost(post.id)}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
