'use client';

import React from 'react';
import Link from 'next/link';
import type { HomeStudyRoom } from '../../lib/home/useHomeDashboard';

export interface StudyRoomsPreviewProps {
  rooms: HomeStudyRoom[];
}

export function StudyRoomsPreview({ rooms }: StudyRoomsPreviewProps) {
  const hasRooms = rooms && rooms.length > 0;

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Peer Study Rooms"
      role="region"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">PEER COLLABORATION</span>
          <h3>Study Rooms</h3>
        </div>
        <Link href="/study-rooms" className="text-link" aria-label="View all study rooms">
          View all →
        </Link>
      </div>

      <div className="stack-list">
        {hasRooms ? (
          rooms.map((r) => (
            <Link
              className="event-row"
              href="/study-rooms"
              key={r.id}
              style={{ textDecoration: 'none', color: 'inherit' }}
              aria-label={`Study room: ${r.title}, topic: ${r.topic}, members: ${r.member_count}`}
            >
              <div>
                <b>{r.title}</b>
                <small>{r.topic}</small>
              </div>
              <span className="badge">
                {r.member_count} {r.member_count === 1 ? 'member' : 'members'}
              </span>
            </Link>
          ))
        ) : (
          <div className="empty-inline">
            <span>No rooms joined yet. </span>
            <Link href="/study-rooms" style={{ textDecoration: 'underline' }}>
              Find or create a study room
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
