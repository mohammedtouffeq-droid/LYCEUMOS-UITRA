'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useHomeDashboard } from '../lib/home/useHomeDashboard';
import {
  HomeHero,
  MetricDeck,
  NextActionCard,
  GoalProgressCard,
  AdaptiveWeaknessCard,
  UpcomingAssessmentsCard,
  RecentActivityCard,
  StudyRoomsPreview,
  QuickActionsBar,
  NotificationsDrawer,
  TodayPlanCard,
  HomeViewSwitcher,
  AttentionBanner,
  LyceumUniverseView,
  EcosystemNavigator,
  GuestLearningCockpit,
  TinyWinsGardenWidget,
  HomeVideoLecturesSection,
  FocusDashboard,
  type HomeViewMode,
} from '../components/home';
import { WorldGamificationEngine } from '../components/gamification/WorldGamificationEngine';


export default function Home() {
  const {
    summary,
    nextAction,
    todayPlan,
    activeLessonSession,
    loading,
    guest,
    error,
    refresh,
    markNotificationRead,
    completeGoal,
    updateTaskStatus,
  } = useHomeDashboard();

  const [isOffline, setIsOffline] = useState(false);
  const [viewMode, setViewMode] = useState<HomeViewMode>('cockpit');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');
      if (token) {
        localStorage.setItem('lyceum_token', token);
        window.history.replaceState({}, '', '/');
        refresh();
      }
      setIsOffline(!window.navigator.onLine);
      const handleOnline = () => setIsOffline(false);
      const handleOffline = () => setIsOffline(true);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, [refresh]);

  if (loading) {
    return (
      <main
        className="home-loading"
        role="status"
        aria-live="polite"
        aria-label="Loading your learning universe"
      >
        <div className="loader-orbit" aria-hidden="true" />
        <span>Connecting to your learning universe…</span>
      </main>
    );
  }

  const displayName =
    summary?.profile?.display_name || summary?.user?.name || summary?.user?.username || (guest ? 'Scholar Pioneer' : 'Learner');

  // 1. High-Performance Clean Focus Mode (World-Class Clean Learning View)
  if (viewMode === 'focus') {
    return (
      <main className="home-page home-container" role="main" aria-label={`Academic Focus for ${displayName}`}>
        {isOffline && (
          <aside
            className="usage-banner"
            role="alert"
            style={{ background: 'rgba(255, 183, 88, 0.15)', borderColor: 'rgba(255, 183, 88, 0.4)' }}
          >
            <span>⚠️</span>
            <span>Offline — showing last available data. Reconnect for real-time synchronization.</span>
          </aside>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', margin: '14px 0 4px 0' }}>
          <HomeViewSwitcher currentMode={viewMode} onModeChange={setViewMode} />
        </div>

        <FocusDashboard
          summary={summary}
          displayName={displayName}
          isGuest={guest || !summary}
          onSwitchToDetailed={() => setViewMode('cockpit')}
        />
      </main>
    );
  }

  // 2. Guest view or unauthenticated state (Cockpit or Universe)
  if (guest || !summary) {
    return (
      <main className="home-page home-container" role="main" aria-label="Lyceum Learning Universe">
        {isOffline && (
          <aside
            className="usage-banner"
            role="alert"
            style={{ background: 'rgba(255, 183, 88, 0.15)', borderColor: 'rgba(255, 183, 88, 0.4)' }}
          >
            <span>⚠️</span>
            <span>Offline — cached dashboard unavailable. Connect to the internet to sign in.</span>
          </aside>
        )}

        <HomeHero isGuest={true} />

        {/* ⚡ All-In-One Unified Master Studio Card */}
        <div style={{
          margin: '14px 0',
          padding: '16px 20px',
          background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15), rgba(139, 92, 246, 0.15))',
          borderRadius: '16px',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '22px' }}>⚡</span>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>
                All-In-One Unified Master Studio
              </h2>
              <span style={{ fontSize: '10px', background: 'linear-gradient(135deg, #0284c7, #8b5cf6)', color: '#fff', fontWeight: 800, padding: '2px 8px', borderRadius: '12px' }}>
                5-IN-1 ONE LINK
              </span>
            </div>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#94a3b8' }}>
              Infinite Whiteboard + Notion Course Studio + P2P Video Call + Yjs CRDT Sync + SM-2 Flashcards connected in one unified pipe.
            </p>
          </div>
          <Link href="/studio" style={{
            padding: '10px 18px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #0284c7, #2563eb)',
            color: '#fff',
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: 700,
            boxShadow: '0 4px 16px rgba(2, 132, 199, 0.35)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            Launch Unified Studio →
          </Link>
        </div>

        {/* Super Gamification Engine: Knowledge Flame, Streak Shields, Squad & Quests */}
        <WorldGamificationEngine />

        {/* SuperMemo SM-2 Botanical Garden */}
        <TinyWinsGardenWidget />

        {/* 📺 Direct Live Educational Video Lectures Section on Home Page */}
        <HomeVideoLecturesSection />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, margin: '14px 0' }}>
          <HomeViewSwitcher currentMode={viewMode} onModeChange={setViewMode} />
          <QuickActionsBar />
        </div>

        {viewMode === 'universe' ? (
          <EcosystemNavigator />
        ) : (
          <GuestLearningCockpit />
        )}
      </main>
    );
  }

  return (
    <main
      className="home-page home-container"
      role="main"
      aria-label={`Academic Cockpit for ${displayName}`}
    >
      {isOffline && (
        <aside
          className="usage-banner"
          role="alert"
          style={{ background: 'rgba(255, 183, 88, 0.15)', borderColor: 'rgba(255, 183, 88, 0.4)' }}
        >
          <span>⚠️</span>
          <span>Offline — showing last available data. Reconnect for real-time synchronization.</span>
        </aside>
      )}

      {error && (
        <aside
          className="usage-banner"
          role="alert"
          style={{ background: 'rgba(255, 80, 80, 0.15)', borderColor: 'rgba(255, 80, 80, 0.4)' }}
        >
          <span>Notice: {error}</span>
          <button
            type="button"
            onClick={() => refresh()}
            className="btn btn-ghost"
            style={{ marginLeft: 'auto', padding: '4px 8px', fontSize: 12 }}
          >
            Retry
          </button>
        </aside>
      )}

      {/* Priority Attention Banner */}
      <AttentionBanner
        revisionDue={summary.stats.revision_due}
        weakSubjects={summary.weak_subjects}
        upcomingExams={summary.upcoming_exams}
      />

      {/* Hero Section */}
      <HomeHero isGuest={false} displayName={displayName} />

      {/* ⚡ All-In-One Unified Master Studio Card */}
      <div style={{
        margin: '14px 0',
        padding: '16px 20px',
        background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15), rgba(139, 92, 246, 0.15))',
        borderRadius: '16px',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '22px' }}>⚡</span>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#f8fafc' }}>
              All-In-One Unified Master Studio
            </h2>
            <span style={{ fontSize: '10px', background: 'linear-gradient(135deg, #0284c7, #8b5cf6)', color: '#fff', fontWeight: 800, padding: '2px 8px', borderRadius: '12px' }}>
              5-IN-1 ONE LINK
            </span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#94a3b8' }}>
            Infinite Whiteboard + Notion Course Studio + P2P Video Call + Yjs CRDT Sync + SM-2 Flashcards connected in one unified pipe.
          </p>
        </div>
        <Link href="/studio" style={{
          padding: '10px 18px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #0284c7, #2563eb)',
          color: '#fff',
          textDecoration: 'none',
          fontSize: '13px',
          fontWeight: 700,
          boxShadow: '0 4px 16px rgba(2, 132, 199, 0.35)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          Launch Unified Studio →
        </Link>
      </div>

      {/* Presentation Switcher & Direct Verified Shortcuts */}
      <div
        className="home-controls-bar"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          margin: '16px 0',
        }}
      >
        <HomeViewSwitcher currentMode={viewMode} onModeChange={setViewMode} />
        <QuickActionsBar />
      </div>

      {/* Notifications Drawer (Dismissible with kind and unread indicators) */}
      {summary.notifications && summary.notifications.length > 0 && (
        <NotificationsDrawer
          notifications={summary.notifications}
          onDismiss={markNotificationRead}
        />
      )}

      {/* Active Layer View */}
      {viewMode === 'universe' ? (
        <div id="panel-universe" role="tabpanel" aria-labelledby="tab-universe">
          <LyceumUniverseView
            summary={summary}
            nextAction={nextAction}
            displayName={displayName}
          />
        </div>
      ) : (
        <div id="panel-cockpit" role="tabpanel" aria-labelledby="tab-cockpit">
          {/* World-Class Super Gamification Engine */}
          <WorldGamificationEngine />

          {/* Verified Server Metrics */}
          <MetricDeck
            streak={summary.stats.streak}
            xp={summary.stats.xp}
            mastery={summary.stats.mastery}
            revisionDue={summary.stats.revision_due}
          />

          {/* SuperMemo SM-2 Botanical Garden */}
          <TinyWinsGardenWidget />

          {/* 📺 Direct Live Educational Video Lectures Section on Home Page */}
          <HomeVideoLecturesSection />

          {/* Primary Dashboard Grid */}
          <div className="home-grid wide-first" style={{ marginTop: 18 }}>
            {/* Authoritative Next Action Card from Deterministic Loop State with Resume Support */}
            <NextActionCard
              nextAction={nextAction}
              activeLessonSession={activeLessonSession}
              continueLearning={summary.continue_learning}
            />

            {/* Real Persistent Today's Learning Plan with Lifecycle State Management */}
            <TodayPlanCard
              todayPlan={todayPlan}
              onUpdateTaskStatus={updateTaskStatus}
            />

            {/* Academic Targets & Onboarding Goal Prompt */}
            <GoalProgressCard
              goals={summary.goals}
              masteryPercentage={summary.stats.mastery}
              onCompleteGoal={completeGoal}
            />

            {/* Adaptive Weakness Topics */}
            <AdaptiveWeaknessCard weakSubjects={summary.weak_subjects} />

            {/* Upcoming Assessments Sprints */}
            <UpcomingAssessmentsCard exams={summary.upcoming_exams} />

            {/* Study Rooms Preview */}
            <StudyRoomsPreview rooms={summary.study_groups} />

            {/* Audited Learning Events Activity */}
            <RecentActivityCard events={summary.recent_events} />
          </div>
        </div>
      )}
    </main>
  );
}
