import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './MobileAPITool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

export default function MobileAPITool() {
  const [devices, setDevices] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [config, setConfig] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [inbox, setInbox] = useState([]);
  const [tab, setTab] = useState('overview');
  const [registering, setRegistering] = useState(false);
  const [devForm, setDevForm] = useState({ device_name: '', device_type: 'ios' });

  useEffect(() => {
    Promise.all([
      fetch('/api/mobile/devices', { headers: h() }).then(r => r.json()),
      fetch('/api/mobile/dashboard', { headers: h() }).then(r => r.json()),
      fetch('/api/mobile/config', { headers: h() }).then(r => r.json()),
      fetch('/api/mobile/analytics/summary', { headers: h() }).then(r => r.json()),
      fetch('/api/mobile/inbox?per_page=5', { headers: h() }).then(r => r.json()),
    ]).then(([d, db, c, a, i]) => { setDevices(d); setDashboard(db); setConfig(c); setAnalytics(a); setInbox(i.messages || []); });
  }, []);

  const registerDevice = async () => {
    const r = await fetch('/api/mobile/register-device', { method: 'POST', headers: h(), body: JSON.stringify(devForm) });
    if (r.ok) {
      const d = await r.json();
      setDevices(devs => [...devs, d]);
      toast.success(`Device registered! API Token: ${d.api_token?.slice(0, 12)}...`);
      setRegistering(false);
      setDevForm({ device_name: '', device_type: 'ios' });
    } else toast.error('Registration failed');
  };

  const revokeDevice = async (id) => {
    await fetch(`/api/mobile/devices/${id}`, { method: 'DELETE', headers: h() });
    setDevices(devs => devs.filter(d => d.id !== id));
    toast.success('Device revoked');
  };

  const SENTIMENT_COLORS = { positive: '#2f9e44', neutral: '#868e96', negative: '#fa5252' };

  return (
    <div className="mob-container">
      <div className="mob-header"><h2>📱 Mobile API</h2><p>Native app support, device management & mobile endpoints</p></div>

      <div className="mob-tabs">
        {[['overview', '📊 Overview'], ['devices', '📱 Devices'], ['analytics', '📈 Analytics'], ['inbox', '📥 Inbox'], ['config', '⚙️ Config']].map(([id, label]) => (
          <button key={id} className={`mob-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'overview' && dashboard && (
        <div>
          <div className="mob-stats">
            {[['posts_today', 'Posts Today', '📝'], ['scheduled', 'Scheduled', '⏰'], ['pending_approvals', 'Pending Approvals', '📋'], ['unread_inbox', 'Unread Messages', '📥']].map(([k, l, ico]) => (
              <div key={k} className="mob-stat"><span>{ico}</span><div className="mob-stat-val">{dashboard.stats[k]}</div><div>{l}</div></div>
            ))}
          </div>
          <div className="mob-sections">
            <div className="mob-card">
              <h3>📅 Upcoming Posts</h3>
              {(dashboard.upcoming_posts || []).map(p => (
                <div key={p.id} className="mob-post-item">
                  <span className="mob-plat">{p.platform}</span>
                  <span className="mob-post-content">{p.content}</span>
                  <span className="mob-time">{new Date(p.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))}
            </div>
            <div className="mob-card">
              <h3>🔔 Recent Notifications</h3>
              {(dashboard.recent_notifications || []).map((n, i) => (
                <div key={i} className="mob-notif"><span>{n.type === 'approval' ? '✅' : n.type === 'mention' ? '💬' : '📊'}</span><span className="mob-notif-msg">{n.message}</span><span className="mob-notif-time">{n.time}</span></div>
              ))}
            </div>
          </div>
          <div className="mob-quick-stats">
            <h3>📊 Quick Stats</h3>
            <div className="mob-qs-grid">
              {Object.entries(dashboard.quick_stats || {}).map(([k, v]) => (
                <div key={k} className="mob-qs"><div className="mob-qs-val">{typeof v === 'number' && v > 1000 ? `${(v/1000).toFixed(1)}K` : v}</div><div className="mob-qs-label">{k.replace(/_/g, ' ')}</div></div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'devices' && (
        <div>
          <div className="mob-card">
            <div className="mob-card-header"><h3>Registered Devices</h3><button onClick={() => setRegistering(true)} className="btn-primary">+ Register Device</button></div>
            {registering && (
              <div className="device-form">
                <input value={devForm.device_name} onChange={e => setDevForm(f => ({ ...f, device_name: e.target.value }))} placeholder="Device name (e.g. iPhone 16 Pro)" />
                <select value={devForm.device_type} onChange={e => setDevForm(f => ({ ...f, device_type: e.target.value }))}>
                  <option value="ios">iOS</option><option value="android">Android</option>
                </select>
                <button onClick={registerDevice} className="btn-primary">Register</button>
                <button onClick={() => setRegistering(false)} className="btn-cancel">Cancel</button>
              </div>
            )}
            {devices.length === 0 ? <div className="mob-empty">No devices registered</div> : (
              <div className="device-list">
                {devices.map(d => (
                  <div key={d.id} className="device-row">
                    <span className="device-type-ico">{d.device_type === 'ios' ? '🍎' : '🤖'}</span>
                    <div><div className="device-name">{d.device_name}</div><div className="device-meta">{d.device_type?.toUpperCase()} · Registered {d.created_at ? new Date(d.created_at).toLocaleDateString() : '—'}</div></div>
                    <span className={`device-status ${d.is_active ? 'active' : 'inactive'}`}>{d.is_active ? 'Active' : 'Revoked'}</span>
                    <button onClick={() => revokeDevice(d.id)} className="btn-revoke">Revoke</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'analytics' && analytics && (
        <div className="mob-card">
          <h3>Analytics Summary ({analytics.period})</h3>
          <div className="mob-metrics">
            {Object.entries(analytics.metrics || {}).map(([k, v]) => (
              <div key={k} className="mob-metric">
                <div className="mob-metric-val">{typeof v.value === 'number' && v.value > 1000 ? `${(v.value/1000).toFixed(1)}K` : v.value}</div>
                <div className="mob-metric-label">{k.replace(/_/g, ' ')}</div>
                <div className={`mob-metric-change ${v.change >= 0 ? 'pos' : 'neg'}`}>{v.change >= 0 ? '+' : ''}{v.change}%</div>
              </div>
            ))}
          </div>
          {analytics.top_post && (
            <div className="mob-top-post">
              <h4>🏆 Top Post This Period</h4>
              <div className="mob-post-item">
                <span className="mob-plat">{analytics.top_post.platform}</span>
                <span>{analytics.top_post.content}</span>
                <span className="mob-time">{analytics.top_post.engagements} engagements</span>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'inbox' && (
        <div className="mob-card">
          <h3>Recent Messages (Mobile Inbox)</h3>
          {inbox.map(m => (
            <div key={m.id} className="mob-inbox-item">
              <div className="mob-inbox-header">
                <span className="mob-plat">{m.platform}</span>
                <span className="mob-msg-type">{m.type}</span>
                <span style={{ color: SENTIMENT_COLORS[m.sentiment] }}>{m.sentiment}</span>
                {!m.is_read && <span className="unread-dot">●</span>}
              </div>
              <div className="mob-sender">{m.sender}</div>
              <div className="mob-msg-content">{m.content}</div>
              <div className="mob-msg-time">{new Date(m.received_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'config' && config && (
        <div className="mob-card">
          <h3>App Configuration</h3>
          <div className="config-grid">
            <div><strong>API Version:</strong> {config.api_version}</div>
            <div><strong>App Version:</strong> {config.version}</div>
            <div><strong>Min Supported:</strong> {config.min_supported_version}</div>
          </div>
          <h4>Feature Flags</h4>
          <div className="feature-flags">
            {Object.entries(config.features || {}).map(([k, v]) => (
              <div key={k} className="feature-flag">
                <span>{k.replace(/_/g, ' ')}</span>
                <span className={v ? 'flag-on' : 'flag-off'}>{v ? '✅' : '❌'}</span>
              </div>
            ))}
          </div>
          <h4>Supported Platforms</h4>
          <div className="mob-plat-list">{(config.platforms || []).map(p => <span key={p} className="mob-plat">{p}</span>)}</div>
        </div>
      )}
    </div>
  );
}
