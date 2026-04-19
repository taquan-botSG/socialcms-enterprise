import React, { useState, useEffect, useCallback } from 'react';
import { draftsApi } from '../../services/api';
import { getPlatform } from '../../utils/platforms';
import toast from 'react-hot-toast';
import './DraftsTool.css';

export default function DraftsTool({ platform }) {
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingDraft, setEditingDraft] = useState(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', platforms: [platform], hashtags: [] });
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await draftsApi.list({ per_page: 50 });
      setDrafts(data.drafts || []);
    } catch {
      toast.error('Failed to load drafts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingDraft) {
        await draftsApi.update(editingDraft.id, form);
        toast.success('Draft updated!');
      } else {
        await draftsApi.create(form);
        toast.success('Draft saved!');
      }
      setEditingDraft(null);
      setShowNewForm(false);
      setForm({ title: '', content: '', platforms: [platform], hashtags: [] });
      load();
    } catch {
      toast.error('Failed to save draft');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (draft) => {
    setForm({
      title: draft.title || '',
      content: draft.content || '',
      platforms: draft.platforms || [platform],
      hashtags: draft.hashtags || [],
    });
    setEditingDraft(draft);
    setShowNewForm(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this draft?')) return;
    try {
      await draftsApi.delete(id);
      toast.success('Draft deleted');
      load();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const cancelEdit = () => {
    setEditingDraft(null);
    setShowNewForm(false);
    setForm({ title: '', content: '', platforms: [platform], hashtags: [] });
  };

  const isEditing = editingDraft || showNewForm;

  return (
    <div className="drafts">
      <div className="drafts__header">
        <h2 className="drafts__title">📝 Drafts</h2>
        {!isEditing && (
          <button className="btn btn--primary" onClick={() => setShowNewForm(true)}>
            + New Draft
          </button>
        )}
      </div>

      {/* Edit / New Form */}
      {isEditing && (
        <div className="draft-editor animate-fade-in">
          <div className="draft-editor__header">
            <h3>{editingDraft ? 'Edit Draft' : 'New Draft'}</h3>
            {editingDraft?.ai_generated && (
              <span className="ai-badge">✨ AI Generated</span>
            )}
          </div>
          <form onSubmit={handleSave}>
            <div className="form-group">
              <label>Title</label>
              <input
                type="text"
                placeholder="Draft title..."
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label>Content *</label>
              <textarea
                className="textarea large-textarea"
                rows={8}
                placeholder="Write your post content..."
                value={form.content}
                onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                required
              />
              <span className="char-count">{form.content.length} characters</span>
            </div>
            <div className="draft-editor__actions">
              <button type="button" className="btn btn--outline" onClick={cancelEdit}>Cancel</button>
              <button type="submit" className="btn btn--primary" disabled={submitting}>
                {submitting ? '⟳ Saving...' : '💾 Save Draft'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Drafts Grid */}
      {loading ? (
        <div className="drafts-loading"><div className="spinner" /> Loading drafts...</div>
      ) : drafts.length === 0 && !isEditing ? (
        <div className="drafts-empty">
          <div className="drafts-empty__icon">📝</div>
          <p>No drafts yet</p>
          <p className="drafts-empty__hint">Save ideas for later or use the AI Generator</p>
          <button className="btn btn--primary" onClick={() => setShowNewForm(true)}>
            Create your first draft
          </button>
        </div>
      ) : (
        <div className="drafts-grid">
          {drafts.map((draft) => (
            <div
              className={`draft-card ${editingDraft?.id === draft.id ? 'editing' : ''}`}
              key={draft.id}
            >
              <div className="draft-card__header">
                <div className="draft-card__platforms">
                  {(draft.platforms || []).slice(0, 3).map((pid) => {
                    const p = getPlatform(pid);
                    return (
                      <span key={pid} className="platform-dot"
                        style={{ backgroundColor: p.color }} title={p.name} />
                    );
                  })}
                </div>
                <div className="draft-card__badges">
                  {draft.ai_generated && <span className="ai-badge-sm">✨ AI</span>}
                </div>
              </div>

              {draft.title && (
                <h4 className="draft-card__title">{draft.title}</h4>
              )}

              <p className="draft-card__preview">
                {draft.content?.slice(0, 150)}{draft.content?.length > 150 ? '...' : ''}
              </p>

              {draft.hashtags?.length > 0 && (
                <div className="draft-card__hashtags">
                  {draft.hashtags.slice(0, 4).map((h, i) => (
                    <span key={i} className="draft-hashtag">{h}</span>
                  ))}
                </div>
              )}

              <div className="draft-card__footer">
                <span className="draft-card__date">
                  {new Date(draft.updated_at).toLocaleDateString()}
                </span>
                <div className="draft-card__actions">
                  <button className="btn-icon" onClick={() => handleEdit(draft)} title="Edit">✏️</button>
                  <button className="btn-icon danger" onClick={() => handleDelete(draft.id)} title="Delete">🗑️</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
