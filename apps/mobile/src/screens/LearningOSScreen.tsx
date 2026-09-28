import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { api } from '../lib/api';
import { useMobileLearningLoop } from '../learning/useMobileLearningLoop';
import { MobileBlockRenderer, type CompositeLesson } from '../content';

export default function LearningOSScreen() {
  const {
    loading,
    error,
    goal,
    curriculum,
    availablePacks,
    pathSteps,
    nextAction,
    progress,
    activeLesson,
    lessonLoading,
    activePractice,
    practiceAnswers,
    setPracticeAnswers,
    practiceConfidence,
    setPracticeConfidence,
    practiceResult,
    practiceSubmitting,
    selectCurriculumPack,
    updateGoal,
    openLesson,
    completeLesson,
    startPractice,
    submitPractice,
    resetSubFlows,
  } = useMobileLearningLoop();

  // Local UI state
  const [goalInput, setGoalInput] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [showTutor, setShowTutor] = useState(false);
  const [tutorBusy, setTutorBusy] = useState(false);
  const [tutorResult, setTutorResult] = useState<any>(null);
  const [compositeLesson, setCompositeLesson] = useState<CompositeLesson | null>(null);
  const [loadingComposite, setLoadingComposite] = useState(false);

  useEffect(() => {
    if (activeLesson) {
      let cancelled = false;
      setLoadingComposite(true);
      api(`/api/content/lessons/${activeLesson.pack_id}/${activeLesson.slug}`)
        .then((res: any) => {
          if (!cancelled) setCompositeLesson(res);
        })
        .catch(() => {
          if (!cancelled) setCompositeLesson(null);
        })
        .finally(() => {
          if (!cancelled) setLoadingComposite(false);
        });
      return () => {
        cancelled = true;
      };
    } else {
      setCompositeLesson(null);
    }
  }, [activeLesson?.pack_id, activeLesson?.slug]);

  const handleUpdateGoal = async () => {
    if (!goalInput.trim()) return;
    await updateGoal(goalInput.trim(), curriculum?.id || 'intl-standard');
    setEditingGoal(false);
    setGoalInput('');
  };

  const handleNextActionClick = () => {
    if (!nextAction) return;
    if (nextAction.type === 'start_lesson' || nextAction.type === 'repair_prerequisite') {
      openLesson(nextAction.pack_id, nextAction.slug);
    } else {
      startPractice(nextAction.topic);
    }
  };

  const handleRunTutor = async () => {
    setTutorBusy(true);
    try {
      const res = await api('/api/os/tutor', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'socratic',
          prompt: `Guide me on topic: ${nextAction?.topic || goal?.title || 'core learning'}`,
          level: 'intermediate',
          language: 'en',
        }),
      });
      setTutorResult(res);
    } catch {
      // Handled silently in UI
    } finally {
      setTutorBusy(false);
    }
  };

  if (loading && !curriculum) {
    return (
      <View style={s.centerWrap} accessible={true} accessibilityLabel="Loading learning loop">
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={s.centerText}>Synthesizing Learning OS Vertical Slice…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={s.page}
      contentContainerStyle={s.content}
      accessible={true}
      accessibilityLabel="Lyceum Learning OS Cockpit"
    >
      {/* 0. Header & Loop Contract */}
      <View style={s.header}>
        <Text style={s.badge}>LYCEUM · UNIVERSAL LEARNING OS</Text>
        <Text style={s.title} accessibilityRole="header">Autonomous Learner Loop</Text>
        <Text style={s.loopBreadcrumbs}>
          Goal → Curriculum → Path → Next Action → Lesson → Practice → Assessment → Mastery → Progress
        </Text>
      </View>

      {error && (
        <View style={s.errorBanner} accessibilityRole="alert">
          <Text style={s.errorText}>{error}</Text>
        </View>
      )}

      {/* 1. Goal & Curriculum Section */}
      <View style={s.card}>
        <View style={s.rowBetween}>
          <Text style={s.sectionEyebrow}>1 · ACTIVE GOAL & CURRICULUM</Text>
          <Pressable
            style={s.ghostButton}
            onPress={() => setEditingGoal(!editingGoal)}
            accessibilityRole="button"
            accessibilityLabel={editingGoal ? 'Cancel edit goal' : 'Edit learning goal'}
          >
            <Text style={s.ghostButtonText}>{editingGoal ? 'Cancel' : 'Edit Goal'}</Text>
          </Pressable>
        </View>

        {editingGoal ? (
          <View style={s.editGoalWrap}>
            <TextInput
              style={s.input}
              value={goalInput}
              onChangeText={setGoalInput}
              placeholder="e.g. Master Foundations of Computer Science"
              placeholderTextColor="#64748b"
            />
            <Pressable
              style={s.brandButton}
              onPress={handleUpdateGoal}
              accessibilityRole="button"
              accessibilityLabel="Save new goal"
            >
              <Text style={s.brandButtonText}>Save Goal & Recompute Path</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.goalInfo}>
            <Text style={s.goalTitle}>{goal?.title || 'Personalized Mastery Path'}</Text>
            <Text style={s.packMeta}>
              Curriculum: <Text style={s.packMetaHighlight}>{curriculum?.name || 'International Curriculum'}</Text> ({curriculum?.country})
            </Text>
          </View>
        )}

        {/* Curriculum Pack Switcher */}
        <Text style={s.subLabel}>Switch Target Curriculum Pack:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.packScroll}>
          {availablePacks.map((pack) => {
            const isSelected = pack.id === curriculum?.id;
            return (
              <Pressable
                key={pack.id}
                style={[s.packChip, isSelected && s.packChipSelected]}
                onPress={() => selectCurriculumPack(pack.id)}
                accessibilityRole="button"
                accessibilityLabel={`Select ${pack.name}`}
              >
                <Text style={[s.packChipText, isSelected && s.packChipTextSelected]}>
                  {pack.name} ({pack.country})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Deterministic Next Best Action Cockpit */}
      {nextAction && (
        <View style={s.actionCard}>
          <View style={s.rowBetween}>
            <Text style={s.actionEyebrow}>2 · NEXT BEST LEARNING ACTION</Text>
            <View style={s.priorityBadge}>
              <Text style={s.priorityText}>Priority {nextAction.priority}</Text>
            </View>
          </View>
          <Text style={s.actionTitle}>{nextAction.title}</Text>
          <Text style={s.actionReason}>{nextAction.reason}</Text>

          <View style={s.whyBox}>
            <Text style={s.whyLabel}>WHY THIS ACTION?</Text>
            <Text style={s.whyText}>{nextAction.why_this_action}</Text>
          </View>

          <View style={s.actionButtonsRow}>
            <Pressable
              style={s.ctaButton}
              onPress={handleNextActionClick}
              accessibilityRole="button"
              accessibilityLabel={nextAction.action_cta}
            >
              <Text style={s.ctaButtonText}>{nextAction.action_cta}</Text>
            </Pressable>
            <Pressable
              style={s.secondaryCtaButton}
              onPress={() => startPractice(nextAction.topic)}
              accessibilityRole="button"
              accessibilityLabel="Launch adaptive practice directly"
            >
              <Text style={s.secondaryCtaText}>Adaptive Practice</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* 3. Interactive Lesson Sub-Flow (If open) */}
      {activeLesson && (
        <View style={s.subFlowCard}>
          <View style={s.rowBetween}>
            <Text style={s.subFlowEyebrow}>3 · ACTIVE LESSON</Text>
            <Pressable
              style={s.ghostButton}
              onPress={resetSubFlows}
              accessibilityRole="button"
              accessibilityLabel="Close lesson"
            >
              <Text style={s.ghostButtonText}>Close ✕</Text>
            </Pressable>
          </View>

          <Text style={s.lessonTitle}>{activeLesson.lesson.title || activeLesson.topic}</Text>
          <Text style={s.lessonMeta}>
            Subject: {activeLesson.subject} · Unit: {activeLesson.unit}
          </Text>

          {loadingComposite && (
            <View style={{ padding: 12, alignItems: 'center' }}>
              <ActivityIndicator size="small" color="#818cf8" />
              <Text style={{ fontSize: 12, color: '#a5b4fc', marginTop: 4 }}>Loading multimodal sequence…</Text>
            </View>
          )}

          {compositeLesson && compositeLesson.blocks && compositeLesson.blocks.length > 0 ? (
            <View style={{ marginTop: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#374151', paddingBottom: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#818cf8', letterSpacing: 0.5 }}>
                  MULTIMODAL SEQUENCE ({compositeLesson.blocks.length} BLOCKS · ~{compositeLesson.estimated_minutes} MIN)
                </Text>
              </View>
              {compositeLesson.blocks.map((block) => (
                <MobileBlockRenderer
                  key={block.id}
                  block={block}
                  packId={activeLesson.pack_id}
                  topicSlug={activeLesson.slug}
                />
              ))}
            </View>
          ) : (
            <>
              {activeLesson.lesson.outline && activeLesson.lesson.outline.length > 0 && (
                <View style={s.outlineBox}>
                  <Text style={s.boxLabel}>LESSON OUTLINE</Text>
                  {activeLesson.lesson.outline.map((item, idx) => (
                    <Text key={idx} style={s.outlineItem}>
                      • {item}
                    </Text>
                  ))}
                </View>
              )}

              {activeLesson.solved_example && (
                <View style={s.exampleBox}>
                  <Text style={s.boxLabel}>WORKED EXAMPLE</Text>
                  <Text style={s.exampleText}>{activeLesson.solved_example}</Text>
                </View>
              )}
            </>
          )}

          <View style={s.subFlowActions}>
            <Pressable
              style={s.brandButton}
              onPress={() => completeLesson(activeLesson.pack_id, activeLesson.slug)}
              accessibilityRole="button"
              accessibilityLabel="Mark lesson completed"
            >
              <Text style={s.brandButtonText}>✓ Mark Completed & Advance</Text>
            </Pressable>
            <Pressable
              style={s.secondaryCtaButton}
              onPress={() => startPractice(activeLesson.topic)}
              accessibilityRole="button"
              accessibilityLabel="Start practice on this topic"
            >
              <Text style={s.secondaryCtaText}>Test Knowledge (Practice)</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* 4. Adaptive Practice Sub-Flow (If active) */}
      {activePractice && (
        <View style={s.subFlowCard}>
          <View style={s.rowBetween}>
            <Text style={s.subFlowEyebrow}>4 · ADAPTIVE PRACTICE (BKT EVALUATED)</Text>
            <Pressable
              style={s.ghostButton}
              onPress={resetSubFlows}
              accessibilityRole="button"
              accessibilityLabel="Close practice"
            >
              <Text style={s.ghostButtonText}>Close ✕</Text>
            </Pressable>
          </View>

          <Text style={s.practiceTopic}>Topic: {activePractice.topic}</Text>

          {activePractice.questions.map((q, idx) => {
            const currentAnswer = practiceAnswers[q.id];
            const currentConf = practiceConfidence[q.id] ?? 3;
            return (
              <View key={q.id} style={s.questionCard}>
                <Text style={s.questionPrompt}>
                  {idx + 1}. {q.prompt}
                </Text>

                {q.choices && q.choices.length > 0 ? (
                  <View style={s.choicesList}>
                    {q.choices.map((choice, cIdx) => {
                      const isSelected = currentAnswer === choice;
                      return (
                        <Pressable
                          key={cIdx}
                          style={[s.choiceOption, isSelected && s.choiceOptionSelected]}
                          onPress={() =>
                            setPracticeAnswers({ ...practiceAnswers, [q.id]: choice })
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Choice: ${choice}`}
                        >
                          <Text
                            style={[
                              s.choiceOptionText,
                              isSelected && s.choiceOptionTextSelected,
                            ]}
                          >
                            {choice}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    style={s.input}
                    value={typeof currentAnswer === 'string' ? currentAnswer : ''}
                    onChangeText={(val) =>
                      setPracticeAnswers({ ...practiceAnswers, [q.id]: val })
                    }
                    placeholder="Enter your empirical answer…"
                    placeholderTextColor="#64748b"
                  />
                )}

                {/* Confidence Rating Picker */}
                <View style={s.confidenceRow}>
                  <Text style={s.confidenceLabel}>Confidence:</Text>
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <Pressable
                      key={lvl}
                      style={[s.confPill, currentConf === lvl && s.confPillActive]}
                      onPress={() =>
                        setPracticeConfidence({ ...practiceConfidence, [q.id]: lvl })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`Confidence level ${lvl}`}
                    >
                      <Text style={[s.confText, currentConf === lvl && s.confTextActive]}>
                        {lvl}★
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}

          <Pressable
            style={s.brandButton}
            onPress={submitPractice}
            disabled={practiceSubmitting}
            accessibilityRole="button"
            accessibilityLabel="Submit practice answers for BKT grading"
          >
            <Text style={s.brandButtonText}>
              {practiceSubmitting ? 'Evaluating Mastery…' : 'Submit & Update Mastery'}
            </Text>
          </Pressable>
        </View>
      )}

      {/* Practice Result Banner */}
      {practiceResult && (
        <View style={s.resultCard} accessibilityRole="alert">
          <Text style={s.resultTitle}>Practice Evaluated</Text>
          <Text style={s.resultScore}>
            Accuracy: {Math.round(practiceResult.accuracy * 100)}% ({practiceResult.correct}/{practiceResult.graded})
          </Text>
          <Text style={s.resultMastery}>
            Updated BKT Mastery: {Math.round(practiceResult.mastery_score * 100)}%
          </Text>
          <Text style={s.resultNext}>Next Step: {practiceResult.next_step}</Text>

          {practiceResult.mistakes && practiceResult.mistakes.length > 0 && (
            <View style={s.mistakesBox}>
              <Text style={s.boxLabel}>LEARNING FEEDBACK</Text>
              {practiceResult.mistakes.map((m, mIdx) => (
                <View key={mIdx} style={s.mistakeRow}>
                  <Text style={s.mistakePrompt}>{m.prompt}</Text>
                  <Text style={s.mistakeExp}>Explanation: {m.explanation}</Text>
                </View>
              ))}
            </View>
          )}

          <Pressable
            style={s.ghostButton}
            onPress={resetSubFlows}
            accessibilityRole="button"
            accessibilityLabel="Dismiss practice results"
          >
            <Text style={s.ghostButtonText}>Return to Learning Path</Text>
          </Pressable>
        </View>
      )}

      {/* 5. Sequenced Learning Path Steps */}
      <View style={s.card}>
        <View style={s.rowBetween}>
          <Text style={s.sectionEyebrow}>5 · CURRICULUM LEARNING PATH</Text>
          <Text style={s.progressSummary}>
            {progress?.completed_count ?? 0}/{progress?.total_count ?? 0} Completed
          </Text>
        </View>

        <View style={s.pathList}>
          {pathSteps.map((step) => {
            const isCompleted = step.completed;
            const isGap = step.status === 'gap';
            return (
              <View
                key={step.id}
                style={[
                  s.stepCard,
                  isCompleted && s.stepCardCompleted,
                  isGap && s.stepCardGap,
                ]}
                accessible={true}
                accessibilityLabel={`Step ${step.sequence}: ${step.title}, status: ${step.status}`}
              >
                <View style={s.stepRow}>
                  <View style={s.stepBadgeCol}>
                    <Text style={s.stepSeq}>{step.sequence}</Text>
                  </View>
                  <View style={s.stepInfoCol}>
                    <Text style={[s.stepTitle, isCompleted && s.stepTitleCompleted]}>
                      {step.title}
                    </Text>
                    <Text style={s.stepMeta}>
                      {step.subject} · {step.unit}
                    </Text>
                    <View style={s.statusPillRow}>
                      <View
                        style={[
                          s.statusPill,
                          isCompleted ? s.statusPillCompleted : isGap ? s.statusPillGap : s.statusPillReady,
                        ]}
                      >
                        <Text style={s.statusPillText}>{step.status.toUpperCase()}</Text>
                      </View>
                      {step.mastery !== null && step.mastery !== undefined && (
                        <Text style={s.masteryTag}>
                          BKT: {Math.round(step.mastery * 100)}%
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={s.stepActionCol}>
                    <Pressable
                      style={s.openLessonButton}
                      onPress={() => openLesson(curriculum?.id || '', step.slug)}
                      accessibilityRole="button"
                      accessibilityLabel={`Open lesson: ${step.title}`}
                    >
                      <Text style={s.openLessonText}>{isCompleted ? 'Review' : 'Learn'}</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* 6. AI Socratic Tutor Subsystem (Preserved & Accessible) */}
      <View style={s.card}>
        <View style={s.rowBetween}>
          <Text style={s.sectionEyebrow}>6 · AI SOCRATIC TUTOR SUBSYSTEM</Text>
          <Pressable
            style={s.ghostButton}
            onPress={() => setShowTutor(!showTutor)}
            accessibilityRole="button"
            accessibilityLabel={showTutor ? 'Collapse AI Tutor' : 'Expand AI Tutor'}
          >
            <Text style={s.ghostButtonText}>{showTutor ? '▲ Collapse' : '▼ Expand'}</Text>
          </Pressable>
        </View>

        {showTutor && (
          <View style={s.tutorWrap}>
            <Text style={s.tutorDesc}>
              Autonomous Socratic dialogue tailored to your current learning action and prerequisite gaps.
            </Text>
            <Pressable
              style={s.brandButton}
              onPress={handleRunTutor}
              disabled={tutorBusy}
              accessibilityRole="button"
              accessibilityLabel="Start Socratic teaching session"
            >
              <Text style={s.brandButtonText}>
                {tutorBusy ? 'Inquiring…' : 'Start Socratic Dialogue'}
              </Text>
            </Pressable>
            {tutorResult && (
              <View style={s.tutorResultBox}>
                <Text style={s.tutorResultText}>{tutorResult.response}</Text>
              </View>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#0a0d18',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0d18',
    padding: 24,
  },
  centerText: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 12,
  },
  header: {
    marginBottom: 16,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 1.2,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#f8fafc',
    marginTop: 4,
    marginBottom: 6,
  },
  loopBreadcrumbs: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    lineHeight: 16,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 13,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
  },
  ghostButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  ghostButtonText: {
    color: '#38bdf8',
    fontSize: 13,
    fontWeight: '700',
  },
  goalInfo: {
    marginBottom: 12,
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#f1f5f9',
  },
  packMeta: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  packMetaHighlight: {
    color: '#38bdf8',
    fontWeight: '700',
  },
  editGoalWrap: {
    marginBottom: 12,
    gap: 8,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    color: '#f8fafc',
    fontSize: 14,
    minHeight: 44,
  },
  brandButton: {
    minHeight: 44,
    backgroundColor: '#6366f1',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  brandButtonText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  subLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    marginTop: 6,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  packScroll: {
    flexDirection: 'row',
  },
  packChip: {
    minHeight: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  packChipSelected: {
    backgroundColor: 'rgba(99, 102, 241, 0.25)',
    borderColor: '#6366f1',
  },
  packChipText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  packChipTextSelected: {
    color: '#e0e7ff',
    fontWeight: '800',
  },
  actionCard: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    borderColor: 'rgba(99, 102, 241, 0.35)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  actionEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: '#818cf8',
    letterSpacing: 0.8,
  },
  priorityBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: {
    color: '#c7d2fe',
    fontSize: 11,
    fontWeight: '700',
  },
  actionTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#ffffff',
    marginTop: 4,
  },
  actionReason: {
    fontSize: 13,
    color: '#cbd5e1',
    marginTop: 4,
    lineHeight: 18,
  },
  whyBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    marginBottom: 14,
  },
  whyLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 1,
    marginBottom: 4,
  },
  whyText: {
    fontSize: 12,
    color: '#94a3b8',
    lineHeight: 18,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  ctaButton: {
    flex: 1,
    minHeight: 44,
    backgroundColor: '#6366f1',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaButtonText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  secondaryCtaButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryCtaText: {
    color: '#e2e8f0',
    fontWeight: '700',
    fontSize: 13,
  },
  subFlowCard: {
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderColor: '#38bdf8',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  subFlowEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: '#38bdf8',
    letterSpacing: 0.8,
  },
  lessonTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  lessonMeta: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
    marginBottom: 12,
  },
  outlineBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  boxLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 6,
  },
  outlineItem: {
    fontSize: 13,
    color: '#cbd5e1',
    lineHeight: 20,
  },
  exampleBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  exampleText: {
    fontSize: 12,
    color: '#e2e8f0',
    lineHeight: 18,
  },
  subFlowActions: {
    gap: 10,
  },
  practiceTopic: {
    fontSize: 16,
    fontWeight: '800',
    color: '#f8fafc',
    marginBottom: 12,
  },
  questionCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  questionPrompt: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f1f5f9',
    marginBottom: 10,
    lineHeight: 20,
  },
  choicesList: {
    gap: 8,
    marginBottom: 10,
  },
  choiceOption: {
    minHeight: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  choiceOptionSelected: {
    backgroundColor: 'rgba(99, 102, 241, 0.3)',
    borderColor: '#6366f1',
  },
  choiceOptionText: {
    color: '#cbd5e1',
    fontSize: 13,
  },
  choiceOptionTextSelected: {
    color: '#ffffff',
    fontWeight: '700',
  },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  confidenceLabel: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '700',
  },
  confPill: {
    minHeight: 36,
    minWidth: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confPillActive: {
    backgroundColor: '#6366f1',
  },
  confText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '700',
  },
  confTextActive: {
    color: '#ffffff',
  },
  resultCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#10b981',
  },
  resultScore: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 4,
  },
  resultMastery: {
    fontSize: 13,
    color: '#6ee7b7',
    marginTop: 2,
  },
  resultNext: {
    fontSize: 13,
    color: '#cbd5e1',
    marginTop: 4,
  },
  mistakesBox: {
    marginTop: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 8,
    padding: 10,
  },
  mistakeRow: {
    marginBottom: 6,
  },
  mistakePrompt: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '700',
  },
  mistakeExp: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  progressSummary: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
  },
  pathList: {
    gap: 8,
  },
  stepCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  stepCardCompleted: {
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  stepCardGap: {
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBadgeCol: {
    width: 28,
  },
  stepSeq: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748b',
  },
  stepInfoCol: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f1f5f9',
  },
  stepTitleCompleted: {
    color: '#94a3b8',
  },
  stepMeta: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusPillReady: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
  },
  statusPillCompleted: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  statusPillGap: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#e2e8f0',
  },
  masteryTag: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
  },
  stepActionCol: {
    marginLeft: 8,
  },
  openLessonButton: {
    minHeight: 44,
    minWidth: 64,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  openLessonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#e2e8f0',
  },
  tutorWrap: {
    marginTop: 10,
  },
  tutorDesc: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 10,
    lineHeight: 17,
  },
  tutorResultBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  tutorResultText: {
    color: '#cbd5e1',
    fontSize: 13,
    lineHeight: 19,
  },
});
