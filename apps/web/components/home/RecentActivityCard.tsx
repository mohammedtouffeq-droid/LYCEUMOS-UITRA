'use client';

import React from 'react';
import type { HomeLearningEvent } from '../../lib/home/useHomeDashboard';

export interface RecentActivityCardProps {
  events: HomeLearningEvent[];
}

export function RecentActivityCard({ events }: RecentActivityCardProps) {
  const hasEvents = events && events.length > 0;

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Recent Learning Activity"
      role="region"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">AUDIT & RECENCY</span>
          <h3>Recent Learning Activity</h3>
        </div>
      </div>

      <div className="stack-list">
        {hasEvents ? (
          events.map((evt, idx) => {
            const dateStr = evt.created_at
              ? new Date(evt.created_at).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Recently';

            const eventLabel = (evt.event_type || 'activity').replace(/_/g, ' ');
            const topic = evt.topic || evt.entity_id || 'Academic Activity';

            return (
              <div
                className="event-row"
                key={evt.id || `${evt.event_type}-${idx}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="activity-badge">{eventLabel}</span>
                    <b style={{ fontSize: 13 }}>{topic}</b>
                  </div>
                  {evt.details && (
                    <small className="muted" style={{ display: 'block', marginTop: 2 }}>
                      {evt.details}
                    </small>
                  )}
                </div>
                <small className="muted" style={{ fontSize: 11 }}>
                  {dateStr}
                </small>
              </div>
            );
          })
        ) : (
          <div className="empty-inline">
            <span>Complete lessons or practice sessions to record learning activity.</span>
          </div>
        )}
      </div>
    </section>
  );
}
