'use client';

import {useState, useEffect} from 'react';
import {PageHeader, ContentContainer} from '../../lib/shell';
import {
  SettingsProvider,
  useSettings,
  SettingsLayout,
  SettingsNavigation,
  SettingsSection,
  SettingsGroup,
  SettingsRow,
  SettingsToggle,
  SettingsSelect,
  SettingsSearch,
  SettingsSaveState,
  getCategoryMetadata,
  type SettingCategory,
} from '../../lib/settings';
import {useTheme, THEMES} from '../../lib/theme';
import {useI18n, type Locale} from '../../i18n';
import {useShell} from '../../lib/shell';
import {api} from '../../lib/api';

function SettingsView() {
  const {
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    formData,
    updateField,
    saveStatus,
    saveMessage,
    isBusy,
    saveCategory,
    resetSaveStatus,
  } = useSettings();

  const {theme, setTheme} = useTheme();
  const {t, locale, setLocale} = useI18n();
  const {readingMode, toggleReadingMode} = useShell();

  // Security specific local state
  const [twoFAData, setTwoFAData] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [exportPreview, setExportPreview] = useState<any>(null);

  useEffect(() => {
    if (activeCategory === 'security') {
      Promise.allSettled([
        api<any>('/api/advanced/security/2fa'),
        api<any>('/api/advanced/security/sessions'),
      ]).then(([twoFaRes, sessRes]) => {
        if (twoFaRes.status === 'fulfilled') setTwoFAData(twoFaRes.value);
        if (sessRes.status === 'fulfilled') setSessions(sessRes.value.sessions || []);
      });
    }
  }, [activeCategory]);

  const activeMeta = getCategoryMetadata(activeCategory);

  const handleSave = async () => {
    await saveCategory(activeCategory);
  };

  const handlePrepareExport = async () => {
    try {
      const data = await api<any>('/api/advanced/privacy/export');
      setExportPreview(data);
    } catch {
      // Handled gracefully
    }
  };

  const handleLogoutEverywhere = async () => {
    try {
      await api('/api/advanced/security/sessions/logout-everywhere', {method: 'POST'});
      setSessions([]);
    } catch {
      // Handled gracefully
    }
  };

  return (
    <SettingsLayout
      searchSlot={
        <SettingsSearch
          query={searchQuery}
          onQueryChange={setSearchQuery}
        />
      }
      navigation={
        <SettingsNavigation
          activeCategory={activeCategory}
          onSelectCategory={cat => {
            setActiveCategory(cat);
            setSearchQuery('');
            resetSaveStatus();
          }}
        />
      }
    >
      {isSearching ? (
        <SettingsSection
          title="Search Results"
          eyebrow="SETTINGS SEARCH"
          description={`Found ${searchResults.length} matching preferences for "${searchQuery}"`}
        >
          {searchResults.length === 0 ? (
            <div className="card settings-card">
              <p className="muted">No settings matching your search. Try searching for "theme", "2FA", "language", "AI", or "font".</p>
            </div>
          ) : (
            <div className="settings-stack">
              {searchResults.map(item => (
                <div
                  key={item.id}
                  className="card settings-card"
                  style={{cursor: 'pointer'}}
                  onClick={() => {
                    setActiveCategory(item.category);
                    setSearchQuery('');
                  }}
                >
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div>
                      <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                        <b>{item.label}</b>
                        {item.badge && <span className="badge" style={{fontSize: 9}}>{item.badge}</span>}
                      </div>
                      <p className="muted" style={{margin: '4px 0 0', fontSize: 13}}>{item.description}</p>
                    </div>
                    <span className="badge" style={{textTransform: 'uppercase'}}>{item.category}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SettingsSection>
      ) : (
        <SettingsSection
          title={activeMeta?.title || 'Settings'}
          eyebrow={activeMeta?.isEnterprise ? 'ENTERPRISE CONTROL' : 'PREFERENCES'}
          description={activeMeta?.description}
          actions={
            <button
              type="button"
              className="btn btn-primary"
              disabled={isBusy}
              onClick={handleSave}
            >
              {isBusy ? 'Saving...' : 'Save changes'}
            </button>
          }
        >
          <SettingsSaveState
            status={saveStatus}
            message={saveMessage}
            onDismiss={resetSaveStatus}
          />

          {/* 1. Account Category */}
          {activeCategory === 'account' && (
            <>
              <SettingsGroup title="Public Profile" eyebrow="IDENTITY">
                <div className="form">
                  <div>
                    <label className="label">Display Name</label>
                    <input
                      className="input"
                      value={formData.displayName || ''}
                      onChange={e => updateField('displayName', e.target.value)}
                      placeholder="Your name shown publicly"
                    />
                  </div>
                  <div>
                    <label className="label">Bio</label>
                    <textarea
                      className="input textarea"
                      rows={3}
                      value={formData.bio || ''}
                      onChange={e => updateField('bio', e.target.value)}
                      placeholder="What are you learning on Lyceum?"
                    />
                  </div>
                  <div className="grid grid-2">
                    <div>
                      <label className="label">Education Level / Degree</label>
                      <input
                        className="input"
                        value={formData.education || ''}
                        onChange={e => updateField('education', e.target.value)}
                        placeholder="e.g. Undergraduate Computer Science"
                      />
                    </div>
                    <div>
                      <label className="label">Institution</label>
                      <input
                        className="input"
                        value={formData.institution || ''}
                        onChange={e => updateField('institution', e.target.value)}
                        placeholder="Your school or university"
                      />
                    </div>
                  </div>
                </div>
              </SettingsGroup>
              <SettingsGroup title="Verified Identity" eyebrow="TRUST">
                <p className="muted" style={{marginTop: 0}}>Institutional verification provides verified student or educator trust badges.</p>
                <div className="button-row">
                  <a className="btn btn-ghost" href="/account">Open full identity page</a>
                </div>
              </SettingsGroup>
            </>
          )}

          {/* 2. Appearance Category */}
          {activeCategory === 'appearance' && (
            <>
              <SettingsGroup title="Theme Palette" eyebrow="VISUAL IDENTITY">
                <SettingsRow
                  label="Interface Palette"
                  help="Select from canonical Lyceum color palettes."
                  badge="Task 1.1 Tokens"
                >
                  <SettingsSelect
                    value={theme}
                    onChange={id => setTheme(id as any)}
                    options={THEMES.map(t => ({value: t.id, label: t.name}))}
                    ariaLabel="Select theme palette"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Reading Mode"
                  help="Enhanced line-height typography for long-form study material."
                >
                  <SettingsToggle
                    checked={readingMode}
                    onChange={toggleReadingMode}
                    ariaLabel="Toggle reading mode"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Follow System Theme"
                  help="Automatically adapt interface palette to your operating system light or dark mode."
                  badge="Task 1.1 Theme"
                >
                  <SettingsToggle
                    checked={!!formData.followSystemTheme}
                    onChange={v => {
                      updateField('followSystemTheme', v);
                      if (v && typeof window !== 'undefined' && window.matchMedia) {
                        const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
                        setTheme(prefersLight ? 'white-nebula' : 'midnight');
                      }
                    }}
                    ariaLabel="Toggle follow system theme"
                  />
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 3. Language & Region Category */}
          {activeCategory === 'language' && (
            <>
              <SettingsGroup title="Interface Language" eyebrow="LOCALIZATION">
                <SettingsRow
                  label="Display Language"
                  help="Language across navigation, buttons, and system dialogs."
                  badge="i18n Ready"
                >
                  <SettingsSelect
                    value={locale}
                    onChange={l => {
                      setLocale(l as Locale);
                      updateField('language', l);
                    }}
                    options={[
                      {value: 'en', label: 'English (US)'},
                      {value: 'hi', label: 'हिन्दी (Hindi)'},
                      {value: 'ur', label: 'اردو (Urdu · RTL)'},
                    ]}
                    ariaLabel="Select display language"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Right-to-Left (RTL) Layout"
                  help="Automatically mirrors layouts and typography when an RTL language like Urdu is active."
                  badge={locale === 'ur' ? 'Active' : 'Ready'}
                >
                  <span className="badge">{locale === 'ur' ? 'RTL Active' : 'LTR'}</span>
                </SettingsRow>
                <div className="form" style={{marginTop: 16}}>
                  <div>
                    <label className="label">Regional Timezone</label>
                    <input
                      className="input"
                      value={formData.timezone || 'UTC'}
                      onChange={e => updateField('timezone', e.target.value)}
                      placeholder="e.g. Asia/Kolkata, America/New_York"
                    />
                  </div>
                </div>
              </SettingsGroup>
            </>
          )}

          {/* 4. Accessibility Category */}
          {activeCategory === 'accessibility' && (
            <>
              <SettingsGroup title="Vision & Motion Preferences" eyebrow="ACCESSIBILITY">
                <SettingsRow
                  label="Reduce Motion"
                  help="Pauses celestial animations and minimizes animated interface transitions."
                  badge="Task 1.2 Foundation"
                >
                  <SettingsToggle
                    checked={!!formData.reducedMotion}
                    onChange={v => updateField('reducedMotion', v)}
                    ariaLabel="Toggle reduced motion"
                  />
                </SettingsRow>
                <SettingsRow
                  label="High Contrast"
                  help="Sharpens card borders and enhances text contrast for high visibility."
                >
                  <SettingsSelect
                    value={formData.contrast || 'normal'}
                    onChange={v => updateField('contrast', v as any)}
                    options={[
                      {value: 'normal', label: 'Normal Contrast'},
                      {value: 'high', label: 'High Contrast'},
                    ]}
                    ariaLabel="Select contrast mode"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Screen Reader Assistance Mode"
                  help="Provides descriptive landmark announcements and enhanced aria-live regions."
                >
                  <SettingsToggle
                    checked={!!formData.screenReaderMode}
                    onChange={v => updateField('screenReaderMode', v)}
                    ariaLabel="Toggle screen reader mode"
                  />
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 5. Learning Controls Category */}
          {activeCategory === 'learning' && (
            <>
              <SettingsGroup title="Study Habits & Focus" eyebrow="LEARNING CONTROLS">
                <SettingsRow
                  label="Daily Goal"
                  help="Target daily study minutes tracked in session analytics."
                >
                  <span className="badge">180 min (Default)</span>
                </SettingsRow>
                <SettingsRow
                  label="Pomodoro Focus Sessions"
                  help="Server-backed 25-minute study intervals with distraction filtering."
                  badge="Connected"
                >
                  <a className="btn btn-ghost compact" href="/practice">Start Focus Session</a>
                </SettingsRow>
                <SettingsRow
                  label="Bookmarks & Saved Items"
                  help="Review and manage saved courses, practice questions, and notes."
                >
                  <a className="btn btn-ghost compact" href="/curriculum">View Saved Items</a>
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 6. AI Brain Category */}
          {activeCategory === 'ai' && (
            <>
              <SettingsGroup title="AI Tutor & Interaction Style" eyebrow="AI BRAIN">
                <SettingsRow
                  label="Model Provider Mode"
                  help="Auto-routes to cloud or low-latency local models when available."
                >
                  <SettingsSelect
                    value={formData.aiProviderMode || 'auto'}
                    onChange={v => updateField('aiProviderMode', v as any)}
                    options={[
                      {value: 'auto', label: 'Automatic Routing'},
                      {value: 'cloud', label: 'Cloud AI'},
                      {value: 'local', label: 'Low-Latency Local'},
                    ]}
                    ariaLabel="Select AI provider mode"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Tutor Persona"
                  help="Defines how the AI Tutor guides you through difficult problems."
                >
                  <SettingsSelect
                    value={formData.aiPersona || 'socratic'}
                    onChange={v => updateField('aiPersona', v as any)}
                    options={[
                      {value: 'socratic', label: 'Socratic (Questions & Guidance)'},
                      {value: 'eli5', label: 'Simplified (ELI5 / Intuitive)'},
                      {value: 'exam', label: 'Exam-Oriented (Strict & Rigorous)'},
                    ]}
                    ariaLabel="Select AI persona"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Voice Synthesis Accent"
                  help="Preferred spoken accent during voice teacher sessions."
                >
                  <SettingsSelect
                    value={formData.aiAccent || 'neutral'}
                    onChange={v => updateField('aiAccent', v)}
                    options={[
                      {value: 'neutral', label: 'Neutral'},
                      {value: 'indian', label: 'Indian English'},
                      {value: 'us', label: 'US English'},
                      {value: 'uk', label: 'UK English'},
                      {value: 'australian', label: 'Australian English'},
                    ]}
                    ariaLabel="Select AI voice accent"
                  />
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 7. Notifications Category */}
          {activeCategory === 'notifications' && (
            <>
              <SettingsGroup title="Signals & Alerts" eyebrow="NOTIFICATIONS">
                <SettingsRow
                  label="Email Notifications"
                  help="Receive important account, progress, and security notices via email."
                >
                  <SettingsToggle
                    checked={!!formData.notifEmail}
                    onChange={v => updateField('notifEmail', v)}
                    ariaLabel="Toggle email notifications"
                  />
                </SettingsRow>
                <SettingsRow
                  label="AI Tutor Reminders"
                  help="Gentle reminders when practice goals or study room events start."
                >
                  <SettingsToggle
                    checked={!!formData.notifAiReminders}
                    onChange={v => updateField('notifAiReminders', v)}
                    ariaLabel="Toggle AI tutor reminders"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Course & Curriculum Updates"
                  help="Notices when new materials or syllabus milestones are updated."
                >
                  <SettingsToggle
                    checked={!!formData.notifCourseUpdates}
                    onChange={v => updateField('notifCourseUpdates', v)}
                    ariaLabel="Toggle course updates"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Security Alerts"
                  help="Instant warnings on new device sign-ins and password updates."
                >
                  <SettingsToggle
                    checked={formData.notifSecurityAlerts !== false}
                    onChange={v => updateField('notifSecurityAlerts', v)}
                    ariaLabel="Toggle security alerts"
                  />
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 8. Privacy Category */}
          {activeCategory === 'privacy' && (
            <>
              <SettingsGroup title="Public Profile & Visibility" eyebrow="PRIVACY">
                <SettingsRow
                  label="Public Profile Discovery"
                  help="Allow peers and study partners to view your profile on Lyceum."
                >
                  <SettingsToggle
                    checked={formData.profileVisible !== false}
                    onChange={v => updateField('profileVisible', v)}
                    ariaLabel="Toggle public profile visibility"
                  />
                </SettingsRow>
                <SettingsRow
                  label="Ghost Mode"
                  help="Hide presence and read receipts for specific mutual connections."
                  badge="Connection-Specific"
                >
                  <a className="btn btn-ghost compact" href="/account">Configure Ghost Mode</a>
                </SettingsRow>
                <SettingsRow
                  label="Incognito Aliases"
                  help="Manage alternative identities for specialized study or research."
                >
                  <a className="btn btn-ghost compact" href="/account">Manage Aliases</a>
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 9. Security Category */}
          {activeCategory === 'security' && (
            <>
              <SettingsGroup title="Authentication & 2FA" eyebrow="SECURITY">
                <SettingsRow
                  label="Authenticator App (TOTP)"
                  help="Enhance account security with Google Authenticator, Authy, or 1Password."
                  badge={twoFAData?.enabled ? 'Active' : 'Disabled'}
                >
                  <span className="badge">{twoFAData?.enabled ? 'Enabled' : 'Disabled'}</span>
                </SettingsRow>
                <SettingsRow
                  label="Active Sessions"
                  help={`${sessions.length} active device sessions authenticated.`}
                >
                  <button
                    type="button"
                    className="btn btn-ghost compact"
                    onClick={handleLogoutEverywhere}
                  >
                    Logout Everywhere
                  </button>
                </SettingsRow>
                <div className="button-row" style={{marginTop: 12}}>
                  <a className="btn btn-ghost" href="/account">Open Full Account Center</a>
                </div>
              </SettingsGroup>
            </>
          )}

          {/* 10. Data Category */}
          {activeCategory === 'data' && (
            <>
              <SettingsGroup title="Data Portability & Account Rights" eyebrow="DATA & GDPR">
                <SettingsRow
                  label="Export Learning Data"
                  help="Download an archive of your profile, notes, progress, and study records."
                  badge="Server Backed"
                >
                  <button
                    type="button"
                    className="btn btn-ghost compact"
                    onClick={handlePrepareExport}
                  >
                    Prepare Export
                  </button>
                </SettingsRow>
                {exportPreview && (
                  <details style={{marginTop: 12}} open>
                    <summary style={{cursor: 'pointer', fontWeight: 600}}>Data Export Preview</summary>
                    <pre className="resource" style={{maxHeight: 220, overflow: 'auto', marginTop: 8}}>
                      {JSON.stringify(exportPreview, null, 2)}
                    </pre>
                  </details>
                )}
                <SettingsRow
                  label="Account Deletion"
                  help="Permanent account deletion requires a dedicated destructive workflow with offline verification. It is not executable from settings."
                  badge="Future / Dedicated destructive workflow required"
                >
                  <span className="badge" style={{color: 'var(--muted)', background: 'rgba(255,255,255,0.05)'}}>
                    FUTURE / NOT CONNECTED
                  </span>
                </SettingsRow>
              </SettingsGroup>
            </>
          )}

          {/* 11. Admin & Institutional Category */}
          {activeCategory === 'admin' && (
            <>
              <SettingsGroup title="Parent & Minor Protection" eyebrow="SAFETY">
                <SettingsRow
                  label="Minor Study Curfew"
                  help="Set daily study limits and curfew timeframes."
                  badge="Parent Policy"
                >
                  <span className="badge">Guardian Policy Ready</span>
                </SettingsRow>
                <SettingsRow
                  label="LTI & LMS Enterprise Integration"
                  help="Interoperability hooks for institutional Canvas, Blackboard, and Moodle deployments."
                  badge="Future / Enterprise"
                >
                  <span className="badge">Integration Ready</span>
                </SettingsRow>
              </SettingsGroup>
            </>
          )}
        </SettingsSection>
      )}
    </SettingsLayout>
  );
}

export default function SettingsPage() {
  return (
    <ContentContainer size="wide" pad>
      <PageHeader
        eyebrow="LYCEUM CONTROL CENTER"
        title="Settings & Preferences"
        description="Unified configuration for your learning identity, appearance, language, AI Brain, and security."
      />
      <SettingsProvider initialCategory="account">
        <SettingsView />
      </SettingsProvider>
    </ContentContainer>
  );
}
