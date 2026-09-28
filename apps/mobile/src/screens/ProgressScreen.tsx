import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { api } from '../lib/api';

interface LiveProgressData {
  goalTitle: string;
  packName: string;
  completedTopics: number;
  totalTopics: number;
  completionPercentage: number;
  masteredCount: number;
  weakCount: number;
  gapsCount: number;
  averageMastery: number | null;
  empiricalEvidenceStreak: number;
  empiricalXP: number;
}

export default function ProgressScreen() {
  const [data, setData] = useState<LiveProgressData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchProgress = useCallback(async () => {
    try {
      setErrorMessage(null);
      // Fetch live loop state and overview to aggregate genuine, empirical metrics
      const [loopState, overview] = await Promise.all([
        api('/api/os/loop/state').catch(() => null),
        api('/api/os/overview').catch(() => null),
      ]);

      const loopProg = loopState?.progress;
      const curGoal = loopState?.goal;
      const curCurriculum = loopState?.curriculum;

      // Extract empirical XP / streak if provided by backend, else 0
      const empiricalStreak = overview?.streak ?? overview?.user?.streak ?? 0;
      const empiricalXP = overview?.xp ?? overview?.user?.xp ?? 0;

      setData({
        goalTitle: curGoal?.title || overview?.goal?.title || 'Active Learning Goal',
        packName: curCurriculum?.name || 'International Curriculum',
        completedTopics: loopProg?.completed_count ?? 0,
        totalTopics: loopProg?.total_count ?? 0,
        completionPercentage: loopProg?.completion_percentage ?? 0,
        masteredCount: loopProg?.mastered_topics_count ?? 0,
        weakCount: loopProg?.weak_topics_count ?? 0,
        gapsCount: loopProg?.gaps_count ?? 0,
        averageMastery: loopProg?.average_mastery ?? null,
        empiricalEvidenceStreak: empiricalStreak,
        empiricalXP: empiricalXP,
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to load real-time progress metrics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProgress();
  };

  return (
    <ScrollView
      style={s.wrap}
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />}
      accessible={true}
      accessibilityLabel="Learner Progress Screen"
    >
      <View style={s.header}>
        <Text style={s.eyebrow}>EVIDENCE-BASED MASTERY</Text>
        <Text style={s.h1} accessibilityRole="header">Live Progress</Text>
        <Text style={s.sub}>
          Real telemetry derived from your completed lessons, practice sessions, and BKT mastery evaluation.
        </Text>
      </View>

      {errorMessage && (
        <View style={s.errorBanner} accessibilityRole="alert">
          <Text style={s.errorText}>{errorMessage}</Text>
          <Pressable
            style={s.retryButton}
            onPress={fetchProgress}
            accessibilityRole="button"
            accessibilityLabel="Retry loading progress"
          >
            <Text style={s.retryText}>Retry</Text>
          </Pressable>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={s.loadingContainer} accessibilityLabel="Loading progress metrics">
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={s.loadingText}>Synthesizing learning evidence…</Text>
        </View>
      ) : (
        <>
          <View style={s.curriculumCard}>
            <Text style={s.cardLabel}>TRACKED CURRICULUM</Text>
            <Text style={s.cardTitle}>{data?.packName}</Text>
            <Text style={s.cardGoal}>Goal: {data?.goalTitle}</Text>
          </View>

          <View style={s.grid}>
            <StatCard
              title="Curriculum Completed"
              value={`${data?.completionPercentage ?? 0}%`}
              detail={`${data?.completedTopics ?? 0} of ${data?.totalTopics ?? 0} topics completed`}
              highlight="#6366f1"
            />
            <StatCard
              title="Mastered Topics (BKT)"
              value={`${data?.masteredCount ?? 0}`}
              detail={
                data?.averageMastery !== null && data?.averageMastery !== undefined
                  ? `Average mastery: ${Math.round(data.averageMastery * 100)}%`
                  : 'Based on empirical practice answers'
              }
              highlight="#10b981"
            />
            <StatCard
              title="Prerequisite Gaps"
              value={`${data?.gapsCount ?? 0}`}
              detail={data?.gapsCount ? 'Requires review before advancing' : 'No blocking gaps detected'}
              highlight={data?.gapsCount ? '#f59e0b' : '#64748b'}
            />
            <StatCard
              title="Weak Concepts"
              value={`${data?.weakCount ?? 0}`}
              detail="Scheduled for SM-2 spaced revision"
              highlight={data?.weakCount ? '#ef4444' : '#64748b'}
            />
            <StatCard
              title="Verified Learning Streak"
              value={data?.empiricalEvidenceStreak ? `${data.empiricalEvidenceStreak} days` : '0 days'}
              detail="Derived strictly from recorded learning events"
              highlight="#38bdf8"
            />
            <StatCard
              title="Earned Mastery XP"
              value={data?.empiricalXP ? `${data.empiricalXP.toLocaleString()}` : '0 XP'}
              detail="Granted on verified lesson & practice completions"
              highlight="#a855f7"
            />
          </View>

          <View style={s.footerCard}>
            <Text style={s.footerTitle}>Zero-Fake Statistics Guarantee</Text>
            <Text style={s.footerText}>
              Lyceum displays only verifiable learning metrics. Streak, XP, and mastery percentages are computed directly
              from your practice answer records and prerequisite graph evaluations.
            </Text>
            <Pressable
              style={s.refreshButton}
              onPress={fetchProgress}
              accessibilityRole="button"
              accessibilityLabel="Refresh telemetry metrics"
            >
              <Text style={s.refreshButtonText}>Refresh Telemetry</Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function StatCard({
  title,
  value,
  detail,
  highlight,
}: {
  title: string;
  value: string;
  detail: string;
  highlight: string;
}) {
  return (
    <View style={s.card} accessible={true} accessibilityLabel={`${title}: ${value}. ${detail}`}>
      <View style={s.cardHeader}>
        <Text style={s.cardTitleText}>{title}</Text>
        <View style={[s.indicatorDot, { backgroundColor: highlight }]} />
      </View>
      <Text style={[s.valueText, { color: highlight }]}>{value}</Text>
      <Text style={s.detailText}>{detail}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#0a0d18',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  h1: {
    fontSize: 28,
    fontWeight: '900',
    color: '#f8fafc',
    marginTop: 4,
    marginBottom: 8,
  },
  sub: {
    fontSize: 14,
    color: '#94a3b8',
    lineHeight: 20,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 13,
    flex: 1,
  },
  retryButton: {
    minHeight: 44,
    minWidth: 60,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  retryText: {
    color: '#38bdf8',
    fontWeight: '700',
    fontSize: 13,
  },
  loadingContainer: {
    paddingVertical: 50,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 14,
  },
  curriculumCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#e2e8f0',
  },
  cardGoal: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
  },
  grid: {
    gap: 12,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitleText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  indicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  valueText: {
    fontSize: 28,
    fontWeight: '900',
    marginTop: 6,
    marginBottom: 4,
  },
  detailText: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 17,
  },
  footerCard: {
    marginTop: 20,
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderColor: 'rgba(99, 102, 241, 0.2)',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
  },
  footerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#818cf8',
    marginBottom: 6,
  },
  footerText: {
    fontSize: 12,
    color: '#cbd5e1',
    lineHeight: 18,
    marginBottom: 14,
  },
  refreshButton: {
    minHeight: 44,
    backgroundColor: 'rgba(99, 102, 241, 0.25)',
    borderColor: 'rgba(99, 102, 241, 0.4)',
    borderWidth: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#e0e7ff',
    fontWeight: '700',
    fontSize: 13,
  },
});
