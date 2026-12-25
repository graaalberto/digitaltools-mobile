import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react-native';
import { accessTypeLabel, formatDateLuanda } from '@shared/utils';
import { useTheme } from '@/contexts/ThemeContext';
import { fetchMySubscriptions } from '@/services/tools';
import { AccessBadge } from '@/components/AccessBadge';
import { Card, EmptyState, ErrorBanner, LoadingView, PrimaryButton } from '@/components/ui';

export default function SubscriptionsScreen() {
  const { theme } = useTheme();
  const router = useRouter();

  const subsQuery = useQuery({
    queryKey: ['my-subscriptions'],
    queryFn: fetchMySubscriptions,
  });

  if (subsQuery.isLoading && !subsQuery.data) {
    return <LoadingView message="A carregar as suas assinaturas..." />;
  }

  const subscriptions = subsQuery.data?.subscriptions ?? [];

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={subsQuery.isRefetching}
          onRefresh={() => void subsQuery.refetch()}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Consulte o histórico de permissões, validades e solicite renovações presenciais junto do administrador.
      </Text>

      {subsQuery.isError ? (
        <ErrorBanner
          message={subsQuery.error instanceof Error ? subsQuery.error.message : 'Erro ao carregar assinaturas.'}
          onRetry={() => void subsQuery.refetch()}
        />
      ) : null}

      {subscriptions.length === 0 ? (
        <EmptyState
          title="Sem assinaturas registadas"
          description="Quando o administrador ativar uma ferramenta para a sua conta, ela aparecerá aqui com as datas de validade."
          actionTitle="Contactar administrador"
          onAction={() => router.push('/support')}
        />
      ) : (
        subscriptions.map((sub) => (
          <Card key={sub.id} style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.titleWrap}>
                <Text style={[styles.toolName, { color: theme.colors.text }]}>{sub.tool_name}</Text>
                <Text style={[styles.planLabel, { color: theme.colors.textMuted }]}>
                  Plano: {accessTypeLabel(sub.access_type)}
                </Text>
              </View>
              <AccessBadge state={sub.effective_state} />
            </View>

            <View style={[styles.datesGrid, { borderTopColor: theme.colors.border }]}>
              <View style={styles.dateCol}>
                <Text style={[styles.dateLabel, { color: theme.colors.textMuted }]}>Ativação</Text>
                <Text style={[styles.dateValue, { color: theme.colors.text }]}>{formatDateLuanda(sub.starts_at)}</Text>
              </View>
              <View style={styles.dateCol}>
                <Text style={[styles.dateLabel, { color: theme.colors.textMuted }]}>Expiração</Text>
                <Text style={[styles.dateValue, { color: theme.colors.text }]}>
                  {sub.expires_at ? formatDateLuanda(sub.expires_at) : 'Permanente'}
                </Text>
              </View>
              <View style={styles.dateCol}>
                <Text style={[styles.dateLabel, { color: theme.colors.textMuted }]}>Restantes</Text>
                <Text
                  style={[
                    styles.dateValue,
                    {
                      color:
                        sub.effective_state === 'expired'
                          ? theme.colors.error
                          : sub.days_remaining !== null && sub.days_remaining <= 7
                            ? theme.colors.warning
                            : theme.colors.text,
                    },
                  ]}
                >
                  {sub.days_remaining === null ? '∞' : `${sub.days_remaining} d`}
                </Text>
              </View>
            </View>

            <PrimaryButton
              title="Solicitar renovação"
              variant={sub.effective_state === 'expired' ? 'primary' : 'outline'}
              icon={
                <MessageCircle
                  size={16}
                  color={sub.effective_state === 'expired' ? '#FFFFFF' : theme.colors.text}
                />
              }
              onPress={() => router.push({ pathname: '/support', params: { tool: sub.tool_name } })}
              style={styles.renewBtn}
            />
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 16 },
  card: { marginBottom: 14, padding: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleWrap: { flex: 1 },
  toolName: { fontSize: 16, fontWeight: '700' },
  planLabel: { fontSize: 12, marginTop: 3 },
  datesGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
    gap: 8,
  },
  dateCol: { flex: 1 },
  dateLabel: { fontSize: 11, fontWeight: '600', marginBottom: 3 },
  dateValue: { fontSize: 13, fontWeight: '700' },
  renewBtn: { marginTop: 14 },
});
