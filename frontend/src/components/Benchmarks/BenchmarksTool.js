import React, { useState, useEffect } from 'react';
import './BenchmarksTool.css';

const h = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
const METRIC_LABELS = { engagement_rate: 'Engagement Rate (%)', posting_frequency_per_week: 'Posts/Week', follower_growth_rate: 'Follower Growth (%/mo)' };

export default function BenchmarksTool() {
  const [benchmarks, setBenchmarks] = useState(null);
  const [scorecard, setScorecard] = useState(null);
  const [industry, setIndustry] = useState('technology');
  const [platform, setPlatform] = useState('twitter');
  const [industries, setIndustries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/benchmarks/industries', { headers: h() }).then(r => r.json()).then(d => setIndustries(d.industries || []));
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/benchmarks?industry=${industry}&platform=${platform}`, { headers: h() }).then(r => r.json()),
      fetch(`/api/benchmarks/scorecard?industry=${industry}`, { headers: h() }).then(r => r.json()),
    ]).then(([b, s]) => { setBenchmarks(b); setScorecard(s); setLoading(false); });
  }, [industry, platform]);

  const pct = (val, top10) => Math.min(100, Math.round((val / top10) * 100));

  const GRADE_COLORS = { A: '#2f9e44', B: '#37b24d', C: '#f59f00', D: '#fa5252' };
  const TREND_ICONS = { up: '📈', down: '📉', stable: '➡️' };

  return (
    <div className="bm-container">
      <div className="bm-header">
        <div><h2>📊 Performance Benchmarks</h2><p>Compare your performance against industry standards</p></div>
      </div>

      <div className="bm-controls">
        <div className="form-field">
          <label>Industry</label>
          <select value={industry} onChange={e => setIndustry(e.target.value)}>
            {industries.map(i => <option key={i} value={i}>{i.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label>Platform</label>
          <select value={platform} onChange={e => setPlatform(e.target.value)}>
            {['twitter', 'instagram', 'facebook', 'linkedin', 'tiktok'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
          </select>
        </div>
      </div>

      {loading ? <div className="bm-loading">Loading benchmarks...</div> : (
        <div>
          {scorecard && (
            <div className="bm-scorecard">
              <div className="bm-score-circle" style={{ borderColor: GRADE_COLORS[scorecard.grade] || '#3b5bdb' }}>
                <div className="bm-score-val" style={{ color: GRADE_COLORS[scorecard.grade] }}>{scorecard.overall_score}</div>
                <div className="bm-score-grade" style={{ color: GRADE_COLORS[scorecard.grade] }}>{scorecard.grade}</div>
              </div>
              <div className="bm-scorecard-details">
                <h3>Overall Performance Score</h3>
                <div className="bm-categories">
                  {Object.entries(scorecard.categories || {}).map(([cat, score]) => (
                    <div key={cat} className="bm-cat">
                      <div className="bm-cat-label">{cat.replace(/_/g, ' ')}</div>
                      <div className="bm-cat-bar-wrap">
                        <div className="bm-cat-bar" style={{ width: `${score}%`, backgroundColor: score >= 80 ? '#2f9e44' : score >= 60 ? '#f59f00' : '#fa5252' }} />
                      </div>
                      <span className="bm-cat-score">{score}</span>
                    </div>
                  ))}
                </div>
                <div className="bm-recs">
                  {(scorecard.recommendations || []).map((r, i) => <div key={i} className="bm-rec">💡 {r}</div>)}
                </div>
              </div>
            </div>
          )}

          {benchmarks?.benchmarks?.map(bm => (
            <div key={bm.metric_name} className="bm-metric-card">
              <div className="bm-metric-header">
                <h4>{METRIC_LABELS[bm.metric_name] || bm.metric_name}</h4>
                <div className="bm-trend">{TREND_ICONS[bm.trend]} {bm.trend}</div>
              </div>
              <div className="bm-bars">
                {[
                  ['Your Performance', bm.user_value, '#3b5bdb', bm.industry_top10],
                  ['Industry Avg', bm.industry_avg, '#868e96', bm.industry_top10],
                  ['Top 25%', bm.industry_top25, '#37b24d', bm.industry_top10],
                  ['Top 10%', bm.industry_top10, '#f59f00', bm.industry_top10],
                ].map(([label, val, color, max]) => (
                  <div key={label} className="bm-bar-row">
                    <div className="bm-bar-label">{label}</div>
                    <div className="bm-bar-track">
                      <div className="bm-bar-fill" style={{ width: `${pct(val, max)}%`, backgroundColor: color }} />
                    </div>
                    <div className="bm-bar-val">{typeof val === 'number' ? val.toFixed(1) : val}</div>
                  </div>
                ))}
              </div>
              <div className="bm-percentile">
                You're in the <strong>{bm.percentile}th percentile</strong> for this metric in {bm.industry}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
