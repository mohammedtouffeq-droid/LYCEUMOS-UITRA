import React from 'react';
import Link from 'next/link';

export default function TermsOfServicePage() {
  return (
    <div style={{ maxWidth: 780, margin: '24px auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          LYCEUM OS · ACADEMIC HONOR CODE &amp; TERMS OF USE
        </div>
        <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: 0 }}>
          Terms of Service
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          Lyceum OS is a 100% free global educational sanctuary for students, teachers, and study batches. By creating a Scholar profile, you agree to keep all Study Rooms, Global Doubt World posts, group chats, and calls respectful, academic, and safe for learners of all ages.
        </p>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          Spam, harassment, non-educational content uploads, or attempts to manipulate World Rank points may result in moderation mute or account removal. Review our <Link href="/privacy">Privacy Policy</Link> for full details on data ownership.
        </p>
      </section>
    </div>
  );
}
