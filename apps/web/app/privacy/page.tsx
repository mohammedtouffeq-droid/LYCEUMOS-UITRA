import React from 'react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
  return (
    <div style={{ maxWidth: 780, margin: '24px auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--ly-color-text-muted)' }}>
          LYCEUM OS · PRIVACY &amp; STUDENT DATA SOVEREIGNTY POLICY
        </div>
        <h1 className="ly-serif" style={{ fontSize: 30, fontWeight: 500, margin: 0 }}>
          Privacy Policy
        </h1>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          Effective Date: December 2026 · Operated by Lyceum Learning OS (Liberty Educational Initiative).
        </p>

        <h3 style={{ margin: '10px 0 0', fontSize: 16 }}>1. Information We Collect</h3>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          When you sign in with Google OAuth (scopes: <code>openid</code>, <code>email</code>, <code>profile</code>) or 6-digit Email OTP, Lyceum OS stores only your email address, chosen display name, scholar username, academic syllabus preferences, and study progress (doubts solved, rank points, and study room participation). We never sell student data, serve behavioral advertising, or access private Google Drive/Gmail files.
        </p>

        <h3 style={{ margin: '10px 0 0', fontSize: 16 }}>2. Minor Safety &amp; Mutual-Follow Messaging Shield</h3>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          Direct Messages and 1:1 Audio/Video Calls are enforced at the database Row-Level Security (RLS) layer to require mutual follow consent (both scholars must follow each other). Under-18 Minor Protection is enabled by default for student accounts.
        </p>

        <h3 style={{ margin: '10px 0 0', fontSize: 16 }}>3. Educational Video Filtering (EduGuard)</h3>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          Embedded YouTube lectures use privacy-enhanced <code>youtube-nocookie.com</code> embeds restricted strictly to verified educational and syllabus-aligned academic content.
        </p>

        <h3 style={{ margin: '10px 0 0', fontSize: 16 }}>4. Data Deletion &amp; Contact</h3>
        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.65, color: 'var(--ly-color-text-secondary)' }}>
          You may export your complete learning portfolio as JSON or permanently delete your cloud Scholar account and active sessions at any time from your <Link href="/account">Account &amp; Privacy</Link> page, or contact support at <code>mohammedtouffeq@gmail.com</code>.
        </p>
      </section>
    </div>
  );
}
