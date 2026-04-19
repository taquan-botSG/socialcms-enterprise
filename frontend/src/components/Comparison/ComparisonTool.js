import React, { useState, useEffect } from 'react';
import { postsApi, comparisonApi } from '../../services/api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import toast from 'react-hot-toast';
import './ComparisonTool.css';

const PLATFORM_COLORS = {
  twitter: '#1da1f2', facebook: '#1877f2', instagram: '#e1306c',
  linkedin: '#0077b5', rednote: '#ff2442', reddit: '#ff4500',
};

export default function ComparisonTool({ platform }) {
  const [posts, setPosts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    loadPosts();
  }, [platform]);

  async function loadPosts() {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (platform) params.platform = platform;
      const { data } = await postsApi.list(params);
      setPosts(data.posts || data || []);
    } catch (err) {
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
    }
  }

  async function handleCompare() {
    if (selectedIds.length < 2) {
      toast.error('Select at least 2 posts to compare');
      return;
    }
    setComparing(true);
    try {
      const { data } = await comparisonApi.comparePosts(selectedIds);
      setComparison(data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to compare posts');
    } finally {
      setComparing(false);
    }
  }

  function toggleSelect(postId) {
    if (selectedIds.includes(postId)) {
      setSelectedIds(prev => prev.filter(id => id !== postId));
    } else if (selectedIds.length < 5) {
      setSelectedIds(prev => [...prev, postId]);
    } else {
      toast.error('Max 5 posts for comparison');
    }
  }

  const METRICS = ['likes', 'comments', 'shares', 'views', 'reach'];
  const COLORS = ['#3b5bdb', '#20c997', '#fd7e14', '#dc3545', '#7048e8'];

  const chartData = comparison ? METRICS.map(metric => {
    const row = { metric };
    comparison.posts.forEach((post, i) => {
      row[`Post ${i + 1}`] = post.metrics[metric] || 0;
    });
    return row;
  }) : [];

  const radarData = comparison ? METRICS.map(metric => {
    const row = { metric };
    comparison.posts.forEach((post, i) => {
      const maxVal = Math.max(...comparison.posts.map(p => p.metrics[metric] || 0));
      row[`Post ${i + 1}`] = maxVal > 0 ? Math.round((post.metrics[metric] || 0) / maxVal * 100) : 0;
    });
    return row;
  }) : [];

  return (
    <div className="comparison-tool">
      <div className="comparison-tool__header">
        <div>
          <h2>Content Performance Comparison</h2>
          <p className="subtitle">Compare posts side-by-side to identify what works best</p>
        </div>
      </div>

      <div className="comparison-layout">
        {/* Post Selection */}
        <div className="post-selector">
          <div className="post-selector__header">
            <span>Select Posts ({selectedIds.length}/5)</span>
            <button
              className="btn btn--primary btn--sm"
              onClick={handleCompare}
              disabled={selectedIds.length < 2 || comparing}
            >
              {comparing ? '⏳' : '📊'} Compare
            </button>
          </div>
          {loading ? (
            <div className="loading-state">Loading posts...</div>
          ) : posts.length === 0 ? (
            <div className="empty-state-small">No posts found.<br/>Publish some posts first.</div>
          ) : (
            <div className="posts-list">
              {posts.map(post => (
                <div
                  key={post.id}
                  className={`post-select-item ${selectedIds.includes(post.id) ? 'post-select-item--selected' : ''}`}
                  onClick={() => toggleSelect(post.id)}
                >
                  <div className="post-select-check">
                    {selectedIds.includes(post.id) ? (
                      <span className="check-active">✓</span>
                    ) : (
                      <span className="check-empty">○</span>
                    )}
                  </div>
                  <div className="post-select-info">
                    <div className="post-select-content">
                      {post.content?.substring(0, 80)}...
                    </div>
                    <div className="post-select-meta">
                      <span className="platform-dot" style={{ background: PLATFORM_COLORS[post.platform] }}>●</span>
                      <span>{post.platform}</span>
                      <span>{new Date(post.published_at || post.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comparison Results */}
        {comparison ? (
          <div className="comparison-results">
            {/* Post Cards */}
            <div className="compared-posts-grid">
              {comparison.posts.map((post, i) => (
                <div key={post.id} className="compared-post-card" style={{ borderTopColor: COLORS[i] }}>
                  <div className="compared-post-label" style={{ color: COLORS[i] }}>Post {i + 1}</div>
                  <div className="compared-post-platform">
                    <span className="platform-dot" style={{ background: PLATFORM_COLORS[post.platform] }}>●</span>
                    {post.platform}
                  </div>
                  <div className="compared-post-content">{post.content?.substring(0, 120)}...</div>
                  <div className="compared-post-metrics">
                    {METRICS.map(m => (
                      <div key={m} className="metric-item">
                        <span className="metric-label">{m}</span>
                        <span className="metric-value" style={{
                          color: comparison.winners[m]?.includes(post.id) ? '#20c997' : undefined
                        }}>
                          {post.metrics[m] || 0}
                          {comparison.winners[m]?.includes(post.id) && ' 🏆'}
                        </span>
                      </div>
                    ))}
                    <div className="metric-item">
                      <span className="metric-label">Eng. Rate</span>
                      <span className="metric-value">{post.engagement_rate}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bar Chart */}
            <div className="comparison-chart">
              <div className="chart-title">Metric Comparison</div>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData} barGap={4}>
                  <XAxis dataKey="metric" />
                  <YAxis />
                  <Tooltip />
                  {comparison.posts.map((_, i) => (
                    <Bar key={i} dataKey={`Post ${i + 1}`} fill={COLORS[i]} radius={[4, 4, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Radar Chart */}
            <div className="comparison-chart">
              <div className="chart-title">Performance Profile (Relative %)</div>
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="metric" />
                  {comparison.posts.map((_, i) => (
                    <Radar key={i} name={`Post ${i + 1}`} dataKey={`Post ${i + 1}`} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.1} />
                  ))}
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Winners Summary */}
            <div className="winners-summary">
              <div className="winners-title">🏆 Performance Winners</div>
              <div className="winners-grid">
                {Object.entries(comparison.winners).map(([metric, ids]) => (
                  <div key={metric} className="winner-item">
                    <span className="winner-metric">{metric}</span>
                    <span className="winner-post">Post {comparison.posts.findIndex(p => ids.includes(p.id)) + 1}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="comparison-empty">
            <div className="empty-icon">📊</div>
            <h3>Select posts to compare</h3>
            <p>Choose 2-5 posts from the list to see side-by-side performance analysis</p>
          </div>
        )}
      </div>
    </div>
  );
}
