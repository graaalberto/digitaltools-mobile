import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { accessStateLabel } from '@shared/utils';
import { useTheme } from '@/contexts/ThemeContext';
import type { EffectiveAccessState } from '@/types';

interface AccessBadgeProps {
  state: EffectiveAccessState;
}

export function AccessBadge({ state }: AccessBadgeProps) {
  const { theme } = useTheme();

  let bg = theme.colors.surfaceElevated;
  let fg = theme.colors.textSecondary;

  if (state === 'active') {
    bg = theme.colors.successSoft;
    fg = theme.colors.success;
  } else if (state === 'expired' || state === 'not_started') {
    bg = theme.colors.warningSoft;
    fg = theme.colors.warning;
  } else if (state === 'revoked' || state === 'blocked') {
    bg = theme.colors.errorSoft;
    fg = theme.colors.error;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>{accessStateLabel(state)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
