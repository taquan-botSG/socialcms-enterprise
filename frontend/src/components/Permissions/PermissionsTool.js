import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import './PermissionsTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

export default function PermissionsTool() {
  const [roles, setRoles] = useState([]);
  const [definitions, setDefinitions] = useState({ categories: {}, all: [] });
  const [templates, setTemplates] = useState({});
  const [selected, setSelected] = useState(null);
  const [view, setView] = useState('roles'); // roles | new-role | edit-role
  const [form, setForm] = useState({ name: '', description: '', color: '#3b5bdb', template: '' });
  const [editPerms, setEditPerms] = useState({});

  useEffect(() => {
    Promise.all([
      fetch('/api/permissions/roles', { headers: h() }).then(r => r.json()),
      fetch('/api/permissions/definitions', { headers: h() }).then(r => r.json()),
      fetch('/api/permissions/roles/templates', { headers: h() }).then(r => r.json()),
    ]).then(([r, d, t]) => { setRoles(r); setDefinitions(d); setTemplates(t); });
  }, []);

  const createRole = async () => {
    const body = { ...form, permissions: editPerms };
    if (form.template) { body.permissions = templates[form.template]?.permissions || {}; }
    const r = await fetch('/api/permissions/roles', { method: 'POST', headers: h(), body: JSON.stringify(body) });
    if (r.ok) {
      toast.success('Role created!');
      const updated = await fetch('/api/permissions/roles', { headers: h() }).then(r => r.json());
      setRoles(updated); setView('roles'); setForm({ name: '', description: '', color: '#3b5bdb', template: '' });
    } else toast.error('Failed to create role');
  };

  const deleteRole = async (id) => {
    await fetch(`/api/permissions/roles/${id}`, { method: 'DELETE', headers: h() });
    setRoles(roles.filter(r => r.id !== id));
    toast.success('Role deleted');
  };

  const editRole = (role) => {
    setSelected(role);
    setEditPerms(role.permissions || {});
    setView('edit-role');
  };

  const saveEditRole = async () => {
    const r = await fetch(`/api/permissions/roles/${selected.id}`, {
      method: 'PUT', headers: h(), body: JSON.stringify({ permissions: editPerms })
    });
    if (r.ok) { toast.success('Role updated!'); setView('roles'); const updated = await fetch('/api/permissions/roles', { headers: h() }).then(r => r.json()); setRoles(updated); }
    else toast.error('Update failed');
  };

  const togglePerm = (perm) => setEditPerms(p => ({ ...p, [perm]: !p[perm] }));
  const setAllInCategory = (cat, val) => {
    const perms = definitions.categories[cat] || [];
    setEditPerms(p => { const n = { ...p }; perms.forEach(perm => n[perm] = val); return n; });
  };

  const permCountForRole = (role) => Object.values(role.permissions || {}).filter(Boolean).length;

  return (
    <div className="perms-container">
      <div className="perms-header">
        <div>
          <h2>🔐 Permission Matrix</h2>
          <p>72 granular permissions across 12 categories — manage roles and access control</p>
        </div>
        {view !== 'roles' && <button onClick={() => setView('roles')} className="btn-back">← Back</button>}
      </div>

      {view === 'roles' && (
        <div>
          <div className="perms-summary">
            <div className="perm-stat"><div className="perm-stat-val">{roles.length}</div><div>Custom Roles</div></div>
            <div className="perm-stat"><div className="perm-stat-val">{definitions.all?.length || 0}</div><div>Permissions</div></div>
            <div className="perm-stat"><div className="perm-stat-val">{Object.keys(definitions.categories || {}).length}</div><div>Categories</div></div>
          </div>

          <div className="perms-section">
            <div className="perms-section-header">
              <h3>Custom Roles</h3>
              <button onClick={() => { setView('new-role'); setEditPerms({}); }} className="btn-primary">+ Create Role</button>
            </div>
            {roles.length === 0 ? <p className="perms-empty">No custom roles. Create one to get started.</p> : (
              <div className="roles-grid">
                {roles.map(role => (
                  <div key={role.id} className="role-card" style={{ borderLeft: `4px solid ${role.color}` }}>
                    <div className="role-header">
                      <div className="role-badge" style={{ backgroundColor: role.color + '20', color: role.color }}>{role.name}</div>
                      {role.is_system && <span className="system-badge">SYSTEM</span>}
                    </div>
                    <p>{role.description || 'No description'}</p>
                    <div className="role-perm-count">{permCountForRole(role)} / {definitions.all?.length || 0} permissions</div>
                    <div className="role-actions">
                      <button onClick={() => editRole(role)} disabled={role.is_system} className="btn-edit">Edit</button>
                      <button onClick={() => deleteRole(role.id)} disabled={role.is_system} className="btn-del">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {view === 'new-role' && (
        <div className="role-form">
          <h3>Create New Role</h3>
          <div className="form-field">
            <label>Role Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Content Manager" />
          </div>
          <div className="form-field">
            <label>Description</label>
            <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What can this role do?" />
          </div>
          <div className="form-row">
            <div className="form-field">
              <label>Color</label>
              <input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} />
            </div>
            <div className="form-field">
              <label>Start from Template</label>
              <select value={form.template} onChange={e => { const t = e.target.value; setForm(f => ({ ...f, template: t })); if (t) setEditPerms(templates[t]?.permissions || {}); }}>
                <option value="">Custom (blank)</option>
                {Object.keys(templates).map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="perm-editor">
            <h4>Permissions ({Object.values(editPerms).filter(Boolean).length} selected)</h4>
            {Object.entries(definitions.categories || {}).map(([cat, perms]) => (
              <div key={cat} className="perm-category">
                <div className="perm-cat-header">
                  <span className="perm-cat-name">{cat.replace(/_/g, ' ').toUpperCase()}</span>
                  <div>
                    <button className="btn-all" onClick={() => setAllInCategory(cat, true)}>All</button>
                    <button className="btn-none" onClick={() => setAllInCategory(cat, false)}>None</button>
                  </div>
                </div>
                <div className="perm-list">
                  {perms.map(perm => (
                    <label key={perm} className="perm-item">
                      <input type="checkbox" checked={!!editPerms[perm]} onChange={() => togglePerm(perm)} />
                      <span>{perm.split('.').slice(1).join('.')}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button onClick={createRole} className="btn-primary">Create Role</button>
        </div>
      )}

      {view === 'edit-role' && selected && (
        <div className="role-form">
          <h3>Edit Role: {selected.name}</h3>
          <div className="perm-editor">
            <h4>Permissions ({Object.values(editPerms).filter(Boolean).length} selected)</h4>
            {Object.entries(definitions.categories || {}).map(([cat, perms]) => (
              <div key={cat} className="perm-category">
                <div className="perm-cat-header">
                  <span className="perm-cat-name">{cat.replace(/_/g, ' ').toUpperCase()}</span>
                  <div>
                    <button className="btn-all" onClick={() => setAllInCategory(cat, true)}>All</button>
                    <button className="btn-none" onClick={() => setAllInCategory(cat, false)}>None</button>
                  </div>
                </div>
                <div className="perm-list">
                  {perms.map(perm => (
                    <label key={perm} className="perm-item">
                      <input type="checkbox" checked={!!editPerms[perm]} onChange={() => togglePerm(perm)} />
                      <span>{perm.split('.').slice(1).join('.')}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button onClick={saveEditRole} className="btn-primary">Save Changes</button>
        </div>
      )}
    </div>
  );
}
