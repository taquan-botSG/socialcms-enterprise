import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import './AdvancedSearchTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}`, 'Content-Type': 'application/json' });

export default function AdvancedSearchTool() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [savedSearches, setSavedSearches] = useState([]);
  const [filterOptions, setFilterOptions] = useState({});
  const [filters, setFilters] = useState({ platform: '', status: '', sort_by: 'relevance', type: 'all' });
  const [loading, setLoading] = useState(false);
  const [showSave, setShowSave] = useState(false);
  const [saveName, setSaveName] = useState('');
  const debounce = useRef(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/search/saved', { headers: h() }).then(r => r.json()),
      fetch('/api/search/filters', { headers: h() }).then(r => r.json()),
    ]).then(([s, f]) => { setSavedSearches(s); setFilterOptions(f); });
  }, []);

  useEffect(() => {
    if (query.length < 2) { setSuggestions([]); return; }
    clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      const r = await fetch(`/api/search/suggest?q=${encodeURIComponent(query)}`, { headers: h() });
      const d = await r.json();
      setSuggestions(d.suggestions || []);
    }, 300);
  }, [query]);

  const search = async () => {
    setLoading(true);
    const params = new URLSearchParams({ q: query, ...filters });
    const r = await fetch(`/api/search?${params}`, { headers: h() });
    const d = await r.json();
    setResults(d);
    setLoading(false);
    setSuggestions([]);
  };

  const saveSearch = async () => {
    if (!saveName) { toast.error('Name required'); return; }
    const r = await fetch('/api/search/saved', {
      method: 'POST', headers: h(),
      body: JSON.stringify({ name: saveName, query, filters, search_type: filters.type || 'all' })
    });
    if (r.ok) {
      const d = await r.json();
      setSavedSearches(s => [d, ...s]);
      toast.success('Search saved!');
      setShowSave(false);
      setSaveName('');
    }
  };

  const deleteSaved = async (id) => {
    await fetch(`/api/search/saved/${id}`, { method: 'DELETE', headers: h() });
    setSavedSearches(s => s.filter(x => x.id !== id));
    toast.success('Saved search removed');
  };

  const runSaved = (s) => {
    setQuery(s.query || '');
    setFilters({ ...filters, ...(s.filters || {}), type: s.search_type || 'all' });
    setTimeout(search, 100);
  };

  const TYPES = { post: '📝', draft: '✏️', template: '🗂️' };

  return (
    <div className="search-container">
      <div className="search-header"><h2>🔍 Advanced Search</h2><p>Full-text search with smart filters and saved searches</p></div>

      <div className="search-box-wrap">
        <div className="search-box">
          <span className="search-ico">🔍</span>
          <input
            className="search-input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && search()}
            placeholder="Search posts, drafts, templates..."
          />
          <button onClick={search} className="btn-search">Search</button>
        </div>
        {suggestions.length > 0 && (
          <div className="search-suggestions">
            {suggestions.map((s, i) => (
              <div key={i} className="suggestion-item" onClick={() => { setQuery(s.label); search(); }}>
                <span className="sug-type">{TYPES[s.type] || '🔍'}</span>
                <span>{s.label}</span>
                {s.platform && <span className="sug-plat">{s.platform}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="search-filters">
        <select value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
          <option value="all">All Types</option>
          <option value="posts">Posts</option>
          <option value="drafts">Drafts</option>
        </select>
        <select value={filters.platform} onChange={e => setFilters(f => ({ ...f, platform: e.target.value }))}>
          <option value="">All Platforms</option>
          {(filterOptions.platforms || []).map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All Statuses</option>
          {(filterOptions.statuses || []).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filters.sort_by} onChange={e => setFilters(f => ({ ...f, sort_by: e.target.value }))}>
          {(filterOptions.sort_options || ['relevance']).map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
        {results && <button className="btn-save-search" onClick={() => setShowSave(true)}>💾 Save Search</button>}
      </div>

      {(filterOptions.smart_filters || []).length > 0 && (
        <div className="smart-filters">
          <span className="smart-label">🤖 Smart Filters:</span>
          {(filterOptions.smart_filters || []).map(sf => (
            <button key={sf.id} className="smart-pill" title={sf.description}>{sf.label}</button>
          ))}
        </div>
      )}

      {showSave && (
        <div className="save-modal">
          <input value={saveName} onChange={e => setSaveName(e.target.value)} placeholder="Search name..." className="save-input" />
          <button onClick={saveSearch} className="btn-do-save">Save</button>
          <button onClick={() => setShowSave(false)} className="btn-cancel">Cancel</button>
        </div>
      )}

      {savedSearches.length > 0 && !results && (
        <div className="saved-list">
          <h3>📌 Saved Searches</h3>
          {savedSearches.map(s => (
            <div key={s.id} className="saved-item">
              <div className="saved-item-info">
                {s.pin_to_top && <span className="pin">📌</span>}
                <span className="saved-name">{s.name}</span>
                {s.query && <span className="saved-query">"{s.query}"</span>}
                {s.is_smart && <span className="smart-badge">🤖 Smart</span>}
              </div>
              <div>
                <button onClick={() => runSaved(s)} className="btn-run-saved">Run</button>
                <button onClick={() => deleteSaved(s.id)} className="btn-del-saved">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading && <div className="search-loading">🔍 Searching...</div>}

      {results && !loading && (
        <div className="search-results">
          <div className="results-summary">Found <strong>{results.total}</strong> results for "{results.query}"</div>

          {results.posts?.length > 0 && (
            <div className="result-section">
              <h3>📝 Posts ({results.posts.length})</h3>
              {results.posts.map(p => (
                <div key={p.id} className="result-card">
                  <div className="result-platform">{p.platform}</div>
                  <div className="result-content">{p.content}</div>
                  <div className="result-meta">{p.status} · {new Date(p.created_at).toLocaleDateString()}</div>
                </div>
              ))}
            </div>
          )}

          {results.drafts?.length > 0 && (
            <div className="result-section">
              <h3>✏️ Drafts ({results.drafts.length})</h3>
              {results.drafts.map(d => (
                <div key={d.id} className="result-card">
                  <div className="result-platform">{d.platform}</div>
                  <div className="result-content">{d.content}</div>
                  <div className="result-meta">Draft · {new Date(d.updated_at).toLocaleDateString()}</div>
                </div>
              ))}
            </div>
          )}

          {results.total === 0 && (
            <div className="no-results">No results found. Try different keywords or filters.</div>
          )}

          {results.suggestions && (
            <div className="search-related">
              <h4>Related searches:</h4>
              {results.suggestions.map((s, i) => <span key={i} className="related-pill">{s.label}</span>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
