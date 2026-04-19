import React, { useState, useEffect } from 'react';
import { teamsApi } from '../../services/api';
import toast from 'react-hot-toast';
import './TeamsTool.css';

const ROLES = ['admin', 'editor', 'viewer'];
const ROLE_ICONS = { admin: '👑', editor: '✏️', viewer: '👁️' };

function TeamCard({ team, onSelect, isSelected }) {
  return (
    <div className={`team-card ${isSelected ? 'team-card--selected' : ''}`} onClick={() => onSelect(team)}>
      <div className="team-card__avatar">{team.name[0]?.toUpperCase()}</div>
      <div className="team-card__info">
        <div className="team-card__name">{team.name}</div>
        <div className="team-card__meta">{team.member_count} member{team.member_count !== 1 ? 's' : ''}</div>
        {team.description && <div className="team-card__desc">{team.description}</div>}
      </div>
    </div>
  );
}

function MemberRow({ member, currentUserId, teamOwnerId, onUpdateRole, onRemove }) {
  const isOwner = member.user_id === teamOwnerId;
  return (
    <div className="member-row">
      <div className="member-row__avatar">{member.user?.username?.[0]?.toUpperCase() || '?'}</div>
      <div className="member-row__info">
        <div className="member-row__name">{member.user?.full_name || member.user?.username}</div>
        <div className="member-row__email">{member.user?.email}</div>
      </div>
      <div className="member-row__role">
        {isOwner ? (
          <span className="badge badge--admin">👑 Owner</span>
        ) : (
          <select
            value={member.role}
            onChange={(e) => onUpdateRole(member.id, e.target.value)}
            className="role-select"
            disabled={member.user_id === currentUserId}
          >
            {ROLES.map(r => <option key={r} value={r}>{ROLE_ICONS[r]} {r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
          </select>
        )}
      </div>
      {!isOwner && member.user_id !== currentUserId && (
        <button className="btn-icon btn-icon--danger" onClick={() => onRemove(member.id)} title="Remove member">✕</button>
      )}
    </div>
  );
}

export default function TeamsTool() {
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamDetail, setTeamDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '' });
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'viewer' });
  const [saving, setSaving] = useState(false);

  const currentUserId = parseInt(localStorage.getItem('user_id') || '0');

  useEffect(() => {
    loadTeams();
  }, []);

  useEffect(() => {
    if (selectedTeam) loadTeamDetail(selectedTeam.id);
  }, [selectedTeam]);

  async function loadTeams() {
    try {
      const { data } = await teamsApi.list();
      setTeams(data);
      if (data.length > 0 && !selectedTeam) setSelectedTeam(data[0]);
    } catch (err) {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  }

  async function loadTeamDetail(id) {
    try {
      const { data } = await teamsApi.get(id);
      setTeamDetail(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleCreateTeam(e) {
    e.preventDefault();
    if (!createForm.name.trim()) return;
    setSaving(true);
    try {
      const { data } = await teamsApi.create(createForm);
      setTeams(prev => [...prev, data]);
      setSelectedTeam(data);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '' });
      toast.success('Team created!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create team');
    } finally {
      setSaving(false);
    }
  }

  async function handleInviteMember(e) {
    e.preventDefault();
    if (!inviteForm.email.trim() || !selectedTeam) return;
    setSaving(true);
    try {
      await teamsApi.addMember(selectedTeam.id, inviteForm);
      await loadTeamDetail(selectedTeam.id);
      await loadTeams();
      setShowInviteModal(false);
      setInviteForm({ email: '', role: 'viewer' });
      toast.success('Member added!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add member');
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateRole(memberId, role) {
    try {
      await teamsApi.updateMember(selectedTeam.id, memberId, { role });
      await loadTeamDetail(selectedTeam.id);
      toast.success('Role updated');
    } catch (err) {
      toast.error('Failed to update role');
    }
  }

  async function handleRemoveMember(memberId) {
    if (!window.confirm('Remove this member?')) return;
    try {
      await teamsApi.removeMember(selectedTeam.id, memberId);
      await loadTeamDetail(selectedTeam.id);
      await loadTeams();
      toast.success('Member removed');
    } catch (err) {
      toast.error('Failed to remove member');
    }
  }

  async function handleDeleteTeam() {
    if (!selectedTeam || !window.confirm(`Delete team "${selectedTeam.name}"?`)) return;
    try {
      await teamsApi.delete(selectedTeam.id);
      const remaining = teams.filter(t => t.id !== selectedTeam.id);
      setTeams(remaining);
      setSelectedTeam(remaining[0] || null);
      setTeamDetail(null);
      toast.success('Team deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete team');
    }
  }

  if (loading) return <div className="loading-state">Loading teams...</div>;

  return (
    <div className="teams-tool">
      <div className="teams-tool__header">
        <div>
          <h2>Team Management</h2>
          <p className="subtitle">Manage your team members and permissions</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreateModal(true)}>
          + New Team
        </button>
      </div>

      <div className="teams-tool__layout">
        {/* Teams List */}
        <div className="teams-list">
          <div className="teams-list__header">Your Teams</div>
          {teams.length === 0 ? (
            <div className="empty-state-small">No teams yet.<br />Create your first team!</div>
          ) : (
            teams.map(team => (
              <TeamCard
                key={team.id}
                team={team}
                onSelect={setSelectedTeam}
                isSelected={selectedTeam?.id === team.id}
              />
            ))
          )}
        </div>

        {/* Team Detail */}
        {teamDetail ? (
          <div className="team-detail">
            <div className="team-detail__header">
              <div className="team-detail__title-row">
                <h3>{teamDetail.name}</h3>
                <div className="team-detail__actions">
                  <button className="btn btn--secondary" onClick={() => setShowInviteModal(true)}>
                    + Invite Member
                  </button>
                  {teamDetail.owner_id === currentUserId && (
                    <button className="btn btn--danger" onClick={handleDeleteTeam}>Delete</button>
                  )}
                </div>
              </div>
              {teamDetail.description && <p className="team-detail__desc">{teamDetail.description}</p>}
            </div>

            <div className="team-detail__roles-legend">
              <div className="role-info"><span>👑</span> Admin — Full control</div>
              <div className="role-info"><span>✏️</span> Editor — Create & edit content</div>
              <div className="role-info"><span>👁️</span> Viewer — Read-only access</div>
            </div>

            <div className="members-list">
              <div className="members-list__header">
                {teamDetail.members?.length || 0} Members
              </div>
              {(teamDetail.members || []).map(member => (
                <MemberRow
                  key={member.id}
                  member={member}
                  currentUserId={currentUserId}
                  teamOwnerId={teamDetail.owner_id}
                  onUpdateRole={handleUpdateRole}
                  onRemove={handleRemoveMember}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="team-detail-empty">
            <div className="empty-icon">👥</div>
            <h3>Select a team to view details</h3>
            <p>Or create a new team to get started</p>
          </div>
        )}
      </div>

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Create New Team</h3>
              <button className="modal__close" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateTeam}>
              <div className="form-group">
                <label>Team Name *</label>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Marketing Team"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={createForm.description}
                  onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Optional team description"
                  rows={3}
                />
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Invite Team Member</h3>
              <button className="modal__close" onClick={() => setShowInviteModal(false)}>✕</button>
            </div>
            <form onSubmit={handleInviteMember}>
              <div className="form-group">
                <label>Email or Username *</label>
                <input
                  type="text"
                  value={inviteForm.email}
                  onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="user@example.com or username"
                  required
                />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={inviteForm.role} onChange={e => setInviteForm(f => ({ ...f, role: e.target.value }))}>
                  {ROLES.map(r => <option key={r} value={r}>{ROLE_ICONS[r]} {r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
                </select>
              </div>
              <div className="modal__footer">
                <button type="button" className="btn btn--secondary" onClick={() => setShowInviteModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
