import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Video, Audio, ResizeMode } from 'expo-av';
import { api } from '../lib/api';
import type {
  LearningBlock,
  CheckInEvaluationResult,
} from './types';

export interface MobileBlockRendererProps {
  block: LearningBlock;
  packId?: string;
  topicSlug?: string;
  onCheckInCompleted?: (res: CheckInEvaluationResult) => void;
}

export function MobileBlockRenderer({
  block,
  packId = '',
  topicSlug = '',
  onCheckInCompleted,
}: MobileBlockRendererProps) {
  if (!block) return null;

  switch (block.block_type) {
    case 'learning_objective':
      return <MobileObjectiveBlock block={block} />;

    case 'concept_explanation':
    case 'key_idea':
    case 'callout_hint':
      return <MobileExplanationBlock block={block} />;

    case 'definition':
      return <MobileDefinitionBlock block={block} />;

    case 'worked_example':
    case 'step_by_step':
      return <MobileWorkedExampleBlock block={block} />;

    case 'common_mistake':
      return <MobileCommonMistakeBlock block={block} />;

    case 'analogy':
      return <MobileAnalogyBlock block={block} />;

    case 'summary':
      return <MobileSummaryBlock block={block} />;

    case 'diagram_svg':
    case 'concept_map':
      return <MobileDiagramBlock block={block} />;

    case 'math_formula':
      return <MobileMathFormulaBlock block={block} />;

    case 'code_snippet':
      return <MobileCodeSnippetBlock block={block} />;

    case 'video_stream':
      return <MobileVideoStreamBlock block={block} />;

    case 'audio_explanation':
      return <MobileAudioExplanationBlock block={block} />;

    case 'interactive_transcript':
      return <MobileTranscriptBlock block={block} />;

    case 'check_in_question':
    case 'interactive_activity':
      return (
        <MobileCheckInQuestionBlock
          block={block}
          packId={packId}
          topicSlug={topicSlug}
          onCompleted={onCheckInCompleted}
        />
      );

    case 'sandbox_embed':
      return <MobileSandboxBlock block={block} />;

    default:
      return <MobileFallbackBlock block={block} />;
  }
}

// 1. Objectives Block
function MobileObjectiveBlock({ block }: { block: LearningBlock }) {
  const objectives: string[] = block.payload.objectives || [];
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityRole="header"
      accessibilityLabel={`Learning Objectives: ${objectives.join(', ')}`}
    >
      <View style={styles.badgeRow}>
        <View style={styles.tagPrimary}>
          <Text style={styles.tagPrimaryText}>LEARNING OBJECTIVE</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Target Competency'}</Text>
      {objectives.map((obj, i) => (
        <View key={i} style={styles.bulletRow}>
          <Text style={styles.bulletIcon}>✦</Text>
          <Text style={styles.bulletText}>{obj}</Text>
        </View>
      ))}
    </View>
  );
}

// 2. Explanation / Key Idea
function MobileExplanationBlock({ block }: { block: LearningBlock }) {
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Concept explanation: ${block.title || ''}. ${block.payload.body || ''}`}
    >
      <View style={styles.badgeRow}>
        <View style={styles.tagIndigo}>
          <Text style={styles.tagIndigoText}>CORE CONCEPT</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      {block.title && <Text style={styles.cardTitle}>{block.title}</Text>}
      <Text style={styles.bodyText}>{block.payload.body || block.payload.text}</Text>
      {block.payload.notes && (
        <View style={styles.calloutSub}>
          <Text style={styles.calloutSubText}>{block.payload.notes}</Text>
        </View>
      )}
    </View>
  );
}

// 3. Definition Block
function MobileDefinitionBlock({ block }: { block: LearningBlock }) {
  const { term, definition, formal, etymology } = block.payload;
  return (
    <View
      style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#38bdf8' }]}
      accessible={true}
      accessibilityLabel={`Definition: ${term}. ${definition || formal}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(56,189,248,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#38bdf8' }]}>CANONICAL DEFINITION</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={[styles.cardTitle, { color: '#38bdf8' }]}>{term || block.title}</Text>
      <Text style={styles.definitionText}>{definition || formal}</Text>
      {etymology && (
        <Text style={styles.etymologyText}>Origin / Etymology: {etymology}</Text>
      )}
    </View>
  );
}

// 4. Worked Example Block (with Step-by-Step Toggle)
function MobileWorkedExampleBlock({ block }: { block: LearningBlock }) {
  const { problem, steps, takeaway } = block.payload;
  const [revealedSteps, setRevealedSteps] = useState<number>(1);
  const stepList = Array.isArray(steps) ? steps : [];

  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Worked Example: ${block.title || 'Pedagogical Model'}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#34d399' }]}>WORKED PEDAGOGY</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>

      <Text style={styles.cardTitle}>{block.title || 'Worked Example'}</Text>

      {problem && (
        <View style={styles.problemBox}>
          <Text style={styles.problemLabel}>PROBLEM STATEMENT</Text>
          <Text style={styles.problemText}>{problem}</Text>
        </View>
      )}

      {stepList.length > 0 && (
        <View style={styles.stepsSection}>
          <Text style={styles.subSectionTitle}>Step-by-Step Solution</Text>
          {stepList.map((step: any, idx: number) => {
            const isRevealed = idx < revealedSteps;
            return (
              <View key={idx} style={styles.stepContainer}>
                <Pressable
                  style={styles.stepHeader}
                  onPress={() =>
                    setRevealedSteps((prev) => (prev > idx ? idx : idx + 1))
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`Step ${idx + 1}: ${step.title || 'Method step'}. ${isRevealed ? 'Tap to collapse' : 'Tap to expand'}`}
                >
                  <View style={styles.stepBadge}>
                    <Text style={styles.stepBadgeText}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.stepTitle}>
                    {step.title || `Phase ${idx + 1}`}
                  </Text>
                  <Text style={styles.stepChevron}>{isRevealed ? '▾' : '▸'}</Text>
                </Pressable>
                {isRevealed && (
                  <View style={styles.stepBody}>
                    <Text style={styles.stepExplanation}>
                      {step.explanation || step.body || step.instruction}
                    </Text>
                    {step.calculation && (
                      <View style={styles.stepCalcBox}>
                        <Text style={styles.stepCalcText}>{step.calculation}</Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })}

          {revealedSteps < stepList.length && (
            <Pressable
              style={styles.revealAllBtn}
              onPress={() => setRevealedSteps(stepList.length)}
              accessibilityRole="button"
              accessibilityLabel="Show all remaining solution steps"
            >
              <Text style={styles.revealAllBtnText}>
                Reveal All Steps ({stepList.length - revealedSteps} remaining)
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {takeaway && (
        <View style={styles.takeawayBox}>
          <Text style={styles.takeawayLabel}>KEY TAKEAWAY</Text>
          <Text style={styles.takeawayText}>{takeaway}</Text>
        </View>
      )}
    </View>
  );
}

// 5. Common Mistake / Diagnostic Block
function MobileCommonMistakeBlock({ block }: { block: LearningBlock }) {
  const { misconception, why_incorrect, correction } = block.payload;
  return (
    <View
      style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#f87171' }]}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLabel={`Common Mistake: ${misconception}. Why incorrect: ${why_incorrect}. Correction: ${correction}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(239,68,68,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#f87171' }]}>COMMON PITFALL</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={[styles.cardTitle, { color: '#f87171' }]}>
        {block.title || 'Frequent Misconception'}
      </Text>
      <View style={styles.mistakeItem}>
        <Text style={styles.mistakeLabel}>Misconception:</Text>
        <Text style={styles.mistakeText}>{misconception}</Text>
      </View>
      <View style={styles.mistakeItem}>
        <Text style={styles.mistakeLabel}>Why It Fails:</Text>
        <Text style={styles.mistakeText}>{why_incorrect}</Text>
      </View>
      <View style={[styles.mistakeItem, { borderLeftWidth: 2, borderLeftColor: '#34d399', paddingLeft: 8 }]}>
        <Text style={[styles.mistakeLabel, { color: '#34d399' }]}>Correct Approach:</Text>
        <Text style={[styles.mistakeText, { color: '#d1fae5' }]}>{correction}</Text>
      </View>
    </View>
  );
}

// 6. Analogy Block
function MobileAnalogyBlock({ block }: { block: LearningBlock }) {
  const { analogy, real_world_mapping } = block.payload;
  return (
    <View
      style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#a78bfa' }]}
      accessible={true}
      accessibilityLabel={`Mental Model Analogy: ${analogy}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(167,139,250,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#a78bfa' }]}>MENTAL MODEL</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={[styles.cardTitle, { color: '#c4b5fd' }]}>{block.title || 'Intuitive Analogy'}</Text>
      <Text style={styles.analogyText}>{analogy}</Text>
      {real_world_mapping && (
        <Text style={styles.mappingText}>Mapping: {real_world_mapping}</Text>
      )}
    </View>
  );
}

// 7. Summary Block
function MobileSummaryBlock({ block }: { block: LearningBlock }) {
  const keyPoints: string[] = block.payload.points || block.payload.takeaways || [];
  return (
    <View
      style={[styles.card, { backgroundColor: 'rgba(99,102,241,0.08)', borderColor: '#6366f1' }]}
      accessible={true}
      accessibilityLabel="Lesson summary and key takeaways"
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(99,102,241,0.2)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#818cf8' }]}>SYNTHESIS & REVIEW</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Chapter Summary'}</Text>
      {keyPoints.map((pt, i) => (
        <View key={i} style={styles.bulletRow}>
          <Text style={[styles.bulletIcon, { color: '#818cf8' }]}>✓</Text>
          <Text style={styles.bulletText}>{pt}</Text>
        </View>
      ))}
    </View>
  );
}

// 8. Diagram Block (SVG / Visual Schema)
function MobileDiagramBlock({ block }: { block: LearningBlock }) {
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Technical Diagram: ${block.title || 'Visual Schema'}. ${block.accessible_description || ''}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(45,212,191,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#2dd4bf' }]}>TECHNICAL DIAGRAM</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Conceptual Diagram'}</Text>
      <View style={styles.diagramBox}>
        <Text style={styles.diagramAriaText}>
          {block.accessible_description || block.payload.description || 'Visual architectural diagram'}
        </Text>
        {block.payload.legend && (
          <Text style={styles.diagramLegendText}>Legend: {block.payload.legend}</Text>
        )}
      </View>
    </View>
  );
}

// 9. Math Formula Block with Accessible Spoken Pronunciation
function MobileMathFormulaBlock({ block }: { block: LearningBlock }) {
  const { formula, variables } = block.payload;
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityRole="text"
      accessibilityLabel={`Math formula: ${block.math_aria_label || formula || block.accessible_description || 'formula'}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(251,191,36,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#fbbf24' }]}>MATHEMATICAL FORMULATION</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Formula'}</Text>
      <View style={styles.formulaBox}>
        <Text style={styles.formulaText}>{formula}</Text>
      </View>
      {block.math_aria_label && (
        <View style={styles.spokenBox}>
          <Text style={styles.spokenLabel}>Spoken English / Screen Reader:</Text>
          <Text style={styles.spokenText}>"{block.math_aria_label}"</Text>
        </View>
      )}
      {variables && (
        <View style={styles.varList}>
          <Text style={styles.varListTitle}>Variable Definitions:</Text>
          {Object.entries(variables).map(([k, v]) => (
            <Text key={k} style={styles.varItem}>
              • <Text style={styles.varKey}>{k}</Text>: {String(v)}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

// 10. Code Snippet Block
function MobileCodeSnippetBlock({ block }: { block: LearningBlock }) {
  const { code, language, output } = block.payload;
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Code snippet in ${language || 'Python'}: ${code}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(147,197,253,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#93c5fd' }]}>
            {language ? language.toUpperCase() : 'CODE'}
          </Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      {block.title && <Text style={styles.cardTitle}>{block.title}</Text>}
      <View style={styles.codeContainer}>
        <Text style={styles.codeText}>{code}</Text>
      </View>
      {output && (
        <View style={styles.codeOutputBox}>
          <Text style={styles.outputLabel}>OUTPUT</Text>
          <Text style={styles.outputText}>{output}</Text>
        </View>
      )}
    </View>
  );
}

// 11. Video Stream Block (expo-av)
function MobileVideoStreamBlock({ block }: { block: LearningBlock }) {
  const videoRef = useRef<Video>(null);
  const [status, setStatus] = useState<any>({});
  const videoUrl = block.payload.hls_url || block.payload.url || 'https://d26g573q4u3t61.cloudfront.net/demo/master.m3u8';

  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Video: ${block.title || 'Instructional Video'}. ${block.accessible_description || ''}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(236,72,153,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#f472b6' }]}>VIDEO LECTURE</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Adaptive Stream'}</Text>
      <View style={styles.videoWrapper}>
        <Video
          ref={videoRef}
          style={styles.videoPlayer}
          source={{ uri: videoUrl }}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
          isLooping={false}
          onPlaybackStatusUpdate={(s) => setStatus(() => s)}
        />
      </View>
      {block.accessible_description && (
        <Text style={styles.mediaDesc}>{block.accessible_description}</Text>
      )}
    </View>
  );
}

// 12. Audio Explanation Block (expo-av)
function MobileAudioExplanationBlock({ block }: { block: LearningBlock }) {
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState(1.0);
  const audioUrl = block.payload.url || 'https://d26g573q4u3t61.cloudfront.net/demo/audio.mp3';

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync().catch(() => {});
      }
    };
  }, [sound]);

  const togglePlay = async () => {
    try {
      if (!sound) {
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: audioUrl },
          { shouldPlay: true, rate }
        );
        newSound.setOnPlaybackStatusUpdate((status: any) => {
          if (status.isLoaded) {
            setIsPlaying(status.isPlaying);
          }
        });
        setSound(newSound);
        setIsPlaying(true);
      } else {
        if (isPlaying) {
          await sound.pauseAsync();
        } else {
          await sound.playAsync();
        }
      }
    } catch {
      // Audio playback fallback
    }
  };

  const changeRate = async (newRate: number) => {
    setRate(newRate);
    if (sound) {
      await sound.setRateAsync(newRate, true);
    }
  };

  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Audio explanation: ${block.title || 'Voice synthesis'}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(168,85,247,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#c084fc' }]}>AUDIO TUTOR</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Audio Narrative'}</Text>
      <View style={styles.audioControlsRow}>
        <Pressable
          style={[styles.audioPlayBtn, { minHeight: 44, minWidth: 44 }]}
          onPress={togglePlay}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause audio' : 'Play audio'}
        >
          <Text style={styles.audioPlayBtnText}>{isPlaying ? '❚❚ Pause' : '▶ Play'}</Text>
        </Pressable>
        <View style={styles.rateGroup}>
          {[1.0, 1.25, 1.5].map((r) => (
            <Pressable
              key={r}
              style={[
                styles.rateBtn,
                rate === r && styles.rateBtnActive,
                { minHeight: 44, minWidth: 44 },
              ]}
              onPress={() => changeRate(r)}
              accessibilityRole="button"
              accessibilityLabel={`Set playback speed ${r}x`}
            >
              <Text style={[styles.rateText, rate === r && styles.rateTextActive]}>
                {r}x
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

// 13. Interactive Transcript Block
function MobileTranscriptBlock({ block }: { block: LearningBlock }) {
  const cues: any[] = block.payload.cues || [];
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel="Interactive lesson transcript"
    >
      <View style={styles.badgeRow}>
        <View style={styles.tagIndigo}>
          <Text style={styles.tagIndigoText}>SYNCHRONIZED TRANSCRIPT</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Transcript & Timestamps'}</Text>
      <ScrollView style={styles.transcriptList} nestedScrollEnabled>
        {cues.map((cue, i) => (
          <View key={i} style={styles.cueRow}>
            <Text style={styles.cueTimestamp}>{cue.timestamp || `00:${i * 15}`}</Text>
            <Text style={styles.cueText}>{cue.text}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// 14. Formative Check-In Question Block (BKT Evaluated)
function MobileCheckInQuestionBlock({
  block,
  packId,
  topicSlug,
  onCompleted,
}: {
  block: LearningBlock;
  packId: string;
  topicSlug: string;
  onCompleted?: (res: CheckInEvaluationResult) => void;
}) {
  const { prompt, choices, explanation } = block.payload;
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number>(3);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CheckInEvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (selectedChoice === null) return;
    try {
      setSubmitting(true);
      setError(null);
      const res = await api('/api/content/interactive/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          pack_id: packId,
          topic_slug: topicSlug,
          block_id: block.id,
          answer: selectedChoice,
          confidence,
        }),
      });
      setResult(res);
      if (onCompleted) onCompleted(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit check-in evaluation.');
    } finally {
      setSubmitting(false);
    }
  };

  const choiceList: string[] = Array.isArray(choices) ? choices : [];

  return (
    <View
      style={[
        styles.card,
        {
          borderColor: result
            ? result.is_correct
              ? '#10b981'
              : '#ef4444'
            : '#6366f1',
          borderWidth: 2,
        },
      ]}
      accessible={true}
      accessibilityRole="summary"
      accessibilityLabel={`Formative Check-In Question: ${prompt}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(99,102,241,0.2)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#818cf8' }]}>
            FORMATIVE CHECK-IN (BKT GROUNDED)
          </Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>

      <Text style={styles.questionPrompt}>{prompt || block.title}</Text>

      {/* Choice Radio List with >= 44x44pt target */}
      <View style={styles.choiceGroup}>
        {choiceList.map((ch, idx) => {
          const isSelected = selectedChoice === idx;
          return (
            <Pressable
              key={idx}
              style={[
                styles.choiceItem,
                isSelected && styles.choiceItemSelected,
                { minHeight: 48 },
              ]}
              onPress={() => !result && setSelectedChoice(idx)}
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Option ${idx + 1}: ${ch}`}
            >
              <View
                style={[
                  styles.radioDot,
                  isSelected && styles.radioDotSelected,
                ]}
              />
              <Text
                style={[
                  styles.choiceText,
                  isSelected && styles.choiceTextSelected,
                ]}
              >
                {ch}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Metacognitive Confidence Selector */}
      {!result && (
        <View style={styles.confidenceSection}>
          <Text style={styles.confidenceLabel}>
            Self-Assessed Confidence: {confidence} / 5
          </Text>
          <View style={styles.confidenceRow}>
            {[1, 2, 3, 4, 5].map((lvl) => (
              <Pressable
                key={lvl}
                style={[
                  styles.confBtn,
                  confidence === lvl && styles.confBtnActive,
                  { minHeight: 44, minWidth: 44 },
                ]}
                onPress={() => setConfidence(lvl)}
                accessibilityRole="button"
                accessibilityLabel={`Confidence level ${lvl}`}
              >
                <Text
                  style={[
                    styles.confBtnText,
                    confidence === lvl && styles.confBtnTextActive,
                  ]}
                >
                  {lvl}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {error && <Text style={styles.errorText}>{error}</Text>}

      {/* Submit Button */}
      {!result ? (
        <Pressable
          style={[
            styles.submitCheckInBtn,
            (selectedChoice === null || submitting) && styles.submitBtnDisabled,
            { minHeight: 48 },
          ]}
          onPress={handleSubmit}
          disabled={selectedChoice === null || submitting}
          accessibilityRole="button"
          accessibilityLabel="Submit formative answer"
        >
          {submitting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.submitBtnText}>Submit Response & Update BKT</Text>
          )}
        </Pressable>
      ) : (
        <View
          style={[
            styles.resultBanner,
            {
              backgroundColor: result.is_correct
                ? 'rgba(16,185,129,0.15)'
                : 'rgba(239,68,68,0.15)',
              borderColor: result.is_correct ? '#10b981' : '#ef4444',
            },
          ]}
          accessible={true}
          accessibilityRole="alert"
          accessibilityLabel={
            result.is_correct
              ? `Correct. ${result.feedback}. Mastery shift: +${Math.round(result.mastery_impact * 100)}%`
              : `Incorrect. ${result.feedback}. Mastery shift: ${Math.round(result.mastery_impact * 100)}%`
          }
        >
          <Text
            style={[
              styles.resultStatus,
              { color: result.is_correct ? '#34d399' : '#f87171' },
            ]}
          >
            {result.is_correct ? '✓ Correct Understanding' : '✗ Misconception Detected'}
          </Text>
          <Text style={styles.resultFeedback}>{result.feedback}</Text>
          <Text style={styles.resultBkt}>
            BKT Posterior Shift:{' '}
            <Text style={{ fontWeight: '700' }}>
              {result.mastery_impact >= 0 ? '+' : ''}
              {Math.round(result.mastery_impact * 100)}%
            </Text>
          </Text>
        </View>
      )}
    </View>
  );
}

// 15. Sandbox Embed Block
function MobileSandboxBlock({ block }: { block: LearningBlock }) {
  return (
    <View
      style={styles.card}
      accessible={true}
      accessibilityLabel={`Interactive Sandbox: ${block.title || 'Practice Environment'}`}
    >
      <View style={styles.badgeRow}>
        <View style={[styles.tagPrimary, { backgroundColor: 'rgba(234,179,8,0.15)' }]}>
          <Text style={[styles.tagPrimaryText, { color: '#facc15' }]}>CODE SANDBOX</Text>
        </View>
        <Text style={styles.seqText}>#{block.sequence}</Text>
      </View>
      <Text style={styles.cardTitle}>{block.title || 'Interactive Python Sandbox'}</Text>
      <View style={styles.sandboxCodeCard}>
        <Text style={styles.codeText}>{block.payload.initial_code || '# Write solution here\n'}</Text>
      </View>
      <Text style={styles.sandboxHintText}>
        {block.payload.instructions || 'Review code logic or run in the desktop workspace.'}
      </Text>
    </View>
  );
}

// 16. Fallback Block
function MobileFallbackBlock({ block }: { block: LearningBlock }) {
  return (
    <View style={styles.card}>
      <Text style={styles.seqText}>#{block.sequence} · {block.block_type}</Text>
      {block.title && <Text style={styles.cardTitle}>{block.title}</Text>}
      <Text style={styles.fallbackText}>{JSON.stringify(block.payload)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#111827',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
    padding: 16,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tagPrimary: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(99,102,241,0.15)',
  },
  tagPrimaryText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#818cf8',
    letterSpacing: 0.5,
  },
  tagIndigo: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(129,140,248,0.15)',
  },
  tagIndigoText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#a5b4fc',
    letterSpacing: 0.5,
  },
  seqText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#6b7280',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 14,
    color: '#e5e7eb',
    lineHeight: 22,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  bulletIcon: {
    color: '#818cf8',
    marginRight: 8,
    fontSize: 12,
    marginTop: 2,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    color: '#d1d5db',
    lineHeight: 20,
  },
  calloutSub: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  calloutSubText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  definitionText: {
    fontSize: 14,
    color: '#f0f9ff',
    lineHeight: 22,
    fontWeight: '500',
  },
  etymologyText: {
    fontSize: 12,
    color: '#7dd3fc',
    marginTop: 6,
    fontStyle: 'italic',
  },
  problemBox: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
  },
  problemLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  problemText: {
    fontSize: 14,
    color: '#f3f4f6',
    lineHeight: 20,
  },
  stepsSection: {
    marginTop: 8,
    marginBottom: 12,
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#a5b4fc',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  stepContainer: {
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 8,
    overflow: 'hidden',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    minHeight: 44,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  stepTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#f9fafb',
  },
  stepChevron: {
    fontSize: 14,
    color: '#9ca3af',
  },
  stepBody: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  stepExplanation: {
    fontSize: 13,
    color: '#d1d5db',
    lineHeight: 18,
  },
  stepCalcBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#030712',
  },
  stepCalcText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#34d399',
  },
  revealAllBtn: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(99,102,241,0.12)',
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  revealAllBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#818cf8',
  },
  takeawayBox: {
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderLeftWidth: 3,
    borderLeftColor: '#10b981',
  },
  takeawayLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#34d399',
    letterSpacing: 0.5,
  },
  takeawayText: {
    fontSize: 13,
    color: '#e5e7eb',
    marginTop: 2,
  },
  mistakeItem: {
    marginBottom: 8,
  },
  mistakeLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fca5a5',
    marginBottom: 2,
  },
  mistakeText: {
    fontSize: 13,
    color: '#fecaca',
    lineHeight: 18,
  },
  analogyText: {
    fontSize: 14,
    color: '#e0e7ff',
    lineHeight: 22,
    fontStyle: 'italic',
  },
  mappingText: {
    fontSize: 12,
    color: '#a5b4fc',
    marginTop: 8,
  },
  diagramBox: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#0a0f1d',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  diagramAriaText: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 18,
  },
  diagramLegendText: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 6,
    fontStyle: 'italic',
  },
  formulaBox: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
    marginVertical: 8,
  },
  formulaText: {
    fontSize: 16,
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#fbbf24',
  },
  spokenBox: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(251,191,36,0.08)',
    marginBottom: 8,
  },
  spokenLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#f59e0b',
  },
  spokenText: {
    fontSize: 12,
    color: '#fde68a',
    fontStyle: 'italic',
  },
  varList: {
    marginTop: 6,
  },
  varListTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    marginBottom: 4,
  },
  varItem: {
    fontSize: 12,
    color: '#d1d5db',
    lineHeight: 16,
  },
  varKey: {
    fontWeight: '700',
    color: '#60a5fa',
  },
  codeContainer: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#93c5fd',
    lineHeight: 18,
  },
  codeOutputBox: {
    marginTop: 8,
    padding: 10,
    borderRadius: 6,
    backgroundColor: '#1e293b',
  },
  outputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  outputText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: '#a7f3d0',
    marginTop: 2,
  },
  videoWrapper: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000',
    marginBottom: 8,
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  mediaDesc: {
    fontSize: 12,
    color: '#9ca3af',
  },
  audioControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  audioPlayBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioPlayBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  rateGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  rateBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rateBtnActive: {
    backgroundColor: '#4f46e5',
  },
  rateText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  rateTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  transcriptList: {
    maxHeight: 150,
  },
  cueRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  cueTimestamp: {
    width: 60,
    fontFamily: 'monospace',
    fontSize: 11,
    color: '#818cf8',
  },
  cueText: {
    flex: 1,
    fontSize: 12,
    color: '#e5e7eb',
  },
  questionPrompt: {
    fontSize: 15,
    fontWeight: '600',
    color: '#f9fafb',
    lineHeight: 22,
    marginBottom: 14,
  },
  choiceGroup: {
    marginBottom: 14,
  },
  choiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: '#374151',
    marginBottom: 8,
  },
  choiceItemSelected: {
    backgroundColor: 'rgba(99,102,241,0.15)',
    borderColor: '#6366f1',
  },
  radioDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#6b7280',
    marginRight: 10,
  },
  radioDotSelected: {
    borderColor: '#6366f1',
    backgroundColor: '#6366f1',
  },
  choiceText: {
    flex: 1,
    fontSize: 14,
    color: '#d1d5db',
  },
  choiceTextSelected: {
    color: '#ffffff',
    fontWeight: '600',
  },
  confidenceSection: {
    marginBottom: 14,
    padding: 10,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  confidenceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
  },
  confidenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  confBtn: {
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confBtnActive: {
    backgroundColor: '#6366f1',
  },
  confBtnText: {
    fontSize: 13,
    color: '#9ca3af',
  },
  confBtnTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  errorText: {
    fontSize: 12,
    color: '#f87171',
    marginBottom: 8,
  },
  submitCheckInBtn: {
    backgroundColor: '#6366f1',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  submitBtnDisabled: {
    backgroundColor: '#374151',
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  resultBanner: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  resultStatus: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  resultFeedback: {
    fontSize: 13,
    color: '#e5e7eb',
    lineHeight: 18,
    marginBottom: 6,
  },
  resultBkt: {
    fontSize: 12,
    color: '#a5b4fc',
  },
  sandboxCodeCard: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#030712',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 8,
  },
  sandboxHintText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  fallbackText: {
    fontSize: 11,
    color: '#6b7280',
  },
});
