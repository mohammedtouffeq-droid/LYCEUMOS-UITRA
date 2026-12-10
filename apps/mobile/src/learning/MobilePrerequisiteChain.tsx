import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MobileLearningEdge, MobileLearningNode } from './types';
import { resolveMobilePrerequisites } from './graph';
import { useTheme } from '../theme/ThemeContext';

interface MobilePrerequisiteChainProps {
  targetNode: MobileLearningNode;
  allNodes: MobileLearningNode[];
  allEdges: MobileLearningEdge[];
  onRepair?: (node: MobileLearningNode) => void;
}

/**
 * Mobile step-by-step prerequisite progression view showing foundational dependencies.
 */
export function MobilePrerequisiteChain({
  targetNode,
  allNodes,
  allEdges,
  onRepair,
}: MobilePrerequisiteChainProps) {
  const { theme } = useTheme();
  const chain = resolveMobilePrerequisites(targetNode.id, allNodes, allEdges);
  const { directPrerequisites, blockingNodes } = chain;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface.default,
          borderColor: theme.colors.border.subtle,
        },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text
            style={[styles.eyebrow, { color: theme.colors.primary.base }]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.8}
          >
            Prerequisite Flow
          </Text>
          <Text
            style={[styles.title, { color: theme.colors.text.primary }]}
            allowFontScaling={true}
            maxFontSizeMultiplier={1.8}
          >
            Path to: {targetNode.title}
          </Text>
        </View>

        {blockingNodes.length > 0 ? (
          <View style={styles.alertBadge}>
            <Text style={styles.alertText}>{blockingNodes.length} Blocking</Text>
          </View>
        ) : (
          <View style={styles.readyBadge}>
            <Text style={styles.readyText}>Ready</Text>
          </View>
        )}
      </View>

      {directPrerequisites.length === 0 ? (
        <Text style={[styles.emptyText, { color: theme.colors.text.secondary }]}>
          Foundational node with no preceding prerequisites.
        </Text>
      ) : (
        directPrerequisites.map((prereq, index) => {
          const isBlocking = prereq.status === 'gap' || prereq.status === 'unseen' || (prereq.mastery ?? 0) < 55;
          return (
            <View
              key={prereq.id}
              style={[
                styles.stepRow,
                {
                  backgroundColor: isBlocking ? 'rgba(239,68,68,0.06)' : 'rgba(0,0,0,0.1)',
                  borderLeftColor: isBlocking ? '#ef4444' : '#10b981',
                },
              ]}
            >
              <View style={styles.stepInfo}>
                <Text style={[styles.stepNum, { color: theme.colors.text.muted }]}>
                  Step {index + 1}
                </Text>
                <Text
                  style={[styles.stepTitle, { color: theme.colors.text.primary }]}
                  allowFontScaling={true}
                  maxFontSizeMultiplier={1.8}
                >
                  {prereq.title}
                </Text>
                <Text style={[styles.stepMeta, { color: theme.colors.text.muted }]}>
                  Mastery: {prereq.mastery !== null && prereq.mastery !== undefined ? `${prereq.mastery}%` : 'Unseen'}
                </Text>
              </View>

              {isBlocking && onRepair && (
                <Pressable
                  style={styles.repairBtn}
                  onPress={() => onRepair(prereq)}
                  accessibilityRole="button"
                  accessibilityLabel={`Repair gap in ${prereq.title}`}
                >
                  <Text style={styles.repairText}>Repair</Text>
                </Pressable>
              )}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  alertBadge: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  alertText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '700',
  },
  readyBadge: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  readyText: {
    color: '#10b981',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 8,
    borderLeftWidth: 3,
  },
  stepInfo: {
    flex: 1,
  },
  stepNum: {
    fontSize: 10,
    fontWeight: '600',
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  stepMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  repairBtn: {
    minWidth: 64,
    minHeight: 44,
    backgroundColor: '#ef4444',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  repairText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
});
