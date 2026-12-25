import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';
import { formatDateLuanda } from '@shared/utils';
import { AccessBadge } from '@/components/AccessBadge';
import { useTheme } from '@/contexts/ThemeContext';
import type { EffectiveAccessState } from '@/types';

interface AccessBlockedCardProps {
  toolName: string;
  state: EffectiveAccessState;
  message?: string | null;
  expiresAt?: string | null;
}

export function AccessBlockedCard({ toolName, state, message, expiresAt }: AccessBlockedCardProps) {
  const { theme } = useTheme();
  const router = useRouter();

  const defaultMessage =
    state === 'expired'
      ? 'O seu acesso a esta ferramenta expirou. Solicite a renovação ao administrador.'
      : state === 'revoked'
        ? 'O seu acesso foi revogado pelo administrador.'
        : state === 'not_started'
          ? 'O seu acesso ainda não entrou em vigor.'
          : state === 'tool_inactive'
            ? 'Esta ferramenta encontra-se temporariamente desativada.'
            : 'Não possui permissão ativa para utilizar esta ferramenta.';

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.errorSoft }]}>
        <Lock size={28} color={theme.colors.error} />
      </View>
      <Text style={[styles.title, { color: theme.colors.text }]}>{toolName}</Text>
      <View style={styles.badgeWrap}>
        <AccessBadge state={state} />
      </View>
      <Text style={[styles.message, { color: theme.colors.textSecondary }]}>{message || defaultMessage}</Text>
      {expiresAt ? (
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          Validade registada: {formatDateLuanda(expiresAt)}
        </Text>
      ) : null}
      <Pressable
        onPress={() => router.push({ pathname: '/support', params: { tool: toolName } })}
        style={[styles.primaryBtn, { backgroundColor: theme.colors.primary }]}
      >
        <Text style={styles.primaryBtnText}>Solicitar renovação</Text>
      </Pressable>
      <Pressable
        onPress={() => router.back()}
        style={[styles.secondaryBtn, { borderColor: theme.colors.border }]}
      >
        <Text style={[styles.secondaryBtnText, { color: theme.colors.textSecondary }]}>Voltar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  iconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  badgeWrap: {
    marginTop: 10,
    marginBottom: 12,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 8,
  },
  meta: {
    fontSize: 12,
    marginBottom: 18,
  },
  primaryBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
  secondaryBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryBtnText: {
    fontWeight: '600',
    fontSize: 14,
  },
});
