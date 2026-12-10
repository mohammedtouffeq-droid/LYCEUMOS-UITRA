import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MobileLearningEdge, MobileLearningNode } from './types';
import { resolveMobilePrerequisites } from './graph';
import { useTheme } from '../theme/ThemeContext';

interface MobileSemanticLearningGraphProps {
  nodes: MobileLearningNode[];
  edges: MobileLearningEdge[];
  onSelectNode?: (node: MobileLearningNode) => void;
  selectedNodeId?: string | null;
}

/**
 * Accessible React Native tree/outline view for learning dependencies.
 * Guarantees minimum 44x44 pt touch targets and accessibility traits.
 */
export function MobileSemanticLearningGraph({
  nodes,
  edges,
  onSelectNode,
  selectedNodeId,
}: MobileSemanticLearningGraphProps) {
  const { theme } = useTheme();
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  const toggleExpand = (nodeId: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'mastered':
        return '#10b981';
      case 'gap':
        return '#ef4444';
      case 'developing':
        return '#f59e0b';
      default:
        return '#94a3b8';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text
          style={[styles.headerTitle, { color: theme.colors.text.secondary }]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.8}
          accessibilityRole="header"
        >
          Learning Dependency Map ({nodes.length} nodes)
        </Text>
      </View>

      {nodes.map((node) => {
        const isSelected = selectedNodeId === node.id;
        const isExpanded = expandedNodes.has(node.id);
        const prereqs = resolveMobilePrerequisites(node.id, nodes, edges);
        const hasPrereqs = prereqs.directPrerequisites.length > 0;

        return (
          <View
            key={node.id}
            style={[
              styles.nodeCard,
              {
                backgroundColor: theme.colors.surface.default,
                borderColor: isSelected ? theme.colors.primary.base : theme.colors.border.subtle,
              },
            ]}
          >
            <Pressable
              style={styles.nodeTouchable}
              onPress={() => onSelectNode?.(node)}
              accessibilityRole="button"
              accessibilityLabel={`${node.title}, ${node.status}, mastery ${node.mastery ?? 'unseen'}`}
              accessibilityHint="Selects this learning node"
            >
              <View style={styles.nodeHeader}>
                <View style={styles.leftCol}>
                  <View
                    style={[styles.statusDot, { backgroundColor: getStatusColor(node.status) }]}
                    accessibilityElementsHidden={true}
                  />
                  <View>
                    <Text
                      style={[styles.nodeTitle, { color: theme.colors.text.primary }]}
                      allowFontScaling={true}
                      maxFontSizeMultiplier={1.8}
                    >
                      {node.title}
                    </Text>
                    <Text
                      style={[styles.nodeMeta, { color: theme.colors.text.muted }]}
                      allowFontScaling={true}
                      maxFontSizeMultiplier={1.8}
                    >
                      {node.subject || node.domain} · {node.kind}
                    </Text>
                  </View>
                </View>

                <View style={styles.rightCol}>
                  <Text
                    style={[styles.masteryText, { color: getStatusColor(node.status) }]}
                    allowFontScaling={true}
                    maxFontSizeMultiplier={1.8}
                  >
                    {node.mastery !== null && node.mastery !== undefined ? `${node.mastery}%` : '—'}
                  </Text>
                  {hasPrereqs && (
                    <Pressable
                      style={styles.expandButton}
                      onPress={() => toggleExpand(node.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`${isExpanded ? 'Collapse' : 'Expand'} prerequisites`}
                    >
                      <Text style={[styles.expandText, { color: theme.colors.primary.base }]}>
                        {isExpanded ? '▲' : '▼'}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </Pressable>

            {isExpanded && hasPrereqs && (
              <View style={[styles.prereqList, { borderLeftColor: theme.colors.border.subtle }]}>
                {prereqs.directPrerequisites.map((prereq) => (
                  <View key={prereq.id} style={styles.prereqItem}>
                    <Text
                      style={[styles.prereqTitle, { color: theme.colors.text.secondary }]}
                      allowFontScaling={true}
                      maxFontSizeMultiplier={1.8}
                    >
                      ↳ {prereq.title}
                    </Text>
                    <Text
                      style={[styles.prereqStatus, { color: getStatusColor(prereq.status) }]}
                      allowFontScaling={true}
                      maxFontSizeMultiplier={1.8}
                    >
                      {prereq.mastery !== null && prereq.mastery !== undefined ? `${prereq.mastery}%` : 'Unseen'}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  header: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nodeCard: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  nodeTouchable: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  nodeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  nodeTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  nodeMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  masteryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  expandButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandText: {
    fontSize: 12,
    fontWeight: '700',
  },
  prereqList: {
    borderLeftWidth: 2,
    marginLeft: 20,
    marginBottom: 8,
    paddingLeft: 8,
    gap: 4,
  },
  prereqItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  prereqTitle: {
    fontSize: 12,
  },
  prereqStatus: {
    fontSize: 12,
    fontWeight: '600',
  },
});
