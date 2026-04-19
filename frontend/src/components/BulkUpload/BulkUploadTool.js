import React, { useState, useRef } from 'react';
import { bulkApi } from '../../services/api';
import toast from 'react-hot-toast';
import './BulkUploadTool.css';

export default function BulkUploadTool() {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('upload');
  const [manualRows, setManualRows] = useState([
    { content: '', platforms: 'twitter', hashtags: '', title: '' },
  ]);
  const fileRef = useRef();

  async function loadHistory() {
    try {
      const { data } = await bulkApi.history();
      setHistory(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function downloadTemplate() {
    try {
      const { data } = await bulkApi.template();
      const blob = new Blob([data.template], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'socialcms_bulk_template.csv';
      a.click();
    } catch (err) {
      toast.error('Failed to download template');
    }
  }

  async function handleFileUpload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await bulkApi.upload(formData);
      setResult(data);
      toast.success(`Uploaded! ${data.processed_rows} posts created`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }

  async function handleManualUpload() {
    const validRows = manualRows.filter(r => r.content.trim());
    if (validRows.length === 0) {
      toast.error('Add at least one row with content');
      return;
    }
    setUploading(true);
    try {
      const rows = validRows.map(r => ({
        content: r.content,
        platforms: r.platforms,
        hashtags: r.hashtags,
        title: r.title,
      }));
      const { data } = await bulkApi.uploadJson({ rows });
      setResult(data);
      toast.success(`Created ${data.processed_rows} drafts!`);
    } catch (err) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function addRow() {
    setManualRows(prev => [...prev, { content: '', platforms: 'twitter', hashtags: '', title: '' }]);
  }

  function updateRow(i, field, value) {
    setManualRows(prev => prev.map((row, idx) => idx === i ? { ...row, [field]: value } : row));
  }

  function removeRow(i) {
    setManualRows(prev => prev.filter((_, idx) => idx !== i));
  }

  return (
    <div className="bulk-upload-tool">
      <div className="bulk-upload-tool__header">
        <div>
          <h2>Bulk Content Upload</h2>
          <p className="subtitle">Upload multiple posts at once via CSV or manual entry</p>
        </div>
        <div className="header-actions">
          <button className="btn btn--secondary" onClick={downloadTemplate}>📥 Download Template</button>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab ${activeTab === 'upload' ? 'tab--active' : ''}`} onClick={() => setActiveTab('upload')}>📁 CSV Upload</button>
        <button className={`tab ${activeTab === 'manual' ? 'tab--active' : ''}`} onClick={() => setActiveTab('manual')}>✏️ Manual Entry</button>
        <button className={`tab ${activeTab === 'history' ? 'tab--active' : ''}`} onClick={() => { setActiveTab('history'); loadHistory(); }}>📋 History</button>
      </div>

      {activeTab === 'upload' && (
        <div className="upload-tab">
          <div
            className={`drop-zone ${dragOver ? 'drop-zone--over' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.txt"
              style={{ display: 'none' }}
              onChange={e => handleFileUpload(e.target.files[0])}
            />
            <div className="drop-zone__icon">📊</div>
            <div className="drop-zone__title">{uploading ? 'Uploading...' : 'Drop CSV file here or click to browse'}</div>
            <div className="drop-zone__subtitle">Supports .csv and .tsv files</div>
          </div>

          <div className="csv-format-info">
            <div className="format-title">📋 CSV Format</div>
            <div className="format-columns">
              <div className="format-col"><strong>content</strong> (required) — Post text</div>
              <div className="format-col"><strong>platforms</strong> — Comma-separated (twitter, facebook, instagram, linkedin)</div>
              <div className="format-col"><strong>hashtags</strong> — Comma-separated tags</div>
              <div className="format-col"><strong>title</strong> — Optional post name</div>
              <div className="format-col"><strong>scheduled_at</strong> — Optional: YYYY-MM-DD HH:MM</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'manual' && (
        <div className="manual-tab">
          <div className="manual-rows">
            <div className="manual-header">
              <span className="col-flex2">Content *</span>
              <span className="col-flex1">Platforms</span>
              <span className="col-flex1">Hashtags</span>
              <span className="col-flex1">Title</span>
              <span style={{ width: 32 }}></span>
            </div>
            {manualRows.map((row, i) => (
              <div key={i} className="manual-row">
                <textarea
                  className="col-flex2"
                  value={row.content}
                  onChange={e => updateRow(i, 'content', e.target.value)}
                  placeholder="Post content..."
                  rows={2}
                />
                <input
                  className="col-flex1"
                  value={row.platforms}
                  onChange={e => updateRow(i, 'platforms', e.target.value)}
                  placeholder="twitter"
                />
                <input
                  className="col-flex1"
                  value={row.hashtags}
                  onChange={e => updateRow(i, 'hashtags', e.target.value)}
                  placeholder="tag1, tag2"
                />
                <input
                  className="col-flex1"
                  value={row.title}
                  onChange={e => updateRow(i, 'title', e.target.value)}
                  placeholder="Optional title"
                />
                <button className="btn-icon btn-icon--danger" onClick={() => removeRow(i)}>✕</button>
              </div>
            ))}
          </div>
          <div className="manual-footer">
            <button className="btn btn--secondary" onClick={addRow}>+ Add Row</button>
            <button className="btn btn--primary" onClick={handleManualUpload} disabled={uploading}>
              {uploading ? '⏳ Uploading...' : `📤 Upload ${manualRows.filter(r => r.content.trim()).length} Posts`}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="history-tab">
          {history.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <p>No upload history yet</p>
            </div>
          ) : (
            <div className="history-list">
              {history.map(upload => (
                <div key={upload.id} className="history-item">
                  <div className="history-item__icon">{upload.status === 'completed' ? '✅' : '❌'}</div>
                  <div className="history-item__info">
                    <div className="history-item__filename">{upload.filename}</div>
                    <div className="history-item__meta">
                      {upload.processed_rows} processed, {upload.failed_rows} failed • {new Date(upload.created_at).toLocaleString()}
                    </div>
                    {upload.errors?.length > 0 && (
                      <div className="history-item__errors">
                        {upload.errors.slice(0, 3).map((e, i) => <div key={i}>Row {e.row}: {e.error}</div>)}
                      </div>
                    )}
                  </div>
                  <div className={`history-status history-status--${upload.status}`}>{upload.status}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Result Display */}
      {result && (
        <div className="upload-result">
          <div className="result-header">
            {result.status === 'completed' ? '✅' : '⚠️'} Upload {result.status}
          </div>
          <div className="result-stats">
            <div className="result-stat result-stat--success">
              <span className="result-stat-num">{result.processed_rows}</span>
              <span>Created</span>
            </div>
            <div className="result-stat result-stat--warning">
              <span className="result-stat-num">{result.total_rows}</span>
              <span>Total</span>
            </div>
            {result.failed_rows > 0 && (
              <div className="result-stat result-stat--error">
                <span className="result-stat-num">{result.failed_rows}</span>
                <span>Failed</span>
              </div>
            )}
          </div>
          {result.errors?.length > 0 && (
            <div className="result-errors">
              <div className="result-errors-title">Errors:</div>
              {result.errors.map((e, i) => <div key={i} className="result-error-item">Row {e.row}: {e.error}</div>)}
            </div>
          )}
          <button className="btn btn--secondary" onClick={() => setResult(null)}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
