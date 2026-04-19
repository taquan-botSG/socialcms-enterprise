import React from 'react';
import './NotificationsPanel.css';

const TYPE_ICONS = {
  approval_request: '📋',
  approval_approved: '✅',
  approval_rejected: '❌',
  mention: '💬',
  team_invite: '👥',
  post_published: '📤',
  post_failed: '⚠️',
  comment: '💬',
};

function NotificationItem({ notification, onMarkRead, onDelete }) {
  const icon = TYPE_ICONS[notification.type] || '🔔';

  return (
    <div
      className={`notif-item ${!notification.is_read ? 'notif-item--unread' : ''}`}
      onClick={() => !notification.is_read && onMarkRead([notification.id])}
    >
      <div className="notif-icon">{icon}</div>
      <div className="notif-body">
        <div className="notif-title">{notification.title}</div>
        {notification.message && <div className="notif-message">{notification.message}</div>}
        <div className="notif-time">{new Date(notification.created_at).toLocaleString()}</div>
      </div>
      <button
        className="notif-delete"
        onClick={(e) => { e.stopPropagation(); onDelete(notification.id); }}
      >
        ✕
      </button>
    </div>
  );
}

export default function NotificationsPanel({ notifications, unreadCount, onMarkAllRead, onMarkRead, onDelete, onClose }) {
  return (
    <div className="notifications-panel">
      <div className="notifications-panel__header">
        <span>Notifications {unreadCount > 0 && <span className="unread-badge">{unreadCount}</span>}</span>
        <div className="notifications-panel__actions">
          {unreadCount > 0 && (
            <button className="btn-text" onClick={onMarkAllRead}>Mark all read</button>
          )}
          <button className="btn-icon-close" onClick={onClose}>✕</button>
        </div>
      </div>

      <div className="notifications-list">
        {notifications.length === 0 ? (
          <div className="notifications-empty">
            <div className="notifications-empty__icon">🔔</div>
            <div>No notifications yet</div>
          </div>
        ) : (
          notifications.map(n => (
            <NotificationItem
              key={n.id}
              notification={n}
              onMarkRead={onMarkRead}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}
