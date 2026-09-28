import React from 'react';
import {View, Text, Pressable, ActivityIndicator, StyleSheet} from 'react-native';
import {useTheme} from '../theme';
import {MobileStatusBadge} from './MobileStatusBadge';

// 1. Mobile Loading State
export function MobileLoadingState({label = 'Loading your learning universe…'}: {label?: string}) {
  const {theme} = useTheme();

  return (
    <View
      style={styles.center}
      accessible={true}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <ActivityIndicator size="large" color={theme.colors.text.accent} />
      <Text
        style={[styles.loadingLabel, {color: theme.colors.text.secondary}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.5}
      >
        {label}
      </Text>
    </View>
  );
}

// 2. Mobile Empty State
export function MobileEmptyState({
  title,
  description,
  actionText,
  onAction,
}: {
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.cardState,
        {backgroundColor: theme.colors.bg.surface, borderColor: theme.colors.border.subtle},
      ]}
    >
      <Text
        style={[styles.stateTitle, {color: theme.colors.text.primary}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.6}
      >
        {title}
      </Text>
      <Text
        style={[styles.stateDesc, {color: theme.colors.text.muted}]}
        allowFontScaling={true}
        maxFontSizeMultiplier={1.5}
      >
        {description}
      </Text>
      {actionText && onAction && (
        <Pressable
          onPress={onAction}
          style={[styles.actionBtn, {backgroundColor: theme.colors.text.accent}]}
          accessibilityRole="button"
          accessibilityLabel={actionText}
        >
          <Text style={styles.actionBtnText}>{actionText}</Text>
        </Pressable>
      )}
    </View>
  );
}

// 3. Mobile Error State
export function MobileErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const {theme} = useTheme();

  return (
    <View
      style={[styles.cardState, {backgroundColor: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.25)'}]}
      accessibilityRole="alert"
    >
      <Text style={styles.errorTitle}>Something needs attention</Text>
      <Text style={[styles.stateDesc, {color: theme.colors.text.secondary}]}>{message}</Text>
      {onRetry && (
        <Pressable
          onPress={onRetry}
          style={[styles.retryBtn, {borderColor: theme.colors.border.subtle}]}
          accessibilityRole="button"
          accessibilityLabel="Try again"
        >
          <Text style={{color: theme.colors.text.primary, fontWeight: '700'}}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

// 4. Mobile Locked State
export function MobileLockedState({prerequisite}: {prerequisite: string}) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.lockedRow,
        {backgroundColor: theme.colors.bg.surface, borderColor: theme.colors.border.subtle},
      ]}
    >
      <View style={{flex: 1}}>
        <Text style={[styles.stateTitle, {color: theme.colors.text.primary, fontSize: 14}]}>Module Locked</Text>
        <Text style={[styles.stateDesc, {color: theme.colors.text.muted, fontSize: 12}]}>
          Requires {prerequisite}
        </Text>
      </View>
      <MobileStatusBadge intent="neutral" label="Locked" />
    </View>
  );
}

// 5. Mobile Future State
export function MobileFutureState({title, description}: {title: string; description: string}) {
  const {theme} = useTheme();

  return (
    <View
      style={[
        styles.cardState,
        {backgroundColor: 'rgba(168,85,247,0.06)', borderColor: 'rgba(168,85,247,0.25)'},
      ]}
    >
      <Text style={{color: '#c084fc', fontSize: 15, fontWeight: '800', marginBottom: 4}}>
        {title}
      </Text>
      <Text style={[styles.stateDesc, {color: theme.colors.text.secondary}]}>{description}</Text>
      <View style={{marginTop: 8}}>
        <MobileStatusBadge intent="future" label="Future Capability" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLabel: {
    fontSize: 13,
    marginTop: 12,
  },
  cardState: {
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    textAlign: 'center',
    marginVertical: 12,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  stateDesc: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 12,
  },
  actionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  actionBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  errorTitle: {
    color: '#f87171',
    fontWeight: '800',
    fontSize: 15,
    marginBottom: 4,
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginVertical: 6,
  },
});
