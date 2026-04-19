import React, { useState, useEffect } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../../services/api';
import toast from 'react-hot-toast';
import './Reports.css';

const ALL_METRICS = [
  { id: 'impressions', label: 'Impressions', category: 'Reach' },
  { id: 'reach', label: 'Reach', category: 'Reach' },
  { id: 'clicks', label: 'Clicks', category: 'Engagement' },
  { id: 'likes', label: 'Likes', category: 'Engagement' },
  { id: 'comments', label: 'Comments', category: 'Engagement' },
  { id: 'shares', label: 'Shares', category: 'Engagement' },
  { id: 'engagement_rate', label: 'Engagement Rate %', category: 'Engagement' },
  { id: 'followers_gained', label: 'Followers Gained', category: 'Growth' },
  { id: 'ctr', label: 'CTR %', category: 'Conversion' },
  { id: 'conversion_rate', label: 'Conversion Rate %', category: 'Conversion' },
  { id: 'saves', label: 'Saves', category: 'Engagement' },
  { id: 'reposts', label: 'Reposts', category: 'Engagement' },
];
const PLATFORMS = ['twitter', 'facebook', 'instagram', 'linkedin', 'rednote'];

function ReportCard({ report, onEdit, onDelete, onExportCsv, onExportPdf, onPreview }) {
  return (
    <div className="report-card">
      <div className="report-card-header">
        <div>
          <h4>{report.name}</h4>
          {report.description && <p>{report.description}</p>}
        </div>
        <div className="report-menu">
          <button className="btn btn-ghost btn-sm" onClick={() => onPreview(report)}>👁 Preview</button>
          <button className="btn btn-ghost btn-sm" onClick={() => onExportCsv(report)}>⬇ CSV</button>
          <button className="btn btn-ghost btn-sm" onClick={() => onExportPdf(report)}>📄 PDF</button>
          <button className="btn btn-ghost btn-sm" onClick={() => onEdit(report)}>✏️</button>
          <button className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(report)}>🗑️</button>
        </div>
      </div>
      <div className="report-meta">
        <span className="report-badge">{report.date_range}</span>
        {(report.platforms || []).slice(0, 3).map(p => (
          <span key={p} className="report-badge platform">{p}</span>
        ))}
        {(report.metrics || []).slice(0, 3).map(m => (
          <span key={m} className="report-badge metric">{m}</span>
        ))}
        {report.schedule && <span className="report-badge schedule">⏰ {report.schedule}</span>}
      </div>
      {report.last_generated && (
        <div className="report-last-gen">
          Last generated: {new Date(report.last_generated).toLocaleDateString()}
        </div>
      )}
    </div>
  );
}

function ReportBuilder({ report, onClose, onSave }) {
  const [form, setForm] = useState(report || {
    name: 'My Report',
    description: '',
    metrics: ['impressions', 'reach', 'engagement_rate'],
    platforms: ['twitter', 'facebook'],
    date_range: '30d',
    schedule: '',
  });

  const toggleMetric = (id) => {
    setForm(prev => ({
      ...prev,
      metrics: prev.metrics.includes(id) ? prev.metrics.filter(m => m !== id) : [...prev.metrics, id],
    }));
  };

  const togglePlatform = (p) => {
    setForm(prev => ({
      ...prev,
      platforms: prev.platforms.includes(p) ? prev.platforms.filter(x => x !== p) : [...prev.platforms, p],
    }));
  };

  const metricCategories = [...new Set(ALL_METRICS.map(m => m.category))];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box report-builder" onClick={e => e.stopPropagation()}>
        <h3>📊 {report ? 'Edit Report' : 'Create Report'}</h3>
        <div className="builder-grid">
          <div className="form-group span-2">
            <label>Report Name</label>
            <input className="form-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          </div>
          <div className="form-group span-2">
            <label>Description</label>
            <input className="form-input" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Optional" />
          </div>
          <div className="form-group">
            <label>Date Range</label>
            <select className="form-input" value={form.date_range} onChange={e => setForm({...form, date_range: e.target.value})}>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
          <div className="form-group">
            <label>Schedule</label>
            <select className="form-input" value={form.schedule || ''} onChange={e => setForm({...form, schedule: e.target.value})}>
              <option value="">None</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="form-group span-2">
            <label>Platforms</label>
            <div className="checkbox-grid">
              {PLATFORMS.map(p => (
                <label key={p} className="checkbox-label">
                  <input type="checkbox" checked={form.platforms.includes(p)} onChange={() => togglePlatform(p)} />
                  {p}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group span-2">
            <label>Metrics</label>
            {metricCategories.map(cat => (
              <div key={cat} className="metric-category">
                <span className="metric-cat-label">{cat}</span>
                <div className="checkbox-grid">
                  {ALL_METRICS.filter(m => m.category === cat).map(m => (
                    <label key={m.id} className="checkbox-label">
                      <input type="checkbox" checked={form.metrics.includes(m.id)} onChange={() => toggleMetric(m.id)} />
                      {m.label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onSave(form)} disabled={!form.name}>
            {report ? 'Update Report' : 'Create Report'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PreviewModal({ report, data, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box preview-modal" onClick={e => e.stopPropagation()}>
        <div className="preview-header">
          <h3>👁 Preview: {report.name}</h3>
          <span>{report.date_range} • {(report.platforms || []).join(', ')}</span>
        </div>
        <div className="preview-table-wrapper">
          {data && data.length > 0 ? (
            <table className="preview-table">
              <thead>
                <tr>
                  {Object.keys(data[0]).map(k => <th key={k}>{k}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i}>
                    {Object.values(row).map((v, j) => (
                      <td key={j}>{typeof v === 'number' ? v.toLocaleString() : String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">No data available</div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default function ReportsTool() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [previewReport, setPreviewReport] = useState(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const data = await apiGet('/api/reports');
      setReports(data.reports || []);
    } catch (e) {
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadReports(); }, []);

  const handleSave = async (form) => {
    try {
      if (editingReport) {
        const res = await apiPut(`/api/reports/${editingReport.id}`, form);
        setReports(prev => prev.map(r => r.id === editingReport.id ? res.report : r));
        toast.success('Report updated');
      } else {
        const res = await apiPost('/api/reports', form);
        setReports(prev => [res.report, ...prev]);
        toast.success('Report created');
      }
      setShowBuilder(false);
      setEditingReport(null);
    } catch (e) {
      toast.error('Failed to save report');
    }
  };

  const handleEdit = (report) => {
    setEditingReport(report);
    setShowBuilder(true);
  };

  const handleDelete = async (report) => {
    if (!window.confirm(`Delete "${report.name}"?`)) return;
    try {
      await apiDelete(`/api/reports/${report.id}`);
      setReports(prev => prev.filter(r => r.id !== report.id));
      toast.success('Deleted');
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const handleExportCsv = (report) => {
    const token = localStorage.getItem('token');
    window.open(`/api/reports/${report.id}/export/csv`, '_blank');
  };

  const handleExportPdf = (report) => {
    window.open(`/api/reports/${report.id}/export/pdf`, '_blank');
  };

  const handlePreview = async (report) => {
    try {
      const res = await apiGet(`/api/reports/${report.id}/preview`);
      setPreviewReport(report);
      setPreviewData(res.data);
    } catch (e) {
      toast.error('Failed to load preview');
    }
  };

  return (
    <div className="reports-tool">
      <div className="tool-header">
        <h2>📋 Custom Reports</h2>
        <p className="tool-subtitle">Build custom analytics reports and export as PDF or CSV</p>
      </div>

      <div className="reports-toolbar">
        <div className="reports-stats">
          <span><strong>{reports.length}</strong> reports</span>
          <span><strong>{reports.filter(r => r.schedule).length}</strong> scheduled</span>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingReport(null); setShowBuilder(true); }}>
          ➕ New Report
        </button>
      </div>

      {loading && <div className="loading-spinner">⏳ Loading reports...</div>}
      {!loading && reports.length === 0 && (
        <div className="empty-state">
          <p>No reports yet. Create your first custom report.</p>
          <button className="btn btn-primary" onClick={() => setShowBuilder(true)}>Create Report</button>
        </div>
      )}

      <div className="reports-list">
        {reports.map(r => (
          <ReportCard
            key={r.id}
            report={r}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onExportCsv={handleExportCsv}
            onExportPdf={handleExportPdf}
            onPreview={handlePreview}
          />
        ))}
      </div>

      {showBuilder && (
        <ReportBuilder
          report={editingReport}
          onClose={() => { setShowBuilder(false); setEditingReport(null); }}
          onSave={handleSave}
        />
      )}

      {previewReport && (
        <PreviewModal
          report={previewReport}
          data={previewData}
          onClose={() => { setPreviewReport(null); setPreviewData(null); }}
        />
      )}
    </div>
  );
}
