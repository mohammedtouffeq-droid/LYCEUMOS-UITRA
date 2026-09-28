import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MobileLearningNode } from './types';
import { MobileStatusBadge } from '../experience/MobileStatusBadge';
import { useTheme } from '../theme/ThemeContext';

interface MobileLearningNodeCardProps {
  node: MobileLearningNode;
  prerequisiteCount?: number;
  blockingCount?: number;
  onPress?: () => void;
}

/**
 * Mobile touch card for displaying a learning node in lists and curricula.
 */
export function MobileLearningNodeCard({
  node,
  prerequisiteCount = 0,
  blockingCount = 0,
  onPress,
}: MobileLearningNodeCardProps) {
  const { theme } = useTheme();

  const getBadgeStatus = (status: string) => {
    switch (status) {
      case 'mastered':
        return 'complete';
      case 'developing':
        return 'in_progress';
      case 'gap':
        return 'active';
      default:
        return 'future';
    }
  };

  return (
    <Pressable
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.borderSubtle,
        },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${node.title}, ${node.status}, mastery ${node.mastery ?? 'unattempted'}`}
      accessibilityHint="Opens node details"
    >
      <View style={styles.topRow}>
        <Text
          style={[styles.eyebrow, { color: theme.colors.primary }]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.8}
        >
          {node.domain} · {node.kind}
        </Text>
        <MobileStatusBadge status={getBadgeStatus(node.status)} label={node.status} />
      </View>

      <Text
        style={[styles.title, { color: theme.colors.textPrimary }]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.8}
      >
        {node.title}
      </Text>

      {node.description && (
        <Text
          style={[styles.description, { color: theme.colors.textSecondary }]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.8}
          numberOfLines={2}
        >
          {node.description}
        </Text>
      )}

      <View style={[styles.bottomRow, { borderTopColor: 'rgba(255,255,255,0.06)' }]}>
        <Text
          style={[styles.metaText, { color: theme.colors.textTertiary }]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.8}
        >
          {prerequisiteCount > 0 ? `${prerequisiteCount} prereqs` : 'Foundation'}
          {blockingCount > 0 && ` (${blockingCount} blocking)`}
        </Text>
        <Text
          style={[styles.masteryText, { color: theme.colors.textPrimary }]}
          allowFontScaling={true}
          maxFontSizeMultiplier={1.8}
        >
          {node.mastery !== null && node.mastery !== undefined ? `${node.mastery}%` : 'Unattempted'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 8,
    minHeight: 44,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
  },
  masteryText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
