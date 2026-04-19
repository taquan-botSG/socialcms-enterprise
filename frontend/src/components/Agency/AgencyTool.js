import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './AgencyTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

export default function AgencyTool() {
  const [agencies, setAgencies] = useState([]);
  const [selectedAgency, setSelectedAgency] = useState(null);
  const [clients, setClients] = useState([]);
  const [stats, setStats] = useState(null);
  const [view, setView] = useState('list'); // list | new-agency | clients | new-client
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadAgencies(); }, []);

  const loadAgencies = async () => {
    const r = await fetch('/api/agency', { headers: h() });
    const d = await r.json();
    setAgencies(d);
    setLoading(false);
  };

  const selectAgency = async (ag) => {
    setSelectedAgency(ag);
    const [cr, sr] = await Promise.all([
      fetch(`/api/agency/${ag.id}/clients`, { headers: h() }).then(r => r.json()),
      fetch(`/api/agency/${ag.id}/stats`, { headers: h() }).then(r => r.json()),
    ]);
    setClients(cr);
    setStats(sr);
    setView('clients');
  };

  const createAgency = async () => {
    const r = await fetch('/api/agency', { method: 'POST', headers: h(), body: JSON.stringify(form) });
    if (r.ok) { toast.success('Agency created!'); loadAgencies(); setView('list'); setForm({}); }
    else toast.error('Failed to create agency');
  };

  const createClient = async () => {
    const r = await fetch(`/api/agency/${selectedAgency.id}/clients`, { method: 'POST', headers: h(), body: JSON.stringify(form) });
    if (r.ok) { toast.success('Client added!'); selectAgency(selectedAgency); setView('clients'); setForm({}); }
    else toast.error('Failed to add client');
  };

  const updateClientStatus = async (clientId, status) => {
    await fetch(`/api/agency/${selectedAgency.id}/clients/${clientId}`, {
      method: 'PUT', headers: h(), body: JSON.stringify({ status })
    });
    selectAgency(selectedAgency);
  };

  const deleteAgency = async (ag) => {
    if (!window.confirm(`Delete "${ag.name}"?`)) return;
    await fetch(`/api/agency/${ag.id}`, { method: 'DELETE', headers: h() });
    toast.success('Agency deleted'); loadAgencies(); setView('list');
  };

  const STATUS_COLORS = { active: '#37b24d', paused: '#f59f00', churned: '#fa5252' };

  return (
    <div className="agency-container">
      <div className="agency-header">
        <div>
          <h2>🏢 Agency & Client Management</h2>
          <p>Manage sub-accounts, clients, and billing relationships</p>
        </div>
        <div className="agency-actions">
          {view !== 'list' && <button onClick={() => setView('list')} className="btn-back">← Back</button>}
          {view === 'list' && <button onClick={() => { setView('new-agency'); setForm({ billing_plan: 'agency', max_clients: 10, currency: 'USD' }); }} className="btn-primary">+ New Agency</button>}
          {view === 'clients' && <button onClick={() => { setView('new-client'); setForm({ status: 'active' }); }} className="btn-primary">+ Add Client</button>}
        </div>
      </div>

      {view === 'list' && (
        <div>
          {loading ? <div className="agency-loading">Loading...</div> : agencies.length === 0 ? (
            <div className="agency-empty">
              <div className="agency-empty-icon">🏢</div>
              <h3>No agencies yet</h3>
              <p>Create your first agency to start managing clients</p>
              <button onClick={() => setView('new-agency')} className="btn-primary">Create Agency</button>
            </div>
          ) : (
            <div className="agency-grid">
              {agencies.map(ag => (
                <div key={ag.id} className="agency-card" onClick={() => selectAgency(ag)}>
                  <div className="agency-card-header">
                    <div className="agency-avatar">{ag.name[0]}</div>
                    <div>
                      <div className="agency-name">{ag.name}</div>
                      <div className="agency-plan badge-{ag.billing_plan}">{ag.billing_plan.toUpperCase()}</div>
                    </div>
                  </div>
                  <div className="agency-meta">
                    <div><span>👥</span> {ag.client_count}/{ag.max_clients} clients</div>
                    <div><span>💰</span> ${ag.monthly_fee}/mo</div>
                    <div><span>💳</span> {ag.currency}</div>
                  </div>
                  <div className="agency-card-footer">
                    <button className="btn-manage" onClick={e => { e.stopPropagation(); selectAgency(ag); }}>Manage</button>
                    <button className="btn-delete" onClick={e => { e.stopPropagation(); deleteAgency(ag); }}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'new-agency' && (
        <div className="agency-form">
          <h3>Create New Agency</h3>
          {[['name', 'Agency Name *'], ['description', 'Description'], ['billing_email', 'Billing Email']].map(([k, l]) => (
            <div key={k} className="form-field">
              <label>{l}</label>
              <input value={form[k] || ''} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
            </div>
          ))}
          <div className="form-row">
            <div className="form-field">
              <label>Billing Plan</label>
              <select value={form.billing_plan || 'agency'} onChange={e => setForm(f => ({ ...f, billing_plan: e.target.value }))}>
                <option value="starter">Starter</option>
                <option value="agency">Agency</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
            <div className="form-field">
              <label>Max Clients</label>
              <input type="number" value={form.max_clients || 10} onChange={e => setForm(f => ({ ...f, max_clients: +e.target.value }))} />
            </div>
            <div className="form-field">
              <label>Monthly Fee ($)</label>
              <input type="number" value={form.monthly_fee || 0} onChange={e => setForm(f => ({ ...f, monthly_fee: +e.target.value }))} />
            </div>
          </div>
          <button onClick={createAgency} className="btn-primary">Create Agency</button>
        </div>
      )}

      {view === 'clients' && selectedAgency && (
        <div>
          {stats && (
            <div className="agency-stats-row">
              {[['total_clients', 'Total Clients', '👥'], ['active_clients', 'Active', '✅'], ['total_monthly_revenue', 'Monthly Revenue', '💰']].map(([k, l, ico]) => (
                <div key={k} className="agency-stat">
                  <span className="stat-icon">{ico}</span>
                  <div className="stat-val">{k === 'total_monthly_revenue' ? `$${stats[k]}` : stats[k]}</div>
                  <div className="stat-label">{l}</div>
                </div>
              ))}
              <div className="agency-stat">
                <span className="stat-icon">📊</span>
                <div className="stat-val">{stats.plan_utilization}</div>
                <div className="stat-label">Plan Usage</div>
              </div>
            </div>
          )}
          <h3 style={{ marginBottom: 16 }}>Clients — {selectedAgency.name}</h3>
          {clients.length === 0 ? <p className="no-clients">No clients yet. Add your first client!</p> : (
            <div className="client-table">
              <div className="client-table-header">
                <span>Client</span><span>Industry</span><span>Budget/mo</span><span>Status</span><span>Actions</span>
              </div>
              {clients.map(c => (
                <div key={c.id} className="client-row">
                  <div className="client-info">
                    <div className="client-avatar">{c.name[0]}</div>
                    <div><div className="client-name">{c.name}</div><div className="client-email">{c.email}</div></div>
                  </div>
                  <span>{c.industry || '—'}</span>
                  <span>${c.monthly_budget}/mo</span>
                  <select value={c.status} onChange={e => updateClientStatus(c.id, e.target.value)}
                    style={{ color: STATUS_COLORS[c.status], fontWeight: 600 }}>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="churned">Churned</option>
                  </select>
                  <button className="btn-view-client">View</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'new-client' && (
        <div className="agency-form">
          <h3>Add Client to {selectedAgency?.name}</h3>
          {[['name', 'Client Name *'], ['email', 'Email'], ['company', 'Company'], ['industry', 'Industry']].map(([k, l]) => (
            <div key={k} className="form-field">
              <label>{l}</label>
              <input value={form[k] || ''} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} />
            </div>
          ))}
          <div className="form-field">
            <label>Monthly Budget ($)</label>
            <input type="number" value={form.monthly_budget || 0} onChange={e => setForm(f => ({ ...f, monthly_budget: +e.target.value }))} />
          </div>
          <div className="form-field">
            <label>Notes</label>
            <textarea value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} />
          </div>
          <button onClick={createClient} className="btn-primary">Add Client</button>
        </div>
      )}
    </div>
  );
}
