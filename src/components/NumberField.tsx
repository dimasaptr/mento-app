import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { fonts, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

export interface NumberFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  unit?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  testID?: string;
  keyboardType?: 'decimal-pad' | 'number-pad';
  maxLength?: number;
}

export function NumberField({
  label,
  value,
  onChangeText,
  unit,
  error,
  hint,
  placeholder,
  testID,
  keyboardType = 'decimal-pad',
  maxLength = 9,
}: NumberFieldProps) {
  const { tokens } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <AppText variant="label" style={[styles.label, { color: tokens.textPrimary }]}>
        {label}
      </AppText>
      <View
        style={[
          styles.field,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: error
              ? tokens.accentDanger
              : focused
                ? tokens.accentPrimary
                : tokens.borderSubtle,
          },
        ]}
      >
        <TextInput
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
          accessibilityHint={error ?? hint}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={tokens.textSecondary}
          selectionColor={tokens.accentPrimary}
          keyboardType={keyboardType}
          autoCorrect={false}
          maxLength={maxLength}
          testID={testID}
          style={[styles.input, { color: tokens.textPrimary }]}
        />
        {unit ? (
          <AppText style={[styles.unit, { color: tokens.textSecondary }]}>
            {unit}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText accessibilityRole="alert" style={[styles.message, { color: tokens.accentDanger }]}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText style={[styles.message, { color: tokens.textSecondary }]}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
  unit: {
    fontSize: 11,
    lineHeight: 16,
  },
  field: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: spacing.sm,
    fontFamily: fonts.bodyMedium,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  },
  message: {
    fontSize: 12,
    lineHeight: 17,
  },
});
