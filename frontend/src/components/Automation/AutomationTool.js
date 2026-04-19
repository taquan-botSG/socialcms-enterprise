import React, { useState, useEffect } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../../services/api';
import toast from 'react-hot-toast';
import './Automation.css';

const RULE_TYPE_ICONS = {
  best_time: '⏰',
  auto_retry: '🔄',
  frequency_cap: '🚦',
  time_window: '🕐',
  day_filter: '📅',
  custom: '⚙️',
};

const RULE_TYPE_LABELS = {
  best_time: 'Best Time Posting',
  auto_retry: 'Auto-Retry on Failure',
  frequency_cap: 'Frequency Cap',
  time_window: 'Time Window',
  day_filter: 'Day Filter',
  custom: 'Custom Rule',
};

function RuleCard({ rule, onToggle, onDelete, onTrigger }) {
  return (
    <div className={`rule-card ${rule.is_active ? 'active' : 'inactive'}`}>
      <div className="rule-card-header">
        <span className="rule-icon">{RULE_TYPE_ICONS[rule.rule_type] || '⚙️'}</span>
        <div className="rule-info">
          <h4>{rule.name}</h4>
          <p>{rule.description}</p>
        </div>
        <div className="rule-actions">
          <label className="toggle-switch" title={rule.is_active ? 'Disable' : 'Enable'}>
            <input
              type="checkbox"
              checked={rule.is_active}
              onChange={() => onToggle(rule)}
            />
            <span className="toggle-slider" />
          </label>
        </div>
      </div>
      <div className="rule-card-footer">
        <div className="rule-meta">
          <span className="rule-type-badge">{RULE_TYPE_LABELS[rule.rule_type] || rule.rule_type}</span>
          {rule.platform && <span className="rule-platform-badge">{rule.platform}</span>}
          <span className="rule-triggers">
            {rule.trigger_count} trigger{rule.trigger_count !== 1 ? 's' : ''}
          </span>
          {rule.last_triggered && (
            <span className="rule-last-triggered">
              Last: {new Date(rule.last_triggered).toLocaleDateString()}
            </span>
          )}
        </div>
        <div className="rule-btn-group">
          <button className="btn btn-ghost btn-sm" onClick={() => onTrigger(rule)}>
            ▶ Test
          </button>
          <button className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(rule)}>
            🗑️ Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function NewRuleModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    rule_type: 'best_time',
    platform: '',
    is_active: true,
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <h3>➕ New Automation Rule</h3>
        <div className="form-grid">
          <div className="form-group">
            <label>Rule Name</label>
            <input
              className="form-input"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="E.g. Weekend Pause"
            />
          </div>
          <div className="form-group">
            <label>Rule Type</label>
            <select className="form-input" value={form.rule_type} onChange={e => setForm({ ...form, rule_type: e.target.value })}>
              {Object.entries(RULE_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="form-group span-2">
            <label>Description</label>
            <textarea
              className="form-input"
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              rows={2}
              placeholder="What does this rule do?"
            />
          </div>
          <div className="form-group">
            <label>Platform (optional)</label>
            <select className="form-input" value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
              <option value="">All platforms</option>
              {['twitter', 'facebook', 'instagram', 'linkedin', 'rednote'].map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => onSave(form)}
            disabled={!form.name}
          >
            Create Rule
          </button>
        </div>
      </div>
    </div>
  );
}

function EvaluatorPanel() {
  const [platform, setPlatform] = useState('twitter');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const evaluate = async () => {
    setLoading(true);
    try {
      const res = await apiPost('/api/automation/evaluate', { platform });
      setResult(res);
    } catch (e) {
      toast.error('Evaluation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="evaluator-panel">
      <h4>🔎 Post Compliance Check</h4>
      <p className="panel-hint">Check if your post passes all active automation rules before publishing.</p>
      <div className="evaluator-row">
        <select className="form-input sm" value={platform} onChange={e => setPlatform(e.target.value)}>
          {['twitter', 'facebook', 'instagram', 'linkedin', 'rednote'].map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <button className="btn btn-primary" onClick={evaluate} disabled={loading}>
          {loading ? '⏳ Checking...' : '▶ Run Check'}
        </button>
      </div>
      {result && (
        <div className={`eval-result ${result.all_passed ? 'passed' : 'failed'}`}>
          <div className="eval-result-header">
            <span>{result.all_passed ? '✅ All rules passed!' : '⚠️ Some rules failed'}</span>
            <span className="eval-rules-count">{result.rules_checked} rules checked</span>
          </div>
          <div className="eval-recommendation">{result.recommendation}</div>
          <div className="eval-rules">
            {(result.results || []).map((r, i) => (
              <div key={i} className={`eval-rule ${r.passed ? 'ok' : 'fail'}`}>
                {r.passed ? '✓' : '✗'} {r.rule_name}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AutomationTool() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [activeTab, setActiveTab] = useState('rules');

  const loadRules = async () => {
    setLoading(true);
    try {
      const data = await apiGet('/api/automation/rules');
      setRules(data.rules || []);
    } catch (e) {
      toast.error('Failed to load rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRules(); }, []);

  const handleToggle = async (rule) => {
    try {
      const updated = await apiPut(`/api/automation/rules/${rule.id}`, { is_active: !rule.is_active });
      setRules(prev => prev.map(r => r.id === rule.id ? updated.rule : r));
      toast.success(`Rule ${updated.rule.is_active ? 'enabled' : 'disabled'}`);
    } catch (e) {
      toast.error('Failed to update rule');
    }
  };

  const handleDelete = async (rule) => {
    if (!window.confirm(`Delete rule "${rule.name}"?`)) return;
    try {
      await apiDelete(`/api/automation/rules/${rule.id}`);
      setRules(prev => prev.filter(r => r.id !== rule.id));
      toast.success('Rule deleted');
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const handleTrigger = async (rule) => {
    try {
      const res = await apiPost(`/api/automation/rules/${rule.id}/trigger`, {});
      setRules(prev => prev.map(r => r.id === rule.id ? res.rule : r));
      toast.success(res.message);
    } catch (e) {
      toast.error('Failed to trigger rule');
    }
  };

  const handleCreate = async (form) => {
    try {
      const res = await apiPost('/api/automation/rules', form);
      setRules(prev => [...prev, res.rule]);
      setShowNewModal(false);
      toast.success('Rule created!');
    } catch (e) {
      toast.error('Failed to create rule');
    }
  };

  const activeRules = rules.filter(r => r.is_active);
  const inactiveRules = rules.filter(r => !r.is_active);

  return (
    <div className="automation-tool">
      <div className="tool-header">
        <h2>⚙️ Automation Rules</h2>
        <p className="tool-subtitle">Automate posting strategy — best time, retry, frequency control</p>
      </div>

      <div className="automation-stats">
        <div className="auto-stat">
          <span className="auto-stat-value">{rules.length}</span>
          <span className="auto-stat-label">Total Rules</span>
        </div>
        <div className="auto-stat active">
          <span className="auto-stat-value">{activeRules.length}</span>
          <span className="auto-stat-label">Active</span>
        </div>
        <div className="auto-stat">
          <span className="auto-stat-value">{rules.reduce((sum, r) => sum + r.trigger_count, 0)}</span>
          <span className="auto-stat-label">Total Triggers</span>
        </div>
        <button className="btn btn-primary ml-auto" onClick={() => setShowNewModal(true)}>
          ➕ New Rule
        </button>
      </div>

      <div className="analytics-tabs">
        <button className={`analytics-tab ${activeTab === 'rules' ? 'active' : ''}`} onClick={() => setActiveTab('rules')}>📋 Rules</button>
        <button className={`analytics-tab ${activeTab === 'evaluate' ? 'active' : ''}`} onClick={() => setActiveTab('evaluate')}>🔎 Post Checker</button>
      </div>

      {activeTab === 'rules' && (
        <div className="rules-list">
          {loading && <div className="loading-spinner">⏳ Loading rules...</div>}
          {!loading && rules.length === 0 && (
            <div className="empty-state">
              <p>No automation rules yet.</p>
              <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>Create First Rule</button>
            </div>
          )}
          {activeRules.length > 0 && (
            <div className="rules-section">
              <h4 className="rules-section-label">✅ Active ({activeRules.length})</h4>
              {activeRules.map(rule => (
                <RuleCard key={rule.id} rule={rule} onToggle={handleToggle} onDelete={handleDelete} onTrigger={handleTrigger} />
              ))}
            </div>
          )}
          {inactiveRules.length > 0 && (
            <div className="rules-section">
              <h4 className="rules-section-label">⏸️ Inactive ({inactiveRules.length})</h4>
              {inactiveRules.map(rule => (
                <RuleCard key={rule.id} rule={rule} onToggle={handleToggle} onDelete={handleDelete} onTrigger={handleTrigger} />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'evaluate' && <EvaluatorPanel />}

      {showNewModal && <NewRuleModal onClose={() => setShowNewModal(false)} onSave={handleCreate} />}
    </div>
  );
}
