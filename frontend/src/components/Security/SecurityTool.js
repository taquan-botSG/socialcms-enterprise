import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './SecurityTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

export default function SecurityTool() {
  const [tfa, setTfa] = useState(null);
  const [ips, setIps] = useState([]);
  const [saml, setSaml] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [tab, setTab] = useState('2fa');
  const [enrolling, setEnrolling] = useState(false);
  const [enrollData, setEnrollData] = useState(null);
  const [code, setCode] = useState('');
  const [ipForm, setIpForm] = useState({ ip_address: '', label: '', cidr_notation: '' });
  const [samlForm, setSamlForm] = useState({});

  useEffect(() => {
    fetch('/api/security/2fa/status', { headers: h() }).then(r => r.json()).then(setTfa);
    fetch('/api/security/ip-whitelist', { headers: h() }).then(r => r.json()).then(setIps);
    fetch('/api/security/saml', { headers: h() }).then(r => r.json()).then(d => { setSaml(d); setSamlForm(d); });
    fetch('/api/security/audit-log', { headers: h() }).then(r => r.json()).then(d => setAuditLog(d.log || []));
  }, []);

  const enroll2FA = async () => {
    const r = await fetch('/api/security/2fa/enroll', { method: 'POST', headers: h(), body: JSON.stringify({ method: 'totp' }) });
    const d = await r.json();
    setEnrollData(d);
    setEnrolling(true);
  };

  const verify2FA = async () => {
    const r = await fetch('/api/security/2fa/verify', { method: 'POST', headers: h(), body: JSON.stringify({ code }) });
    const d = await r.json();
    if (d.verified) {
      toast.success('2FA enabled! Store your backup codes safely.');
      setEnrolling(false);
      setTfa({ is_enabled: true, method: 'totp', enrolled_at: new Date().toISOString() });
    } else toast.error('Invalid code. Try again.');
  };

  const disable2FA = async () => {
    if (!window.confirm('Disable 2FA? This will make your account less secure.')) return;
    await fetch('/api/security/2fa/disable', { method: 'POST', headers: h() });
    setTfa({ is_enabled: false }); toast.success('2FA disabled');
  };

  const addIP = async () => {
    if (!ipForm.ip_address) { toast.error('IP address required'); return; }
    const r = await fetch('/api/security/ip-whitelist', { method: 'POST', headers: h(), body: JSON.stringify(ipForm) });
    if (r.ok) { const d = await r.json(); setIps(ips => [...ips, d]); setIpForm({ ip_address: '', label: '', cidr_notation: '' }); toast.success('IP added'); }
    else toast.error('Failed to add IP');
  };

  const removeIP = async (id) => {
    await fetch(`/api/security/ip-whitelist/${id}`, { method: 'DELETE', headers: h() });
    setIps(ips => ips.filter(ip => ip.id !== id));
    toast.success('IP removed');
  };

  const saveSAML = async () => {
    const r = await fetch('/api/security/saml', { method: 'PUT', headers: h(), body: JSON.stringify(samlForm) });
    if (r.ok) { toast.success('SAML config saved'); setSaml(samlForm); }
    else toast.error('Save failed');
  };

  const testSAML = async () => {
    const r = await fetch('/api/security/saml/test', { method: 'POST', headers: h() });
    const d = await r.json();
    if (d.status === 'success') toast.success('SAML connection successful!');
    else toast.error(d.error || 'SAML test failed');
  };

  const STATUS_COLORS = { success: '#2f9e44', failed: '#c92a2a' };

  return (
    <div className="sec-container">
      <div className="sec-header">
        <div><h2>🔒 Advanced Security</h2><p>Two-factor auth, IP whitelisting, SSO/SAML & audit logs</p></div>
      </div>
      <div className="sec-tabs">
        {[['2fa', '🔑 2FA'], ['ip', '🌐 IP Whitelist'], ['saml', '🏢 SSO/SAML'], ['audit', '📋 Audit Log']].map(([id, label]) => (
          <button key={id} className={`sec-tab ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === '2fa' && (
        <div className="sec-card">
          <h3>Two-Factor Authentication</h3>
          {tfa && (
            <div className="tfa-status">
              <div className={`tfa-badge ${tfa.is_enabled ? 'enabled' : 'disabled'}`}>
                {tfa.is_enabled ? '🔐 2FA Enabled' : '⚠️ 2FA Disabled'}
              </div>
              {tfa.is_enabled && <div className="tfa-meta">Method: {tfa.method?.toUpperCase()} | Enrolled: {tfa.enrolled_at ? new Date(tfa.enrolled_at).toLocaleDateString() : '—'}</div>}
            </div>
          )}
          {!enrolling && !tfa?.is_enabled && (
            <div>
              <p>Protect your account with time-based one-time passwords (TOTP).</p>
              <button onClick={enroll2FA} className="btn-enable-2fa">Enable 2FA with Authenticator App</button>
            </div>
          )}
          {enrolling && enrollData && (
            <div className="enroll-flow">
              <h4>Step 1: Scan QR Code</h4>
              <img src={enrollData.qr_url} alt="QR Code" className="qr-code" />
              <p className="secret-display">Or enter manually: <code>{enrollData.secret}</code></p>
              <h4>Step 2: Enter Code from Authenticator</h4>
              <div className="code-input-row">
                <input value={code} onChange={e => setCode(e.target.value)} placeholder="123456" maxLength={6} className="code-input" />
                <button onClick={verify2FA} className="btn-verify-2fa">Verify</button>
              </div>
              {enrollData.backup_codes && (
                <div className="backup-codes">
                  <h4>Backup Codes (save these!)</h4>
                  <div className="backup-grid">
                    {enrollData.backup_codes.map((c, i) => <code key={i}>{c}</code>)}
                  </div>
                </div>
              )}
            </div>
          )}
          {tfa?.is_enabled && <button onClick={disable2FA} className="btn-disable-2fa">Disable 2FA</button>}
        </div>
      )}

      {tab === 'ip' && (
        <div>
          <div className="sec-card">
            <h3>IP Whitelist</h3>
            <p>Restrict access to specific IP addresses or ranges. Leave empty to allow all IPs.</p>
            <div className="ip-form">
              <input value={ipForm.ip_address} onChange={e => setIpForm(f => ({ ...f, ip_address: e.target.value }))} placeholder="IP Address (e.g. 192.168.1.1)" />
              <input value={ipForm.cidr_notation} onChange={e => setIpForm(f => ({ ...f, cidr_notation: e.target.value }))} placeholder="CIDR (e.g. /24)" style={{ maxWidth: 100 }} />
              <input value={ipForm.label} onChange={e => setIpForm(f => ({ ...f, label: e.target.value }))} placeholder="Label (e.g. Office)" />
              <button onClick={addIP} className="btn-add-ip">Add IP</button>
            </div>
          </div>
          {ips.length === 0 ? <div className="ip-empty">No IPs whitelisted. All IPs can access your account.</div> : (
            <div className="ip-table">
              <div className="ip-header"><span>IP Address</span><span>CIDR</span><span>Label</span><span>Status</span><span></span></div>
              {ips.map(ip => (
                <div key={ip.id} className="ip-row">
                  <span className="ip-addr">{ip.ip_address}</span>
                  <span>{ip.cidr_notation || '—'}</span>
                  <span>{ip.label || '—'}</span>
                  <span className={ip.is_active ? 'ip-active' : 'ip-inactive'}>{ip.is_active ? 'Active' : 'Inactive'}</span>
                  <button onClick={() => removeIP(ip.id)} className="btn-remove-ip">Remove</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'saml' && (
        <div className="sec-card">
          <h3>SSO / SAML Configuration</h3>
          <p>Configure SAML 2.0 SSO to allow users to log in with your company identity provider (Okta, Azure AD, etc.)</p>
          {[['idp_entity_id', 'IdP Entity ID'], ['idp_sso_url', 'IdP SSO URL'], ['idp_slo_url', 'IdP SLO URL (optional)'], ['sp_entity_id', 'SP Entity ID'], ['domain_restriction', 'Email Domain Restriction (e.g. company.com)']].map(([k, l]) => (
            <div key={k} className="form-field">
              <label>{l}</label>
              <input value={samlForm[k] || ''} onChange={e => setSamlForm(f => ({ ...f, [k]: e.target.value }))} placeholder={l} />
            </div>
          ))}
          <div className="form-field">
            <label>IdP Certificate (PEM)</label>
            <textarea value={samlForm.idp_certificate || ''} onChange={e => setSamlForm(f => ({ ...f, idp_certificate: e.target.value }))} rows={5} placeholder="-----BEGIN CERTIFICATE-----..." />
          </div>
          <div className="saml-toggles">
            <label className="toggle-label"><input type="checkbox" checked={!!samlForm.force_sso} onChange={e => setSamlForm(f => ({ ...f, force_sso: e.target.checked }))} /> Force SSO for all users</label>
            <label className="toggle-label"><input type="checkbox" checked={!!samlForm.provisioning} onChange={e => setSamlForm(f => ({ ...f, provisioning: e.target.checked }))} /> Auto-provision new users</label>
          </div>
          <div className="saml-actions">
            <button onClick={saveSAML} className="btn-primary">Save SAML Config</button>
            <button onClick={testSAML} className="btn-test-saml">Test Connection</button>
          </div>
          <div className="sp-metadata">
            <h4>Your SP Metadata URL</h4>
            <code>/api/security/saml/metadata/YOUR_USER_ID</code>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div>
          <h3>Security Audit Log</h3>
          <div className="audit-table">
            <div className="audit-header"><span>Event</span><span>IP Address</span><span>Status</span><span>Timestamp</span></div>
            {auditLog.map(e => (
              <div key={e.id} className="audit-row">
                <span className="audit-event">{e.event.replace(/_/g, ' ')}</span>
                <span className="audit-ip">{e.ip_address}</span>
                <span style={{ color: STATUS_COLORS[e.status] || '#495057', fontWeight: 600 }}>{e.status}</span>
                <span>{new Date(e.timestamp).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
