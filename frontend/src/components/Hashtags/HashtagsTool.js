import React, { useState, useEffect } from 'react';
import { hashtagsApi } from '../../services/api';
import toast from 'react-hot-toast';
import './HashtagsTool.css';

const TREND_ICONS = { up: '📈', down: '📉', stable: '➡️' };
const PLATFORMS = ['twitter', 'instagram', 'linkedin', 'facebook', 'rednote'];

export default function HashtagsTool({ platform = 'twitter' }) {
  const [trending, setTrending] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [analysis, setAnalysis] = useState([]);
  const [selectedPlatform, setSelectedPlatform] = useState(platform);
  const [contentInput, setContentInput] = useState('');
  const [hashtagInput, setHashtagInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('trending');
  const [selectedTags, setSelectedTags] = useState([]);

  useEffect(() => {
    loadTrending();
  }, [selectedPlatform]);

  async function loadTrending() {
    setLoading(true);
    try {
      const { data } = await hashtagsApi.trending({ platform: selectedPlatform, limit: 10 });
      setTrending(data);
    } catch (err) {
      toast.error('Failed to load trending hashtags');
    } finally {
      setLoading(false);
    }
  }

  async function handleSuggest() {
    if (!contentInput.trim()) {
      toast.error('Enter some content first');
      return;
    }
    setLoading(true);
    try {
      const { data } = await hashtagsApi.suggest({ content: contentInput, platform: selectedPlatform, limit: 12 });
      setSuggestions(data.suggestions);
    } catch (err) {
      toast.error('Failed to get suggestions');
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze() {
    const tags = hashtagInput.split(',').map(h => h.trim().replace(/^#/, '')).filter(Boolean).map(h => `#${h}`);
    if (tags.length === 0) {
      toast.error('Enter hashtags to analyze');
      return;
    }
    setLoading(true);
    try {
      const { data } = await hashtagsApi.analyze({ hashtags: tags, platform: selectedPlatform });
      setAnalysis(data.analysis);
    } catch (err) {
      toast.error('Failed to analyze hashtags');
    } finally {
      setLoading(false);
    }
  }

  function toggleTagSelection(tag) {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  }

  function copySelectedTags() {
    if (selectedTags.length === 0) {
      toast.error('Select some hashtags first');
      return;
    }
    navigator.clipboard.writeText(selectedTags.join(' '));
    toast.success(`${selectedTags.length} hashtags copied!`);
  }

  const getRecommendationColor = (rec) => ({
    trending: '#3b5bdb',
    good: '#20c997',
    niche: '#fd7e14',
  }[rec] || '#6c757d');

  return (
    <div className="hashtags-tool">
      <div className="hashtags-tool__header">
        <div>
          <h2>Hashtag Suggestions & Trends</h2>
          <p className="subtitle">Discover trending hashtags and optimize your content reach</p>
        </div>
      </div>

      {/* Platform Selector */}
      <div className="platform-selector">
        {PLATFORMS.map(p => (
          <button
            key={p}
            className={`platform-btn-small ${selectedPlatform === p ? 'platform-btn-small--active' : ''}`}
            onClick={() => setSelectedPlatform(p)}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab ${activeTab === 'trending' ? 'tab--active' : ''}`} onClick={() => setActiveTab('trending')}>🔥 Trending</button>
        <button className={`tab ${activeTab === 'suggest' ? 'tab--active' : ''}`} onClick={() => setActiveTab('suggest')}>💡 Suggest</button>
        <button className={`tab ${activeTab === 'analyze' ? 'tab--active' : ''}`} onClick={() => setActiveTab('analyze')}>📊 Analyze</button>
      </div>

      {/* Selected Tags Bar */}
      {selectedTags.length > 0 && (
        <div className="selected-tags-bar">
          <div className="selected-tags-list">
            {selectedTags.map(t => (
              <span key={t} className="selected-tag" onClick={() => toggleTagSelection(t)}>
                {t} ✕
              </span>
            ))}
          </div>
          <button className="btn btn--primary btn--sm" onClick={copySelectedTags}>
            Copy {selectedTags.length} Tags
          </button>
          <button className="btn btn--secondary btn--sm" onClick={() => setSelectedTags([])}>Clear</button>
        </div>
      )}

      {activeTab === 'trending' && (
        <div className="trending-tab">
          <div className="trending-header">
            <span>Trending on {selectedPlatform}</span>
            <button className="btn btn--secondary btn--sm" onClick={loadTrending}>🔄 Refresh</button>
          </div>
          {loading ? (
            <div className="loading-state">Loading...</div>
          ) : (
            <div className="trending-list">
              {trending.map((item, i) => (
                <div
                  key={item.tag}
                  className={`trending-item ${selectedTags.includes(item.tag) ? 'trending-item--selected' : ''}`}
                  onClick={() => toggleTagSelection(item.tag)}
                >
                  <div className="trending-rank">#{i + 1}</div>
                  <div className="trending-tag-info">
                    <div className="trending-tag-name">{item.tag}</div>
                    <div className="trending-posts">{(item.posts / 1000).toFixed(0)}K posts</div>
                  </div>
                  <div className="trending-trend">{TREND_ICONS[item.trend]} {item.trend}</div>
                  {selectedTags.includes(item.tag) && <div className="trending-check">✓</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'suggest' && (
        <div className="suggest-tab">
          <div className="suggest-input-area">
            <div className="form-group">
              <label>Your Content</label>
              <textarea
                value={contentInput}
                onChange={e => setContentInput(e.target.value)}
                placeholder="Paste your post content here to get relevant hashtag suggestions..."
                rows={4}
              />
            </div>
            <button className="btn btn--primary" onClick={handleSuggest} disabled={loading}>
              {loading ? '⏳ Generating...' : '💡 Get Suggestions'}
            </button>
          </div>
          {suggestions.length > 0 && (
            <div className="suggestions-grid">
              {suggestions.map(tag => (
                <div
                  key={tag}
                  className={`suggestion-tag ${selectedTags.includes(tag) ? 'suggestion-tag--selected' : ''}`}
                  onClick={() => toggleTagSelection(tag)}
                >
                  {tag}
                  {selectedTags.includes(tag) && <span className="suggestion-check"> ✓</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'analyze' && (
        <div className="analyze-tab">
          <div className="analyze-input-area">
            <div className="form-group">
              <label>Hashtags to Analyze</label>
              <input
                type="text"
                value={hashtagInput}
                onChange={e => setHashtagInput(e.target.value)}
                placeholder="#marketing, #business, #startup"
              />
            </div>
            <button className="btn btn--primary" onClick={handleAnalyze} disabled={loading}>
              {loading ? '⏳ Analyzing...' : '📊 Analyze'}
            </button>
          </div>
          {analysis.length > 0 && (
            <div className="analysis-list">
              <div className="analysis-header">
                <span>Tag</span><span>Est. Reach</span><span>Competition</span><span>Recommendation</span>
              </div>
              {analysis.map(item => (
                <div key={item.tag} className="analysis-row">
                  <span className="analysis-tag">{item.tag}</span>
                  <span className="analysis-reach">{(item.estimated_reach / 1000).toFixed(0)}K</span>
                  <span className={`competition-badge competition--${item.competition}`}>{item.competition}</span>
                  <span className="recommendation-badge" style={{ color: getRecommendationColor(item.recommendation) }}>
                    {item.recommendation === 'trending' ? '🔥' : item.recommendation === 'good' ? '✅' : '🎯'} {item.recommendation}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
