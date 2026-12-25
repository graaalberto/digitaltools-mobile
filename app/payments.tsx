import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  accessTypeLabel,
  formatDateLuanda,
  formatKz,
  paymentMethodLabel,
  paymentStatusLabel,
} from '@shared/utils';
import { useTheme } from '@/contexts/ThemeContext';
import { fetchMyPayments } from '@/services/tools';
import { Card, EmptyState, ErrorBanner, LoadingView } from '@/components/ui';

export default function PaymentsScreen() {
  const { theme } = useTheme();
  const paymentsQuery = useQuery({
    queryKey: ['my-payments'],
    queryFn: fetchMyPayments,
  });

  if (paymentsQuery.isLoading && !paymentsQuery.data) {
    return <LoadingView message="A carregar histórico de pagamentos..." />;
  }

  const payments = paymentsQuery.data?.payments ?? [];

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={paymentsQuery.isRefetching}
          onRefresh={() => void paymentsQuery.refetch()}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Registos dos seus pagamentos presenciais confirmados ou pendentes (Kwanza).
      </Text>

      {paymentsQuery.isError ? (
        <ErrorBanner
          message={paymentsQuery.error instanceof Error ? paymentsQuery.error.message : 'Erro ao listar pagamentos.'}
          onRetry={() => void paymentsQuery.refetch()}
        />
      ) : null}

      {payments.length === 0 ? (
        <EmptyState
          title="Sem pagamentos registados"
          description="Os pagamentos presenciais efetuados junto do administrador aparecerão aqui."
        />
      ) : (
        payments.map((pay) => {
          const bg =
            pay.status === 'confirmed'
              ? theme.colors.successSoft
              : pay.status === 'cancelled'
                ? theme.colors.errorSoft
                : theme.colors.warningSoft;
          const fg =
            pay.status === 'confirmed'
              ? theme.colors.success
              : pay.status === 'cancelled'
                ? theme.colors.error
                : theme.colors.warning;

          return (
            <Card key={pay.id} style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.body}>
                  <Text style={[styles.toolName, { color: theme.colors.text }]}>{pay.tool_name}</Text>
                  <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                    {paymentMethodLabel(pay.method)} · Plano {accessTypeLabel(pay.access_type)}
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: bg }]}>
                  <Text style={[styles.badgeText, { color: fg }]}>{paymentStatusLabel(pay.status)}</Text>
                </View>
              </View>
              <View style={[styles.bottomRow, { borderTopColor: theme.colors.border }]}>
                <Text style={[styles.dateText, { color: theme.colors.textSecondary }]}>
                  {formatDateLuanda(pay.payment_date)}
                </Text>
                <Text style={[styles.amountText, { color: theme.colors.text }]}>{formatKz(pay.amount)}</Text>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  card: { marginBottom: 12, padding: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  body: { flex: 1 },
  toolName: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 3 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  dateText: { fontSize: 12, fontWeight: '500' },
  amountText: { fontSize: 16, fontWeight: '800' },
});
