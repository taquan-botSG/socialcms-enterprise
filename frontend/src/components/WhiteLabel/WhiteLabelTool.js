import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './WhiteLabelTool.css';

const API = '/api/white-label';
const DEFAULT = {
  brand_name: 'SocialCMS', primary_color: '#3b5bdb', secondary_color: '#7950f2',
  accent_color: '#f03e3e', background_color: '#f8f9fa', text_color: '#212529',
  sidebar_color: '#ffffff', font_family: 'Inter, sans-serif', font_size_base: '14px',
  border_radius: '8px', custom_domain: '', subdomain: '', support_email: '',
  custom_css: '', hide_powered_by: false, custom_login_message: '', custom_footer_text: '',
};

export default function WhiteLabelTool() {
  const [config, setConfig] = useState(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('branding');

  useEffect(() => {
    fetch(API, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      .then(r => r.json()).then(d => { setConfig({ ...DEFAULT, ...d }); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const r = await fetch(API, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(config),
      });
      if (r.ok) toast.success('Branding saved!');
      else toast.error('Save failed');
    } finally { setSaving(false); }
  };

  const verifyDomain = async () => {
    const r = await fetch(`${API}/verify-domain`, { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
    const d = await r.json();
    if (d.verified) toast.success('Domain verified!'); else toast.error(d.error);
  };

  const field = (key, label, type = 'text', opts = {}) => (
    <div className="wl-field">
      <label>{label}</label>
      {type === 'color' ? (
        <div className="wl-color-row">
          <input type="color" value={config[key] || '#000'} onChange={e => setConfig(c => ({ ...c, [key]: e.target.value }))} />
          <input type="text" value={config[key] || ''} onChange={e => setConfig(c => ({ ...c, [key]: e.target.value }))} placeholder="#000000" />
        </div>
      ) : type === 'checkbox' ? (
        <label className="wl-toggle">
          <input type="checkbox" checked={!!config[key]} onChange={e => setConfig(c => ({ ...c, [key]: e.target.checked }))} />
          <span>{config[key] ? 'Enabled' : 'Disabled'}</span>
        </label>
      ) : type === 'textarea' ? (
        <textarea value={config[key] || ''} onChange={e => setConfig(c => ({ ...c, [key]: e.target.value }))} rows={4} placeholder={opts.placeholder} />
      ) : (
        <input type={type} value={config[key] || ''} onChange={e => setConfig(c => ({ ...c, [key]: e.target.value }))} placeholder={opts.placeholder} />
      )}
    </div>
  );

  if (loading) return <div className="wl-loading">Loading branding config...</div>;

  return (
    <div className="wl-container">
      <div className="wl-header">
        <div>
          <h2>🎨 White-Label Configuration</h2>
          <p>Customize branding, domain, and visual identity for your platform</p>
        </div>
        <button className="btn-save" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : '💾 Save Changes'}
        </button>
      </div>

      {/* Live Preview Banner */}
      <div className="wl-preview" style={{ backgroundColor: config.primary_color, borderRadius: config.border_radius }}>
        <div style={{ fontFamily: config.font_family, color: '#fff' }}>
          <strong>{config.brand_name}</strong> — Live Preview
        </div>
        <div className="wl-preview-pills">
          {['primary_color', 'secondary_color', 'accent_color'].map(k => (
            <span key={k} className="wl-pill" style={{ backgroundColor: config[k] }} title={k.replace('_color', '')}></span>
          ))}
        </div>
      </div>

      <div className="wl-tabs">
        {[['branding', '🎨 Branding'], ['colors', '🌈 Colors'], ['domain', '🌐 Domain'], ['advanced', '⚙️ Advanced']].map(([id, label]) => (
          <button key={id} className={`wl-tab ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>{label}</button>
        ))}
      </div>

      <div className="wl-body">
        {activeTab === 'branding' && (
          <div className="wl-section">
            <h3>Brand Identity</h3>
            {field('brand_name', 'Brand Name', 'text', { placeholder: 'SocialCMS' })}
            {field('brand_logo_url', 'Logo URL', 'url', { placeholder: 'https://your-brand.com/logo.png' })}
            {field('favicon_url', 'Favicon URL', 'url', { placeholder: 'https://your-brand.com/favicon.ico' })}
            {field('font_family', 'Font Family', 'text', { placeholder: 'Inter, sans-serif' })}
            {field('font_size_base', 'Base Font Size', 'text', { placeholder: '14px' })}
            {field('border_radius', 'Border Radius', 'text', { placeholder: '8px' })}
          </div>
        )}
        {activeTab === 'colors' && (
          <div className="wl-section">
            <h3>Color Scheme</h3>
            <div className="wl-color-grid">
              {field('primary_color', 'Primary Color', 'color')}
              {field('secondary_color', 'Secondary Color', 'color')}
              {field('accent_color', 'Accent Color', 'color')}
              {field('background_color', 'Background Color', 'color')}
              {field('text_color', 'Text Color', 'color')}
              {field('sidebar_color', 'Sidebar Color', 'color')}
            </div>
          </div>
        )}
        {activeTab === 'domain' && (
          <div className="wl-section">
            <h3>Custom Domain</h3>
            {field('custom_domain', 'Custom Domain', 'text', { placeholder: 'app.yourcompany.com' })}
            {field('subdomain', 'Subdomain', 'text', { placeholder: 'yourcompany' })}
            <button className="btn-verify" onClick={verifyDomain}>🔍 Verify Domain</button>
            <div className="wl-dns-info">
              <h4>DNS Setup Instructions</h4>
              <p>Add this CNAME record to your DNS provider:</p>
              <code>CNAME {config.custom_domain || 'your-domain.com'} → app.socialcms.io</code>
            </div>
            {field('support_email', 'Support Email', 'email', { placeholder: 'support@yourcompany.com' })}
            {field('from_email', 'From Email', 'email', { placeholder: 'noreply@yourcompany.com' })}
            {field('email_footer', 'Email Footer', 'textarea', { placeholder: '© 2026 YourCompany. All rights reserved.' })}
          </div>
        )}
        {activeTab === 'advanced' && (
          <div className="wl-section">
            <h3>Advanced Settings</h3>
            {field('hide_powered_by', 'Hide "Powered by SocialCMS"', 'checkbox')}
            {field('custom_login_message', 'Custom Login Message', 'text', { placeholder: 'Welcome to Your Company Portal' })}
            {field('custom_footer_text', 'Custom Footer Text', 'text', { placeholder: '© 2026 Your Company' })}
            {field('custom_css', 'Custom CSS', 'textarea', { placeholder: '/* Add your custom styles here */\n.sidebar { box-shadow: none; }' })}
          </div>
        )}
      </div>
    </div>
  );
}
