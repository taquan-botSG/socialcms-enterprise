import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './WebhooksTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

const STATUS_COLORS = { success: '#2f9e44', failed: '#c92a2a', pending: '#f59f00', retrying: '#7950f2' };

export default function WebhooksTool() {
  const [webhooks, setWebhooks] = useState([]);
  const [events, setEvents] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [view, setView] = useState('list');
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: '', url: '', events: [], retry_count: 3 });
  const [testing, setTesting] = useState({});

  useEffect(() => {
    Promise.all([
      fetch('/api/webhooks', { headers: h() }).then(r => r.json()),
      fetch('/api/webhooks/events', { headers: h() }).then(r => r.json()),
    ]).then(([w, e]) => { setWebhooks(w); setEvents(e.events || []); });
  }, []);

  const loadDeliveries = async (wh) => {
    setSelected(wh);
    const d = await fetch(`/api/webhooks/${wh.id}/deliveries`, { headers: h() }).then(r => r.json());
    setDeliveries(d);
    setView('deliveries');
  };

  const create = async () => {
    if (!form.url || !form.events.length) { toast.error('URL and at least one event required'); return; }
    const r = await fetch('/api/webhooks', { method: 'POST', headers: h(), body: JSON.stringify(form) });
    const d = await r.json();
    if (r.ok) {
      toast.success(`Webhook created! Secret: ${d.secret?.slice(0, 8)}...`);
      setWebhooks(w => [...w, d]);
      setView('list');
      setForm({ name: '', url: '', events: [], retry_count: 3 });
    } else toast.error(d.error || 'Create failed');
  };

  const test = async (id) => {
    setTesting(t => ({ ...t, [id]: true }));
    const r = await fetch(`/api/webhooks/${id}/test`, { method: 'POST', headers: h() });
    const d = await r.json();
    if (d.status === 'success') toast.success(`✅ Test delivery: ${d.response_status} in ${d.duration_ms}ms`);
    else toast.error('Test failed');
    setTesting(t => ({ ...t, [id]: false }));
    const updated = await fetch('/api/webhooks', { headers: h() }).then(r => r.json());
    setWebhooks(updated);
  };

  const del = async (id) => {
    await fetch(`/api/webhooks/${id}`, { method: 'DELETE', headers: h() });
    setWebhooks(w => w.filter(wh => wh.id !== id));
    toast.success('Webhook deleted');
  };

  const retry = async (webhookId, deliveryId) => {
    const r = await fetch(`/api/webhooks/${webhookId}/deliveries/${deliveryId}/retry`, { method: 'POST', headers: h() });
    if (r.ok) { toast.success('Delivery retried'); loadDeliveries(selected); }
  };

  const toggleEvent = (ev) => setForm(f => ({
    ...f, events: f.events.includes(ev) ? f.events.filter(e => e !== ev) : [...f.events, ev]
  }));

  return (
    <div className="wh-container">
      <div className="wh-header">
        <div><h2>🔗 Webhooks</h2><p>Real-time notifications for external integrations</p></div>
        <div>
          {view !== 'list' && <button onClick={() => setView('list')} className="btn-back">← Back</button>}
          {view === 'list' && <button onClick={() => setView('new')} className="btn-primary">+ New Webhook</button>}
        </div>
      </div>

      {view === 'list' && (
        <div>
          {webhooks.length === 0 ? (
            <div className="wh-empty">
              <div className="wh-empty-ico">🔗</div>
              <h3>No webhooks yet</h3>
              <p>Create a webhook to receive real-time events from SocialCMS</p>
              <button onClick={() => setView('new')} className="btn-primary">Create Webhook</button>
            </div>
          ) : (
            <div className="wh-list">
              {webhooks.map(wh => (
                <div key={wh.id} className="wh-card">
                  <div className="wh-card-header">
                    <div>
                      <div className="wh-name">{wh.name}</div>
                      <div className="wh-url">{wh.url}</div>
                    </div>
                    <span className={`wh-status ${wh.is_active ? 'active' : 'inactive'}`}>{wh.is_active ? 'Active' : 'Inactive'}</span>
                  </div>
                  <div className="wh-events">
                    {(wh.events || []).slice(0, 4).map(ev => <span key={ev} className="wh-event-pill">{ev}</span>)}
                    {(wh.events || []).length > 4 && <span className="wh-event-more">+{wh.events.length - 4} more</span>}
                  </div>
                  <div className="wh-meta">
                    <span>✅ {wh.success_count} success</span>
                    <span>❌ {wh.failure_count} failed</span>
                    <span>🔄 Retry: {wh.retry_count}x</span>
                    {wh.last_triggered && <span>Last: {new Date(wh.last_triggered).toLocaleDateString()}</span>}
                  </div>
                  <div className="wh-actions">
                    <button onClick={() => test(wh.id)} disabled={testing[wh.id]} className="btn-test">{testing[wh.id] ? 'Testing...' : '🧪 Test'}</button>
                    <button onClick={() => loadDeliveries(wh)} className="btn-deliveries">📋 Deliveries</button>
                    <button onClick={() => del(wh.id)} className="btn-del-wh">🗑️ Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'new' && (
        <div className="wh-form">
          <h3>Create Webhook</h3>
          <div className="form-field"><label>Name</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="My Integration" /></div>
          <div className="form-field"><label>Endpoint URL *</label><input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} placeholder="https://your-server.com/webhook" /></div>
          <div className="form-field"><label>Retry Count</label>
            <select value={form.retry_count} onChange={e => setForm(f => ({ ...f, retry_count: +e.target.value }))}>
              {[1, 2, 3, 5, 10].map(n => <option key={n} value={n}>{n} retries</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Events to Subscribe *</label>
            <div className="events-grid">
              {events.map(ev => (
                <label key={ev} className="event-check">
                  <input type="checkbox" checked={form.events.includes(ev)} onChange={() => toggleEvent(ev)} />
                  <span>{ev}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="wh-secret-note">⚠️ The webhook secret will be shown once after creation. Store it securely to verify payloads.</div>
          <button onClick={create} className="btn-primary">Create Webhook</button>
        </div>
      )}

      {view === 'deliveries' && selected && (
        <div>
          <h3>Delivery History — {selected.name}</h3>
          {deliveries.length === 0 ? <div className="wh-empty-deliveries">No deliveries yet. Test the webhook to create one.</div> : (
            <div className="delivery-table">
              <div className="delivery-header"><span>Event</span><span>Status</span><span>HTTP</span><span>Duration</span><span>Attempts</span><span>Time</span><span></span></div>
              {deliveries.map(d => (
                <div key={d.id} className="delivery-row">
                  <span className="delivery-event">{d.event_type}</span>
                  <span style={{ color: STATUS_COLORS[d.status] || '#495057', fontWeight: 600 }}>{d.status}</span>
                  <span>{d.response_status || '—'}</span>
                  <span>{d.duration_ms}ms</span>
                  <span>{d.attempt_count}</span>
                  <span>{new Date(d.delivered_at).toLocaleString()}</span>
                  {d.status === 'failed' && <button onClick={() => retry(selected.id, d.id)} className="btn-retry">Retry</button>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
