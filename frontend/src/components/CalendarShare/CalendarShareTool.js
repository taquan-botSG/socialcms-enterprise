import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './CalendarShareTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });
const PERM_ICONS = { view: '👁️', comment: '💬', edit: '✏️' };

export default function CalendarShareTool() {
  const [links, setLinks] = useState([]);
  const [view, setView] = useState('list');
  const [form, setForm] = useState({ name: '', permission_level: 'view', platforms: [], allow_suggestions: false, show_drafts: false });

  useEffect(() => {
    fetch('/api/calendar-share', { headers: h() }).then(r => r.json()).then(setLinks);
  }, []);

  const create = async () => {
    const r = await fetch('/api/calendar-share', { method: 'POST', headers: h(), body: JSON.stringify(form) });
    if (r.ok) {
      const d = await r.json();
      setLinks(l => [...l, d]);
      toast.success('Share link created!');
      setView('list');
      setForm({ name: '', permission_level: 'view', platforms: [], allow_suggestions: false, show_drafts: false });
    } else toast.error('Failed to create link');
  };

  const del = async (id) => {
    await fetch(`/api/calendar-share/${id}`, { method: 'DELETE', headers: h() });
    setLinks(l => l.filter(x => x.id !== id));
    toast.success('Link deleted');
  };

  const copyLink = (token) => {
    navigator.clipboard.writeText(`${window.location.origin}/calendar/shared/${token}`);
    toast.success('Link copied!');
  };

  const togglePlatform = (p) => setForm(f => ({
    ...f, platforms: f.platforms.includes(p) ? f.platforms.filter(x => x !== p) : [...f.platforms, p]
  }));

  return (
    <div className="cs-container">
      <div className="cs-header">
        <div><h2>📅 Calendar Sharing</h2><p>Create shareable links for clients and collaborators</p></div>
        {view === 'list'
          ? <button onClick={() => setView('new')} className="btn-primary">+ Create Share Link</button>
          : <button onClick={() => setView('list')} className="btn-back">← Back</button>}
      </div>

      {view === 'list' && (
        <div>
          {links.length === 0 ? (
            <div className="cs-empty"><div className="cs-empty-ico">📅</div><h3>No share links yet</h3><p>Create a link to share your content calendar with clients or collaborators</p></div>
          ) : (
            <div className="cs-list">
              {links.map(link => (
                <div key={link.id} className="cs-card">
                  <div className="cs-card-header">
                    <div>
                      <div className="cs-name">{link.name}</div>
                      <div className="cs-token">Token: {link.token?.slice(0, 16)}...</div>
                    </div>
                    <span className="cs-perm-badge">{PERM_ICONS[link.permission_level]} {link.permission_level}</span>
                  </div>
                  <div className="cs-meta">
                    <span>👁️ {link.view_count} views</span>
                    {link.allow_suggestions && <span>💡 Suggestions allowed</span>}
                    {link.show_drafts && <span>📝 Shows drafts</span>}
                    {link.expires_at && <span>⏰ Expires: {new Date(link.expires_at).toLocaleDateString()}</span>}
                    {link.has_password && <span>🔒 Password protected</span>}
                    <span className={link.is_active ? 'cs-active' : 'cs-inactive'}>{link.is_active ? '✅ Active' : '❌ Inactive'}</span>
                  </div>
                  <div className="cs-platforms">
                    {(link.platforms || []).map(p => <span key={p} className="cs-plat">{p}</span>)}
                  </div>
                  <div className="cs-actions">
                    <button onClick={() => copyLink(link.token)} className="btn-copy">📋 Copy Link</button>
                    <a href={`/api/calendar-share/view/${link.token}`} target="_blank" rel="noreferrer" className="btn-preview">👁️ Preview</a>
                    <button onClick={() => del(link.id)} className="btn-del-cs">🗑️ Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'new' && (
        <div className="cs-form">
          <h3>Create Share Link</h3>
          <div className="form-field"><label>Link Name</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Q1 Campaign Calendar" /></div>
          <div className="form-field">
            <label>Permission Level</label>
            <div className="perm-options">
              {['view', 'comment', 'edit'].map(p => (
                <label key={p} className={`perm-option ${form.permission_level === p ? 'selected' : ''}`}>
                  <input type="radio" name="perm" value={p} checked={form.permission_level === p} onChange={() => setForm(f => ({ ...f, permission_level: p }))} />
                  <span>{PERM_ICONS[p]} {p.charAt(0).toUpperCase() + p.slice(1)}</span>
                  <small>{{ view: 'Read-only', comment: 'Can comment', edit: 'Can make changes' }[p]}</small>
                </label>
              ))}
            </div>
          </div>
          <div className="form-field">
            <label>Platforms to Show</label>
            <div className="plat-checks">
              {['twitter', 'instagram', 'facebook', 'linkedin', 'tiktok'].map(p => (
                <label key={p} className="plat-check">
                  <input type="checkbox" checked={form.platforms.includes(p)} onChange={() => togglePlatform(p)} /> {p}
                </label>
              ))}
            </div>
          </div>
          <div className="form-toggles">
            <label className="toggle-label"><input type="checkbox" checked={form.allow_suggestions} onChange={e => setForm(f => ({ ...f, allow_suggestions: e.target.checked }))} /> Allow content suggestions from viewers</label>
            <label className="toggle-label"><input type="checkbox" checked={form.show_drafts} onChange={e => setForm(f => ({ ...f, show_drafts: e.target.checked }))} /> Show draft posts</label>
          </div>
          <button onClick={create} className="btn-primary">Create Link</button>
        </div>
      )}
    </div>
  );
}
