'use client';

import React, { useState } from 'react';
import type { HomeNotification } from '../../lib/home/useHomeDashboard';
import { useAnnounce } from '../../lib/accessibility/LiveRegion';

export interface NotificationsDrawerProps {
  notifications: HomeNotification[];
  onDismiss: (id: number) => Promise<boolean>;
}

export function NotificationsDrawer({ notifications, onDismiss }: NotificationsDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { announce } = useAnnounce();

  const unreadCount = notifications.filter((n) => !n.read_at).length;

  const handleDismiss = async (n: HomeNotification) => {
    const ok = await onDismiss(n.id);
    if (ok) {
      announce(`Notification dismissed: ${n.title}`, 'polite');
    }
  };

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="System Notifications and Alerts"
      role="region"
    >
      <div className="section-head" style={{ alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="eyebrow">UPDATES</span>
          <h3 style={{ margin: 0 }}>Notifications</h3>
          {unreadCount > 0 && (
            <span
              className="notification-badge"
              aria-label={`${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`}
            >
              {unreadCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="btn btn-ghost"
          style={{ padding: '6px 12px', fontSize: 12 }}
          aria-expanded={isOpen}
          aria-controls="home-notifications-list"
        >
          {isOpen ? 'Collapse ▲' : `View (${notifications.length}) ▼`}
        </button>
      </div>

      {isOpen && (
        <div
          id="home-notifications-list"
          className="stack-list"
          style={{ marginTop: 14 }}
          role="region"
          aria-label="Notification list"
        >
          {notifications.length > 0 ? (
            notifications.map((n) => {
              const isUnread = !n.read_at;
              return (
                <div
                  key={n.id}
                  className="event-row"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    background: isUnread ? 'rgba(157, 178, 255, 0.06)' : 'transparent',
                    borderLeft: isUnread ? '3px solid #819bff' : '3px solid transparent',
                    padding: '8px 12px',
                    borderRadius: '8px',
                  }}
                >
                  <div style={{ flex: 1, paddingRight: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {n.kind && (
                        <span
                          className="badge"
                          style={{
                            fontSize: 10,
                            padding: '2px 6px',
                            background:
                              n.kind === 'warning'
                                ? 'rgba(255, 170, 0, 0.15)'
                                : 'rgba(157, 178, 255, 0.15)',
                          }}
                        >
                          {n.kind}
                        </span>
                      )}
                      <b style={{ fontSize: 13 }}>{n.title}</b>
                    </div>
                    <small
                      className="muted"
                      style={{ display: 'block', marginTop: 3, lineHeight: 1.4 }}
                    >
                      {n.message}
                    </small>
                  </div>
                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => handleDismiss(n)}
                      className="btn btn-ghost"
                      style={{ padding: '4px 8px', fontSize: 11, whiteSpace: 'nowrap' }}
                      aria-label={`Mark read: ${n.title}`}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <div className="empty-inline">
              <span>No notifications right now.</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
