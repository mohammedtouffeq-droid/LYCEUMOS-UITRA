'use client';

import React from 'react';
import Link from 'next/link';
import type { HomeExam } from '../../lib/home/useHomeDashboard';

export interface UpcomingAssessmentsCardProps {
  exams: HomeExam[];
}

export function UpcomingAssessmentsCard({ exams }: UpcomingAssessmentsCardProps) {
  const hasExams = exams && exams.length > 0;

  return (
    <section
      className="dashboard-card card home-section-landmark"
      aria-label="Upcoming Academic Assessments"
      role="region"
    >
      <div className="section-head">
        <div>
          <span className="eyebrow">CHALLENGE & SPRINT</span>
          <h3>Upcoming Assessments</h3>
        </div>
        <Link href="/exam-sprint" className="text-link" aria-label="Open exam sprints">
          Sprints →
        </Link>
      </div>

      <div className="stack-list">
        {hasExams ? (
          exams.map((e) => (
            <Link
              href="/exam-sprint"
              className="event-row"
              key={e.id}
              style={{ textDecoration: 'none', color: 'inherit' }}
              aria-label={`Exam: ${e.title}, duration ${e.duration_minutes} minutes`}
            >
              <div>
                <b>{e.title}</b>
                <small>{e.duration_minutes} min</small>
              </div>
              <span className="badge">Exam</span>
            </Link>
          ))
        ) : (
          <div className="empty-inline">
            <span>No formal exams scheduled. Practice and review anytime.</span>
          </div>
        )}
      </div>
    </section>
  );
}
