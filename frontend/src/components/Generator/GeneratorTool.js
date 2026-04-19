import React, { useState } from 'react';
import { generateApi, draftsApi } from '../../services/api';
import { PLATFORMS, getPlatform } from '../../utils/platforms';
import toast from 'react-hot-toast';
import './GeneratorTool.css';

const TONES = ['professional', 'casual', 'humorous', 'inspirational', 'educational', 'promotional'];
const LANGUAGES = ['English', 'Chinese', 'Thai', 'Japanese', 'Korean', 'Spanish', 'French'];

export default function GeneratorTool({ platform }) {
  const [topic, setTopic] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState([platform]);
  const [tone, setTone] = useState('professional');
  const [language, setLanguage] = useState('English');
  const [context, setContext] = useState('');
  const [includeHashtags, setIncludeHashtags] = useState(true);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({});
  const [activeResult, setActiveResult] = useState(null);
  const [savingDraft, setSavingDraft] = useState(false);

  const togglePlatform = (pid) => {
    setSelectedPlatforms((prev) =>
      prev.includes(pid) ? prev.filter((p) => p !== pid) : [...prev, pid]
    );
  };

  const generate = async () => {
    if (!topic.trim()) { toast.error('Please enter a topic'); return; }
    if (selectedPlatforms.length === 0) { toast.error('Select at least one platform'); return; }

    setLoading(true);
    setResults({});
    try {
      const { data } = await generateApi.content({
        topic,
        platforms: selectedPlatforms,
        tone,
        language,
        additional_context: context,
        include_hashtags: includeHashtags,
      });
      setResults(data.generated || {});
      setActiveResult(selectedPlatforms[0]);
      if (data.note) toast(data.note, { icon: 'ℹ️' });
      else toast.success('Content generated!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const saveToDrafts = async () => {
    if (!activeResult || !results[activeResult]) return;
    setSavingDraft(true);
    try {
      await draftsApi.create({
        platforms: selectedPlatforms,
        title: topic.slice(0, 100),
        content: results[activeResult],
        ai_generated: true,
        prompt_used: `Topic: ${topic} | Tone: ${tone} | Language: ${language}`,
      });
      toast.success('Saved to drafts!');
    } catch {
      toast.error('Failed to save draft');
    } finally {
      setSavingDraft(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => toast.success('Copied!'));
  };

  const platformInfo = getPlatform(platform);

  return (
    <div className="generator">
      <div className="generator__header">
        <h2 className="generator__title">✨ AI Content Generator</h2>
        <p className="generator__subtitle" style={{ color: platformInfo.color }}>
          Powered by Claude Sonnet
        </p>
      </div>

      <div className="generator__layout">
        {/* Left: Controls */}
        <div className="generator__controls">
          <div className="form-section">
            <label className="form-label">Topic / Prompt *</label>
            <textarea
              className="textarea"
              rows={3}
              placeholder="e.g. New product launch for eco-friendly water bottles..."
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <div className="form-section">
            <label className="form-label">Target Platforms</label>
            <div className="platform-picker">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  className={`platform-chip ${selectedPlatforms.includes(p.id) ? 'active' : ''}`}
                  style={selectedPlatforms.includes(p.id) ? {
                    backgroundColor: p.bgColor,
                    borderColor: p.color,
                    color: p.color,
                  } : {}}
                  onClick={() => togglePlatform(p.id)}
                >
                  {p.icon} {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <div className="form-section">
              <label className="form-label">Tone</label>
              <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
                {TONES.map((t) => (
                  <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-section">
              <label className="form-label">Language</label>
              <select className="select" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-section">
            <label className="form-label">Additional Context (optional)</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Brand guidelines, target audience, key messages..."
              value={context}
              onChange={(e) => setContext(e.target.value)}
            />
          </div>

          <div className="form-section">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={includeHashtags}
                onChange={(e) => setIncludeHashtags(e.target.checked)}
              />
              Include Hashtags
            </label>
          </div>

          <button className="btn btn--primary btn--lg" onClick={generate} disabled={loading}>
            {loading ? (
              <><span className="animate-spin">⟳</span> Generating...</>
            ) : (
              <><span>✨</span> Generate Content</>
            )}
          </button>
        </div>

        {/* Right: Results */}
        <div className="generator__results">
          {Object.keys(results).length === 0 ? (
            <div className="generator__empty">
              <div className="generator__empty-icon">✨</div>
              <p>Your generated content will appear here</p>
              <p className="generator__empty-hint">Fill in the form and click Generate</p>
            </div>
          ) : (
            <>
              <div className="results-tabs">
                {Object.keys(results).map((pid) => {
                  const info = getPlatform(pid);
                  return (
                    <button
                      key={pid}
                      className={`results-tab ${activeResult === pid ? 'active' : ''}`}
                      style={activeResult === pid ? { borderColor: info.color, color: info.color } : {}}
                      onClick={() => setActiveResult(pid)}
                    >
                      {info.icon} {info.name}
                    </button>
                  );
                })}
              </div>

              {activeResult && results[activeResult] && (
                <div className="result-content animate-fade-in" key={activeResult}>
                  <div className="result-content__header">
                    <span className="result-content__platform">
                      {getPlatform(activeResult)?.icon} {getPlatform(activeResult)?.name}
                    </span>
                    <span className="result-content__chars">
                      {results[activeResult].length} chars
                    </span>
                  </div>
                  <textarea
                    className="textarea result-textarea"
                    value={results[activeResult]}
                    onChange={(e) => setResults((r) => ({ ...r, [activeResult]: e.target.value }))}
                    rows={10}
                  />
                  <div className="result-content__actions">
                    <button
                      className="btn btn--outline"
                      onClick={() => copyToClipboard(results[activeResult])}
                    >
                      📋 Copy
                    </button>
                    <button
                      className="btn btn--primary"
                      onClick={saveToDrafts}
                      disabled={savingDraft}
                    >
                      {savingDraft ? '⟳ Saving...' : '💾 Save to Drafts'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
