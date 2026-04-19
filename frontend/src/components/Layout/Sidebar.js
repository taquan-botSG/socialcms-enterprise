import React from 'react';
import './Sidebar.css';

const NAV_ITEMS = [
  { id: 'calendar', icon: '📅', label: 'Calendar' },
  { id: 'generate', icon: '✨', label: 'Generate' },
  { id: 'analytics', icon: '📊', label: 'Analytics' },
  { id: 'scheduler', icon: '⏰', label: 'Schedule' },
  { id: 'drafts', icon: '📝', label: 'Drafts' },
];

const COLLAB_ITEMS = [
  { id: 'teams', icon: '👥', label: 'Teams' },
  { id: 'approvals', icon: '📋', label: 'Approvals' },
];

const CONTENT_ITEMS = [
  { id: 'templates', icon: '🗂️', label: 'Templates' },
  { id: 'bulk-upload', icon: '📤', label: 'Bulk Upload' },
  { id: 'hashtags', icon: '#️⃣', label: 'Hashtags' },
];

const INSIGHTS_ITEMS = [
  { id: 'listeners', icon: '👂', label: 'Social Listen' },
  { id: 'comparison', icon: '⚖️', label: 'Compare' },
];

const ADVANCED_ITEMS = [
  { id: 'advanced-analytics', icon: '📈', label: 'Advanced Analytics' },
  { id: 'automation', icon: '⚙️', label: 'Automation' },
  { id: 'inbox', icon: '📥', label: 'Unified Inbox' },
  { id: 'reports', icon: '📋', label: 'Reports' },
  { id: 'competitors', icon: '🏆', label: 'Competitors' },
  { id: 'influencers', icon: '🌟', label: 'Influencers' },
  { id: 'ai-recs', icon: '🤖', label: 'AI Suggestions' },
];

const ENTERPRISE_ITEMS = [
  { id: 'white-label', icon: '🎨', label: 'White-Label' },
  { id: 'agency', icon: '🏢', label: 'Agency & Clients' },
  { id: 'permissions', icon: '🔐', label: 'Permissions' },
  { id: 'compliance', icon: '⚖️', label: 'Compliance' },
  { id: 'webhooks', icon: '🔗', label: 'Webhooks' },
  { id: 'security', icon: '🔒', label: 'Security' },
  { id: 'calendar-share', icon: '📅', label: 'Calendar Share' },
  { id: 'benchmarks', icon: '📊', label: 'Benchmarks' },
  { id: 'mobile-api', icon: '📱', label: 'Mobile API' },
  { id: 'advanced-search', icon: '🔍', label: 'Advanced Search' },
];

const ALL_ITEMS = [...NAV_ITEMS, ...COLLAB_ITEMS, ...CONTENT_ITEMS, ...INSIGHTS_ITEMS, ...ADVANCED_ITEMS, ...ENTERPRISE_ITEMS];
const MOBILE_ITEMS = NAV_ITEMS.slice(0, 5); // Keep 5 for mobile bottom tab

function NavSection({ label, items, activeTool, onToolChange }) {
  return (
    <>
      <div className="sidebar__section-label">{label}</div>
      {items.map((item) => (
        <button
          key={item.id}
          className={`sidebar__item ${activeTool === item.id ? 'active' : ''}`}
          onClick={() => onToolChange(item.id)}
        >
          <span className="sidebar__item-icon">{item.icon}</span>
          <span className="sidebar__item-label">{item.label}</span>
          {activeTool === item.id && <span className="sidebar__item-indicator" />}
        </button>
      ))}
    </>
  );
}

export default function Sidebar({ activeTool, onToolChange, open }) {
  return (
    <>
      {/* Desktop / Drawer sidebar */}
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <nav className="sidebar__nav">
          <NavSection label="Tools" items={NAV_ITEMS} activeTool={activeTool} onToolChange={onToolChange} />
          <NavSection label="Collaboration" items={COLLAB_ITEMS} activeTool={activeTool} onToolChange={onToolChange} />
          <NavSection label="Content" items={CONTENT_ITEMS} activeTool={activeTool} onToolChange={onToolChange} />
          <NavSection label="Insights" items={INSIGHTS_ITEMS} activeTool={activeTool} onToolChange={onToolChange} />
          <NavSection label="Advanced" items={ADVANCED_ITEMS} activeTool={activeTool} onToolChange={onToolChange} />
          <NavSection label="Enterprise" items={ENTERPRISE_ITEMS} activeTool={activeTool} onToolChange={onToolChange} />
        </nav>

        <div className="sidebar__footer">
          <div className="sidebar__version">SocialCMS v4.0 Enterprise</div>
        </div>
      </aside>

      {/* Mobile bottom tab bar — show all sections scrollable */}
      <nav className="bottom-nav" aria-label="Main navigation">
        {ALL_ITEMS.slice(0, 5).map((item) => (
          <button
            key={item.id}
            className={`bottom-nav__item ${activeTool === item.id ? 'active' : ''}`}
            onClick={() => onToolChange(item.id)}
          >
            <span className="bottom-nav__icon">{item.icon}</span>
            <span className="bottom-nav__label">{item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
