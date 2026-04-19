import React, { useState, useEffect } from 'react';
import { templatesApi } from '../../services/api';
import toast from 'react-hot-toast';
import './TemplatesTool.css';

const CATEGORY_ICONS = {
  general: '📄', promotional: '📢', educational: '📚', engagement: '💬',
  announcement: '📣', product: '🛍️', event: '🎉', seasonal: '🌸', thought_leadership: '💡',
};

function TemplateCard({ template, onSelect, onUse, onDelete, isSelected }) {
  return (
    <div className={`template-card ${isSelected ? 'template-card--selected' : ''}`} onClick={() => onSelect(template)}>
      <div className="template-card__header">
        <span className="template-card__category-icon">{CATEGORY_ICONS[template.category] || '📄'}</span>
        <div className="template-card__title">{template.name}</div>
        {template.is_shared && <span className="shared-badge">Shared</span>}
      </div>
      <div className="template-card__content">{template.content.substring(0, 120)}...</div>
      <div className="template-card__meta">
        <span>{template.category}</span>
        <span>Used {template.use_count}×</span>
        {template.hashtags?.length > 0 && <span>{template.hashtags.length} hashtags</span>}
      </div>
      <div className="template-card__platforms">
        {(template.platforms || []).map(p => <span key={p} className="platform-tag">{p}</span>)}
      </div>
      <div className="template-card__actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn--primary btn--sm" onClick={() => onUse(template)}>Use Template</button>
        <button className="btn btn--secondary btn--sm" onClick={() => onDelete(template)}>Delete</button>
      </div>
    </div>
  );
}

export default function TemplatesTool() {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filterCategory, setFilterCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUseModal, setShowUseModal] = useState(null);
  const [usedContent, setUsedContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '', content: '', category: 'general', platforms: [],
    hashtags: '', description: '', is_shared: false,
  });

  useEffect(() => {
    loadTemplates();
    loadCategories();
  }, [filterCategory]);

  async function loadTemplates() {
    setLoading(true);
    try {
      const params = filterCategory ? { category: filterCategory } : {};
      const { data } = await templatesApi.list(params);
      setTemplates(data);
    } catch (err) {
      toast.error('Failed to load templates');
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    try {
      const { data } = await templatesApi.categories();
      setCategories(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const hashtags = createForm.hashtags.split(',').map(h => h.trim()).filter(Boolean);
      const { data } = await templatesApi.create({ ...createForm, hashtags });
      setTemplates(prev => [data, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', content: '', category: 'general', platforms: [], hashtags: '', description: '', is_shared: false });
      toast.success('Template created!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create template');
    } finally {
      setSaving(false);
    }
  }

  async function handleUseTemplate(template) {
    try {
      const { data } = await templatesApi.use(template.id, {});
      setUsedContent(data.content);
      setShowUseModal(template);
    } catch (err) {
      toast.error('Failed to use template');
    }
  }

  async function handleDelete(template) {
    if (!window.confirm(`Delete template "${template.name}"?`)) return;
    try {
      await templatesApi.delete(template.id);
      setTemplates(prev => prev.filter(t => t.id !== template.id));
      if (selectedTemplate?.id === template.id) setSelectedTemplate(null);
      toast.success('Template deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete template');
    }
  }

  function togglePlatform(platform) {
    setCreateForm(f => ({
      ...f,
      platforms: f.platforms.includes(platform)
        ? f.platforms.filter(p => p !== platform)
        : [...f.platforms, platform],
    }));
  }

  const PLATFORMS = ['twitter', 'facebook', 'instagram', 'linkedin', 'rednote', 'reddit'];

  return (
    <div className="templates-tool">
      <div className="templates-tool__header">
        <div>
          <h2>Content Templates Library</h2>
          <p className="subtitle">Save and reuse your best content structures</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>+ New Template</button>
      </div>

      {/* Category Filter */}
      <div className="category-filter">
        <button className={`filter-btn ${!filterCategory ? 'filter-btn--active' : ''}`} onClick={() => setFilterCategory('')}>
          All
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            className={`filter-btn ${filterCategory === cat ? 'filter-btn--active' : ''}`}
            onClick={() => setFilterCategory(cat)}
          >
            {CATEGORY_ICONS[cat] || '📄'} {cat.charAt(0).toUpperCase() + cat.slice(1).replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Stats Bar */}
      <div className="templates-stats">
        <div className="stat-item">
          <span className="stat-num">{templates.length}</span>
          <span className="stat-label">Templates</span>
        </div>
        <div className="stat-item">
          <span className="stat-num">{templates.filter(t => t.is_shared).length}</span>
          <span className="stat-label">Shared</span>
        </div>
        <div className="stat-item">
          <span className="stat-num">{templates.reduce((sum, t) => sum + (t.use_count || 0), 0)}</span>
          <span className="stat-label">Total Uses</span>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">Loading templates...</div>
      ) : templates.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>No templates yet</h3>
          <p>Create your first template to speed up content creation</p>
          <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>Create Template</button>
        </div>
      ) : (
        <div className="templates-grid">
          {templates.map(t => (
            <TemplateCard
              key={t.id}
              template={t}
              onSelect={setSelectedTemplate}
              onUse={handleUseTemplate}
              onDelete={handleDelete}
              isSelected={selectedTemplate?.id === t.id}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal modal--wide" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Create Template</h3>
              <button className="modal__close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate} style={{ padding: '20px 24px' }}>
              <div className="form-row">
                <div className="form-group" style={{ flex: 2 }}>
                  <label>Template Name *</label>
                  <input type="text" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g., Monday Motivation Post" required />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Category</label>
                  <select value={createForm.category} onChange={e => setCreateForm(f => ({ ...f, category: e.target.value }))}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Content *</label>
                <textarea value={createForm.content} onChange={e => setCreateForm(f => ({ ...f, content: e.target.value }))} placeholder="Template content. Use {variable} for placeholders" rows={6} required />
              </div>
              <div className="form-group">
                <label>Hashtags (comma-separated)</label>
                <input type="text" value={createForm.hashtags} onChange={e => setCreateForm(f => ({ ...f, hashtags: e.target.value }))} placeholder="marketing, tips, business" />
              </div>
              <div className="form-group">
                <label>Platforms</label>
                <div className="platform-checkboxes">
                  {PLATFORMS.map(p => (
                    <label key={p} className="platform-checkbox">
                      <input type="checkbox" checked={createForm.platforms.includes(p)} onChange={() => togglePlatform(p)} />
                      {p}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={createForm.is_shared} onChange={e => setCreateForm(f => ({ ...f, is_shared: e.target.checked }))} />
                  Share with team
                </label>
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Creating...' : 'Create Template'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Use Template Modal */}
      {showUseModal && (
        <div className="modal-overlay" onClick={() => setShowUseModal(null)}>
          <div className="modal modal--wide" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Using: {showUseModal.name}</h3>
              <button className="modal__close" onClick={() => setShowUseModal(null)}>✕</button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div className="form-group">
                <label>Generated Content (copy to use)</label>
                <textarea value={usedContent} onChange={e => setUsedContent(e.target.value)} rows={8} />
              </div>
              <div className="modal__footer">
                <button className="btn btn--secondary" onClick={() => setShowUseModal(null)}>Close</button>
                <button className="btn btn--primary" onClick={() => {
                  navigator.clipboard.writeText(usedContent);
                  toast.success('Content copied to clipboard!');
                }}>Copy Content</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
