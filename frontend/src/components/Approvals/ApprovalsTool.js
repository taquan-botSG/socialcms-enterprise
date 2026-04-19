import React, { useState, useEffect, useRef } from 'react';
import { approvalsApi } from '../../services/api';
import toast from 'react-hot-toast';
import './ApprovalsTool.css';

const STATUS_CONFIG = {
  draft: { label: 'Draft', color: '#6c757d', bg: 'rgba(108,117,125,0.1)', icon: '📝' },
  pending_review: { label: 'Pending Review', color: '#fd7e14', bg: 'rgba(253,126,20,0.1)', icon: '⏳' },
  approved: { label: 'Approved', color: '#20c997', bg: 'rgba(32,201,151,0.1)', icon: '✅' },
  rejected: { label: 'Rejected', color: '#dc3545', bg: 'rgba(220,53,69,0.1)', icon: '❌' },
  scheduled: { label: 'Scheduled', color: '#3b5bdb', bg: 'rgba(59,91,219,0.1)', icon: '📅' },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.draft;
  return (
    <span className="status-badge" style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

function ApprovalCard({ approval, onSelect, isSelected }) {
  return (
    <div className={`approval-card ${isSelected ? 'approval-card--selected' : ''}`} onClick={() => onSelect(approval)}>
      <div className="approval-card__top">
        <div className="approval-card__title">{approval.title}</div>
        <StatusBadge status={approval.status} />
      </div>
      <div className="approval-card__preview">{approval.content_preview?.substring(0, 100)}...</div>
      <div className="approval-card__meta">
        <span>By {approval.creator?.username}</span>
        {approval.assignee && <span>→ {approval.assignee.username}</span>}
        <span>{new Date(approval.created_at).toLocaleDateString()}</span>
      </div>
      {approval.platforms?.length > 0 && (
        <div className="approval-card__platforms">
          {approval.platforms.map(p => <span key={p} className="platform-tag">{p}</span>)}
        </div>
      )}
    </div>
  );
}

export default function ApprovalsTool() {
  const [approvals, setApprovals] = useState([]);
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState({ title: '', content_preview: '', platforms: [], assigned_to: '' });
  const commentRef = useRef();

  useEffect(() => { loadApprovals(); }, [filterStatus]);

  async function loadApprovals() {
    setLoading(true);
    try {
      const params = filterStatus ? { status: filterStatus } : {};
      const { data } = await approvalsApi.list(params);
      setApprovals(data);
    } catch (err) {
      toast.error('Failed to load approvals');
    } finally {
      setLoading(false);
    }
  }

  async function loadApprovalDetail(id) {
    try {
      const { data } = await approvalsApi.get(id);
      setSelectedApproval(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await approvalsApi.create({
        ...createForm,
        assigned_to: createForm.assigned_to ? parseInt(createForm.assigned_to) : null,
      });
      setApprovals(prev => [data, ...prev]);
      setSelectedApproval(data);
      setShowCreateModal(false);
      setCreateForm({ title: '', content_preview: '', platforms: [], assigned_to: '' });
      toast.success('Approval workflow created!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create approval');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(newStatus, extra = {}) {
    if (!selectedApproval) return;
    try {
      const { data } = await approvalsApi.update(selectedApproval.id, { status: newStatus, ...extra });
      setSelectedApproval(data);
      setApprovals(prev => prev.map(a => a.id === data.id ? data : a));
      toast.success(`Status updated to ${STATUS_CONFIG[newStatus]?.label}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim() || !selectedApproval) return;
    setSubmitting(true);
    try {
      await approvalsApi.addComment(selectedApproval.id, { content: commentText });
      await loadApprovalDetail(selectedApproval.id);
      setCommentText('');
      toast.success('Comment added');
    } catch (err) {
      toast.error('Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await approvalsApi.deleteComment(selectedApproval.id, commentId);
      await loadApprovalDetail(selectedApproval.id);
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  }

  const currentUserId = parseInt(localStorage.getItem('user_id') || '0');

  return (
    <div className="approvals-tool">
      <div className="approvals-tool__header">
        <div>
          <h2>Content Approval Workflows</h2>
          <p className="subtitle">Manage content review and approval processes</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>+ New Workflow</button>
      </div>

      {/* Status Filter */}
      <div className="status-filter">
        {['', ...Object.keys(STATUS_CONFIG)].map(s => (
          <button
            key={s}
            className={`filter-btn ${filterStatus === s ? 'filter-btn--active' : ''}`}
            onClick={() => setFilterStatus(s)}
          >
            {s ? `${STATUS_CONFIG[s].icon} ${STATUS_CONFIG[s].label}` : '📋 All'}
          </button>
        ))}
      </div>

      <div className="approvals-layout">
        {/* Approvals List */}
        <div className="approvals-list">
          {loading ? (
            <div className="loading-state">Loading...</div>
          ) : approvals.length === 0 ? (
            <div className="empty-state-small">No approvals found.<br />Create a workflow to get started.</div>
          ) : (
            approvals.map(a => (
              <ApprovalCard
                key={a.id}
                approval={a}
                onSelect={(ap) => { setSelectedApproval(ap); loadApprovalDetail(ap.id); }}
                isSelected={selectedApproval?.id === a.id}
              />
            ))
          )}
        </div>

        {/* Approval Detail */}
        {selectedApproval ? (
          <div className="approval-detail">
            <div className="approval-detail__header">
              <div className="approval-detail__title-row">
                <h3>{selectedApproval.title}</h3>
                <StatusBadge status={selectedApproval.status} />
              </div>
              {selectedApproval.assignee && (
                <div className="approval-detail__assignee">
                  Assigned to: <strong>{selectedApproval.assignee.username}</strong>
                </div>
              )}
            </div>

            {/* Content Preview */}
            <div className="content-preview-box">
              {selectedApproval.content_preview || 'No content preview'}
            </div>

            {/* Workflow Actions */}
            <div className="workflow-actions">
              <div className="workflow-actions__label">Change Status:</div>
              <div className="workflow-buttons">
                {selectedApproval.status === 'draft' && (
                  <button className="workflow-btn workflow-btn--review" onClick={() => handleStatusChange('pending_review')}>
                    ⏳ Submit for Review
                  </button>
                )}
                {selectedApproval.status === 'pending_review' && (
                  <>
                    <button className="workflow-btn workflow-btn--approve" onClick={() => handleStatusChange('approved')}>
                      ✅ Approve
                    </button>
                    <button className="workflow-btn workflow-btn--reject" onClick={() => setShowRejectModal(true)}>
                      ❌ Reject
                    </button>
                  </>
                )}
                {selectedApproval.status === 'approved' && (
                  <button className="workflow-btn workflow-btn--schedule" onClick={() => handleStatusChange('scheduled')}>
                    📅 Mark as Scheduled
                  </button>
                )}
                {(selectedApproval.status === 'rejected') && (
                  <button className="workflow-btn workflow-btn--review" onClick={() => handleStatusChange('draft')}>
                    📝 Back to Draft
                  </button>
                )}
              </div>
              {selectedApproval.rejection_reason && (
                <div className="rejection-reason">
                  ❌ Rejection reason: {selectedApproval.rejection_reason}
                </div>
              )}
            </div>

            {/* Comments Section */}
            <div className="comments-section">
              <div className="comments-section__header">
                💬 Comments ({selectedApproval.comments?.length || 0})
              </div>
              <div className="comments-list">
                {(selectedApproval.comments || []).map(comment => (
                  <div key={comment.id} className="comment">
                    <div className="comment__avatar">{comment.author?.username?.[0]?.toUpperCase()}</div>
                    <div className="comment__body">
                      <div className="comment__header">
                        <span className="comment__author">{comment.author?.username}</span>
                        <span className="comment__time">{new Date(comment.created_at).toLocaleString()}</span>
                        {comment.user_id === currentUserId && (
                          <button className="comment__delete" onClick={() => handleDeleteComment(comment.id)}>✕</button>
                        )}
                      </div>
                      <div className="comment__content">{comment.content}</div>
                      {comment.mentions?.length > 0 && (
                        <div className="comment__mentions">
                          Mentions: {comment.mentions.length} user(s)
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <form className="comment-form" onSubmit={handleAddComment}>
                <input
                  ref={commentRef}
                  type="text"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Add a comment... Use @username to mention"
                />
                <button type="submit" disabled={submitting || !commentText.trim()} className="btn btn--primary btn--sm">
                  Send
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="approval-detail-empty">
            <div className="empty-icon">📋</div>
            <h3>Select an approval workflow</h3>
            <p>Or create a new one to start managing content reviews</p>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal modal--wide" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>New Approval Workflow</h3>
              <button className="modal__close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div style={{ padding: '20px 24px' }}>
                <div className="form-group">
                  <label>Title *</label>
                  <input
                    type="text"
                    value={createForm.title}
                    onChange={e => setCreateForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="Content title for review"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Content Preview</label>
                  <textarea
                    value={createForm.content_preview}
                    onChange={e => setCreateForm(f => ({ ...f, content_preview: e.target.value }))}
                    placeholder="Content to review..."
                    rows={5}
                  />
                </div>
                <div className="form-group">
                  <label>Assign to (User ID)</label>
                  <input
                    type="number"
                    value={createForm.assigned_to}
                    onChange={e => setCreateForm(f => ({ ...f, assigned_to: e.target.value }))}
                    placeholder="Reviewer user ID"
                  />
                </div>
              </div>
              <div className="modal__footer" style={{ padding: '0 24px 20px' }}>
                <button type="button" className="btn btn--secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Workflow'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Reject Content</h3>
              <button className="modal__close" onClick={() => setShowRejectModal(false)}>✕</button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div className="form-group">
                <label>Reason for Rejection</label>
                <textarea
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Explain why the content was rejected..."
                  rows={4}
                />
              </div>
            </div>
            <div className="modal__footer" style={{ padding: '0 24px 20px' }}>
              <button type="button" className="btn btn--secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button
                type="button"
                className="btn btn--danger"
                onClick={() => {
                  handleStatusChange('rejected', { rejection_reason: rejectReason });
                  setShowRejectModal(false);
                  setRejectReason('');
                }}
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
