import React, { useState, useEffect, useCallback } from 'react';
import { apiGet, apiPut, apiPost } from '../../services/api';
import toast from 'react-hot-toast';
import './Inbox.css';

const PLATFORMS = ['all', 'twitter', 'facebook', 'instagram', 'linkedin', 'rednote'];
const PLATFORM_ICONS = { twitter: '🐦', facebook: '📘', instagram: '📸', linkedin: '💼', rednote: '📕' };
const SENTIMENT_ICONS = { positive: '😊', neutral: '😐', negative: '😠' };
const TYPE_ICONS = { comment: '💬', dm: '✉️', mention: '@', reply: '↩️' };

function MessageCard({ msg, onRead, onReply }) {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');

  const handleReply = async () => {
    if (!replyText.trim()) return;
    await onReply(msg, replyText);
    setShowReply(false);
    setReplyText('');
  };

  return (
    <div className={`message-card ${!msg.is_read ? 'unread' : ''}`} onClick={() => !msg.is_read && onRead(msg)}>
      <div className="message-header">
        <div className="message-avatar">
          {msg.sender_name?.charAt(0)?.toUpperCase() || '?'}
        </div>
        <div className="message-meta">
          <span className="sender-name">{msg.sender_name}</span>
          <span className="sender-handle">{msg.sender_handle}</span>
        </div>
        <div className="message-badges">
          <span className="platform-badge">{PLATFORM_ICONS[msg.platform] || '🌐'} {msg.platform}</span>
          <span className="type-badge">{TYPE_ICONS[msg.message_type] || '💬'} {msg.message_type}</span>
          <span className={`sentiment-badge sentiment--${msg.sentiment}`}>
            {SENTIMENT_ICONS[msg.sentiment] || '😐'}
          </span>
          {!msg.is_read && <span className="unread-dot" />}
          {msg.is_replied && <span className="replied-badge">✓ replied</span>}
        </div>
      </div>
      <div className="message-content">{msg.content}</div>
      <div className="message-footer">
        <span className="message-time">{new Date(msg.received_at).toLocaleString()}</span>
        {!msg.is_replied && (
          <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); setShowReply(!showReply); }}>
            ↩️ Reply
          </button>
        )}
      </div>
      {showReply && (
        <div className="reply-box" onClick={e => e.stopPropagation()}>
          <textarea
            className="reply-input"
            placeholder="Write your reply..."
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            rows={2}
          />
          <div className="reply-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => setShowReply(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleReply} disabled={!replyText.trim()}>
              Send Reply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function InboxTool() {
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState({});
  const [platform, setPlatform] = useState('all');
  const [filter, setFilter] = useState({ sentiment: '', type: '', is_read: '' });
  const [loading, setLoading] = useState(false);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ platform, per_page: 50 });
      if (filter.sentiment) params.set('sentiment', filter.sentiment);
      if (filter.type) params.set('type', filter.type);
      if (filter.is_read !== '') params.set('is_read', filter.is_read);
      const data = await apiGet(`/api/inbox?${params}`);
      setMessages(data.messages || []);
      setStats(data.stats || {});
    } catch (e) {
      toast.error('Failed to load inbox');
    } finally {
      setLoading(false);
    }
  }, [platform, filter]);

  useEffect(() => { loadMessages(); }, [loadMessages]);

  const handleRead = async (msg) => {
    try {
      const res = await apiPut(`/api/inbox/${msg.id}/read`, {});
      setMessages(prev => prev.map(m => m.id === msg.id ? res.message : m));
    } catch (e) {}
  };

  const handleReply = async (msg, content) => {
    try {
      const res = await apiPost(`/api/inbox/${msg.id}/reply`, { content });
      setMessages(prev => prev.map(m => m.id === msg.id ? res.message : m));
      toast.success('Reply sent!');
    } catch (e) {
      toast.error('Failed to send reply');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await apiPut(`/api/inbox/mark-all-read?platform=${platform}`, {});
      toast.success(`Marked ${res.marked_read} messages as read`);
      loadMessages();
    } catch (e) {
      toast.error('Failed to mark as read');
    }
  };

  return (
    <div className="inbox-tool">
      <div className="tool-header">
        <h2>📥 Unified Inbox</h2>
        <p className="tool-subtitle">All platform messages in one place — comments, DMs, mentions, replies</p>
      </div>

      <div className="inbox-stats">
        <div className="inbox-stat">
          <span className="inbox-stat-value">{stats.total || 0}</span>
          <span className="inbox-stat-label">Total</span>
        </div>
        <div className="inbox-stat unread">
          <span className="inbox-stat-value">{stats.unread || 0}</span>
          <span className="inbox-stat-label">Unread</span>
        </div>
        <div className="inbox-stat">
          <span className="inbox-stat-value">{stats.unreplied || 0}</span>
          <span className="inbox-stat-label">Unreplied</span>
        </div>
        <div className="inbox-sentiment">
          <span className="sent-pos">😊 {(stats.by_sentiment || {}).positive || 0}</span>
          <span className="sent-neu">😐 {(stats.by_sentiment || {}).neutral || 0}</span>
          <span className="sent-neg">😠 {(stats.by_sentiment || {}).negative || 0}</span>
        </div>
        <button className="btn btn-ghost btn-sm ml-auto" onClick={handleMarkAllRead}>
          ✓ Mark All Read
        </button>
      </div>

      <div className="inbox-filters">
        <div className="platform-tabs small">
          {PLATFORMS.map(p => (
            <button
              key={p}
              className={`platform-tab ${platform === p ? 'active' : ''}`}
              onClick={() => setPlatform(p)}
            >
              {PLATFORM_ICONS[p] && `${PLATFORM_ICONS[p]} `}{p === 'all' ? 'All' : p}
              {p !== 'all' && stats.by_platform && (
                <span className="platform-count">{stats.by_platform[p] || 0}</span>
              )}
            </button>
          ))}
        </div>
        <div className="filter-row">
          <select className="form-input sm" value={filter.sentiment} onChange={e => setFilter({...filter, sentiment: e.target.value})}>
            <option value="">All Sentiments</option>
            <option value="positive">😊 Positive</option>
            <option value="neutral">😐 Neutral</option>
            <option value="negative">😠 Negative</option>
          </select>
          <select className="form-input sm" value={filter.type} onChange={e => setFilter({...filter, type: e.target.value})}>
            <option value="">All Types</option>
            <option value="comment">💬 Comment</option>
            <option value="dm">✉️ DM</option>
            <option value="mention">@ Mention</option>
            <option value="reply">↩️ Reply</option>
          </select>
          <select className="form-input sm" value={filter.is_read} onChange={e => setFilter({...filter, is_read: e.target.value})}>
            <option value="">All Messages</option>
            <option value="false">Unread Only</option>
            <option value="true">Read Only</option>
          </select>
        </div>
      </div>

      {loading && <div className="loading-spinner">⏳ Loading messages...</div>}
      {!loading && messages.length === 0 && (
        <div className="empty-state">No messages found with current filters.</div>
      )}
      <div className="messages-list">
        {messages.map(msg => (
          <MessageCard key={msg.id} msg={msg} onRead={handleRead} onReply={handleReply} />
        ))}
      </div>
    </div>
  );
}
