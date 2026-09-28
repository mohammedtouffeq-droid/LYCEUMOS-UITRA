/**
 * Lyceum — Universal Learning OS
 * AccessibleFormField Component (React Native)
 * Phase 1 / Task 1.2
 *
 * Form field accessibility wrapper providing label, description, and error alert associations.
 */

import React, {type ReactNode} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {scalableTextProps} from './accessibilityHelpers';

export interface AccessibleFormFieldProps {
  label: string;
  description?: string;
  error?: string;
  isRequired?: boolean;
  children: ReactNode;
  containerStyle?: object;
}

export function AccessibleFormField({
  label,
  description,
  error,
  isRequired = false,
  children,
  containerStyle,
}: AccessibleFormFieldProps) {
  return (
    <View style={[s.container, containerStyle]}>
      <Text style={s.label} {...scalableTextProps}>
        {label}
        {isRequired && <Text style={s.required} accessibilityLabel="required">*</Text>}
      </Text>

      {description ? (
        <Text style={s.description} {...scalableTextProps}>
          {description}
        </Text>
      ) : null}

      <View style={s.inputContainer}>{children}</View>

      {error ? (
        <Text
          style={s.error}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          {...scalableTextProps}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a202c',
    marginBottom: 4,
  },
  required: {
    color: '#e53e3e',
    marginLeft: 3,
  },
  description: {
    fontSize: 12,
    color: '#718096',
    marginBottom: 6,
  },
  inputContainer: {
    marginVertical: 2,
  },
  error: {
    fontSize: 12,
    color: '#e53e3e',
    fontWeight: '600',
    marginTop: 4,
  },
});

export default AccessibleFormField;
