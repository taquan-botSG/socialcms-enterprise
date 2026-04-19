import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { PLATFORMS } from '../../utils/platforms';
import NotificationsPanel from '../Notifications/NotificationsPanel';
import './TopNav.css';

export default function TopNav({ activePlatform, onPlatformChange, onMenuToggle, sidebarOpen }) {
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showPlatformDropdown, setShowPlatformDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const userMenuRef = useRef(null);
  const platformRef = useRef(null);
  const notifRef = useRef(null);

  const { notifications, unreadCount, markAllRead, markRead, deleteNotification } = useNotifications(user?.id);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (platformRef.current && !platformRef.current.contains(e.target)) {
        setShowPlatformDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('touchstart', handler);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('touchstart', handler);
    };
  }, []);

  const activePlatformInfo = PLATFORMS.find((p) => p.id === activePlatform);

  return (
    <nav className="topnav">
      {/* Hamburger — mobile only */}
      <button
        className="topnav__hamburger"
        onClick={onMenuToggle}
        aria-label="Toggle menu"
        aria-expanded={sidebarOpen}
      >
        <span className={`hamburger-icon ${sidebarOpen ? 'open' : ''}`}>
          <span /><span /><span />
        </span>
      </button>

      <div className="topnav__brand">
        <span className="topnav__logo">✦</span>
        <span className="topnav__title">SocialCMS</span>
      </div>

      {/* Desktop: horizontal platform tabs */}
      <div className="topnav__platforms topnav__platforms--desktop">
        {PLATFORMS.map((platform) => (
          <button
            key={platform.id}
            className={`platform-btn ${activePlatform === platform.id ? 'active' : ''}`}
            style={activePlatform === platform.id ? {
              backgroundColor: platform.bgColor,
              color: platform.color,
              borderColor: platform.color,
            } : {}}
            onClick={() => onPlatformChange(platform.id)}
            title={platform.name}
          >
            <span className="platform-btn__icon">{platform.icon}</span>
            <span className="platform-btn__name">{platform.name}</span>
          </button>
        ))}
      </div>

      {/* Mobile: platform dropdown */}
      <div className="topnav__platform-mobile" ref={platformRef}>
        <button
          className="platform-dropdown-btn"
          onClick={() => setShowPlatformDropdown((v) => !v)}
          style={activePlatformInfo ? {
            backgroundColor: activePlatformInfo.bgColor,
            color: activePlatformInfo.color,
            borderColor: activePlatformInfo.color,
          } : {}}
        >
          <span>{activePlatformInfo?.icon}</span>
          <span className="platform-dropdown-btn__name">{activePlatformInfo?.name}</span>
          <span className="platform-dropdown-btn__chevron">▾</span>
        </button>
        {showPlatformDropdown && (
          <div className="platform-dropdown-menu animate-fade-in">
            {PLATFORMS.map((platform) => (
              <button
                key={platform.id}
                className={`platform-dropdown-item ${activePlatform === platform.id ? 'active' : ''}`}
                style={activePlatform === platform.id ? {
                  backgroundColor: platform.bgColor,
                  color: platform.color,
                } : {}}
                onClick={() => {
                  onPlatformChange(platform.id);
                  setShowPlatformDropdown(false);
                }}
              >
                <span>{platform.icon}</span>
                <span>{platform.name}</span>
                {activePlatform === platform.id && <span className="platform-dropdown-check">✓</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="topnav__right">
        <div className="notif-wrapper" ref={notifRef}>
          <button
            className="topnav__btn topnav__btn--notif"
            title="Notifications"
            onClick={() => setShowNotifications(v => !v)}
          >
            🔔
            {unreadCount > 0 && (
              <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>
          {showNotifications && (
            <NotificationsPanel
              notifications={notifications}
              unreadCount={unreadCount}
              onMarkAllRead={markAllRead}
              onMarkRead={markRead}
              onDelete={deleteNotification}
              onClose={() => setShowNotifications(false)}
            />
          )}
        </div>
        <div className="user-menu-wrapper" ref={userMenuRef}>
          <button
            className="topnav__avatar"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <span className="avatar-circle">
              {user?.full_name?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || 'U'}
            </span>
            <span className="user-menu__name">{user?.full_name || user?.username}</span>
            <span className="user-menu__chevron">▾</span>
          </button>
          {showUserMenu && (
            <div className="user-dropdown animate-fade-in">
              <div className="user-dropdown__header">
                <div className="user-dropdown__email">{user?.email}</div>
              </div>
              <button className="user-dropdown__item" onClick={logout}>
                🚪 Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
