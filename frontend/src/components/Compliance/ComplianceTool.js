import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './ComplianceTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

const RULE_TYPE_ICONS = { gdpr: '🇪🇺', retention: '📦', pii_scan: '🔍', content_policy: '📋', archiving: '🗄️' };
const RULE_TYPE_COLORS = { gdpr: '#339af0', retention: '#f59f00', pii_scan: '#7950f2', content_policy: '#37b24d', archiving: '#868e96' };

export default function ComplianceTool() {
  const [rules, setRules] = useState([]);
  const [archives, setArchives] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [tab, setTab] = useState('dashboard');
  const [running, setRunning] = useState({});

  useEffect(() => {
    Promise.all([
      fetch('/api/compliance/rules', { headers: h() }).then(r => r.json()),
      fetch('/api/compliance/archives', { headers: h() }).then(r => r.json()),
      fetch('/api/compliance/dashboard', { headers: h() }).then(r => r.json()),
    ]).then(([r, a, d]) => { setRules(r); setArchives(a); setDashboard(d); });
  }, []);

  const runRule = async (id) => {
    setRunning(r => ({ ...r, [id]: true }));
    const res = await fetch(`/api/compliance/rules/${id}/run`, { method: 'POST', headers: h() });
    const d = await res.json();
    toast.success(`Rule completed: ${d.violations_found} violations found`);
    setRunning(r => ({ ...r, [id]: false }));
    const updated = await fetch('/api/compliance/rules', { headers: h() }).then(r => r.json());
    setRules(updated);
  };

  const toggleRule = async (rule) => {
    await fetch(`/api/compliance/rules/${rule.id}`, { method: 'PUT', headers: h(), body: JSON.stringify({ is_active: !rule.is_active }) });
    setRules(rules.map(r => r.id === rule.id ? { ...r, is_active: !r.is_active } : r));
  };

  const gdprExport = async () => {
    const r = await fetch('/api/compliance/gdpr/export', { method: 'POST', headers: h() });
    const d = await r.json();
    toast.success(`Export queued: ${d.request_id}`);
  };

  const gdprDelete = async () => {
    if (!window.confirm('Request data erasure? This will delete your personal data permanently.')) return;
    const r = await fetch('/api/compliance/gdpr/delete', { method: 'POST', headers: h() });
    const d = await r.json();
    toast.success(`Erasure request: ${d.request_id}`);
  };

  return (
    <div className="comp-container">
      <div className="comp-header">
        <div><h2>⚖️ Compliance & Archiving</h2><p>GDPR, data retention, content policies & archiving</p></div>
      </div>

      <div className="comp-tabs">
        {[['dashboard', '📊 Dashboard'], ['rules', '📋 Rules'], ['archives', '🗄️ Archives'], ['gdpr', '🇪🇺 GDPR']].map(([id, label]) => (
          <button key={id} className={`comp-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'dashboard' && dashboard && (
        <div>
          <div className="comp-stats">
            {[
              ['Total Rules', dashboard.total_rules, '📋'], ['Active Rules', dashboard.active_rules, '✅'],
              ['Violations', dashboard.total_violations, '⚠️'], ['Archived', dashboard.archived_items, '🗄️'],
              ['GDPR Score', `${dashboard.gdpr_compliance_score}%`, '🛡️'],
            ].map(([label, val, ico]) => (
              <div key={label} className="comp-stat">
                <span className="comp-stat-ico">{ico}</span>
                <div className="comp-stat-val">{val}</div>
                <div className="comp-stat-label">{label}</div>
              </div>
            ))}
          </div>
          <div className="comp-card">
            <h3>📅 Upcoming Reviews</h3>
            {(dashboard.upcoming_reviews || []).map((r, i) => (
              <div key={i} className="review-item"><span>{r.name}</span><span className="review-date">{r.due}</span></div>
            ))}
          </div>
        </div>
      )}

      {tab === 'rules' && (
        <div>
          <h3>Compliance Rules</h3>
          {rules.map(rule => (
            <div key={rule.id} className="rule-card" style={{ borderLeft: `4px solid ${RULE_TYPE_COLORS[rule.rule_type] || '#868e96'}` }}>
              <div className="rule-header">
                <div className="rule-info">
                  <span className="rule-icon">{RULE_TYPE_ICONS[rule.rule_type] || '📋'}</span>
                  <div>
                    <div className="rule-name">{rule.name}</div>
                    <div className="rule-desc">{rule.description}</div>
                  </div>
                </div>
                <div className="rule-actions">
                  <span className={`rule-status ${rule.is_active ? 'active' : 'inactive'}`}>{rule.is_active ? 'Active' : 'Inactive'}</span>
                  <button className="btn-toggle" onClick={() => toggleRule(rule)}>{rule.is_active ? 'Disable' : 'Enable'}</button>
                  <button className="btn-run" onClick={() => runRule(rule.id)} disabled={running[rule.id]}>
                    {running[rule.id] ? 'Running...' : '▶ Run Now'}
                  </button>
                </div>
              </div>
              <div className="rule-meta">
                <span>Type: <strong>{rule.rule_type}</strong></span>
                <span>Runs: <strong>{rule.run_count}</strong></span>
                <span>Violations: <strong>{rule.violations_found}</strong></span>
                {rule.last_run && <span>Last run: <strong>{new Date(rule.last_run).toLocaleDateString()}</strong></span>}
                <span>Auto-enforce: <strong>{rule.auto_enforce ? '✅' : '❌'}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'archives' && (
        <div>
          <h3>Content Archives</h3>
          {archives.length === 0 ? (
            <div className="comp-empty">No archived content. Archives are created automatically by compliance rules.</div>
          ) : (
            <div className="archive-table">
              <div className="archive-header"><span>Type</span><span>Platform</span><span>Reason</span><span>Archived</span><span>Retain Until</span></div>
              {archives.map(a => (
                <div key={a.id} className="archive-row">
                  <span className="archive-type">{a.content_type}</span>
                  <span>{a.platform || '—'}</span>
                  <span>{a.archived_reason}</span>
                  <span>{new Date(a.archived_at).toLocaleDateString()}</span>
                  <span>{a.retention_until ? new Date(a.retention_until).toLocaleDateString() : '∞'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'gdpr' && (
        <div className="gdpr-section">
          <h3>🇪🇺 GDPR Compliance Tools</h3>
          <div className="gdpr-cards">
            <div className="gdpr-card">
              <h4>📥 Data Export (Art. 20)</h4>
              <p>Export all your personal data in a machine-readable format (JSON/CSV). Processed within 24 hours.</p>
              <button onClick={gdprExport} className="btn-gdpr-export">Request Data Export</button>
            </div>
            <div className="gdpr-card gdpr-danger">
              <h4>🗑️ Right to Erasure (Art. 17)</h4>
              <p>Request deletion of all your personal data. Processed within 30 days as required by GDPR.</p>
              <button onClick={gdprDelete} className="btn-gdpr-delete">Request Erasure</button>
            </div>
            <div className="gdpr-card">
              <h4>📋 Consent Management</h4>
              <p>View and manage data processing consents granted to SocialCMS and connected platforms.</p>
              <div className="consent-item"><span>Analytics tracking</span><span className="consent-yes">✅ Granted</span></div>
              <div className="consent-item"><span>Marketing emails</span><span className="consent-no">❌ Not granted</span></div>
              <div className="consent-item"><span>Platform API access</span><span className="consent-yes">✅ Granted</span></div>
            </div>
            <div className="gdpr-card">
              <h4>🔒 Data Retention Policy</h4>
              <p>Current retention settings for your account data.</p>
              <div className="retention-list">
                <div className="retention-item"><span>Posts & content</span><span>90 days</span></div>
                <div className="retention-item"><span>Analytics data</span><span>2 years</span></div>
                <div className="retention-item"><span>Inbox messages</span><span>1 year</span></div>
                <div className="retention-item"><span>Audit logs</span><span>7 years</span></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
