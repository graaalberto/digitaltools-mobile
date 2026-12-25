import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { formatDateLuanda } from '@shared/utils';
import { useTheme } from '@/contexts/ThemeContext';
import { checkToolAccess } from '@/services/tools';
import { AccessBlockedCard } from '@/components/AccessBlockedCard';
import { AccessBadge } from '@/components/AccessBadge';
import { Card, ErrorBanner, LoadingView } from '@/components/ui';
import { ProductionCalculatorMobile } from '@/components/tools/ProductionCalculatorMobile';
import { ShiftCalculatorMobile } from '@/components/tools/ShiftCalculatorMobile';
import { PersonalFinanceMobile } from '@/components/tools/PersonalFinanceMobile';
import { DocumentGeneratorMobile } from '@/components/tools/DocumentGeneratorMobile';

export default function ToolDetailScreen() {
  const { theme } = useTheme();
  const params = useLocalSearchParams<{ slug?: string }>();
  const slug = typeof params.slug === 'string' ? params.slug : '';

  const accessQuery = useQuery({
    queryKey: ['tool-access', slug],
    queryFn: () => checkToolAccess(slug),
    enabled: Boolean(slug),
    staleTime: 0, // Sempre revalidar no servidor ao abrir a ferramenta.
  });

  const data = accessQuery.data;
  const toolTitle = data?.tool.name || 'Ferramenta';

  if (accessQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'A verificar permissão...' }} />
        <LoadingView message="A validar acesso no servidor..." />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: toolTitle }} />
      <ScrollView
        style={[styles.screen, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={accessQuery.isRefetching}
            onRefresh={() => void accessQuery.refetch()}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {accessQuery.isError ? (
          <ErrorBanner
            message={
              accessQuery.error instanceof Error
                ? accessQuery.error.message
                : 'Não foi possível validar o acesso.'
            }
            onRetry={() => void accessQuery.refetch()}
          />
        ) : null}

        {data && !data.allowed ? (
          <AccessBlockedCard
            toolName={data.tool.name || slug}
            state={data.accessState}
            message={data.message}
            expiresAt={data.grant?.expires_at ?? null}
          />
        ) : null}

        {data && data.allowed ? (
          <>
            <Card style={styles.metaBar}>
              <View style={styles.metaLeft}>
                <AccessBadge state={data.accessState} />
                <Text style={[styles.metaText, { color: theme.colors.textMuted }]}>
                  {data.grant?.expires_at
                    ? `Válido até ${formatDateLuanda(data.grant.expires_at)}`
                    : 'Acesso permanente'}
                </Text>
              </View>
            </Card>

            {slug === 'calculadora-producao' ? (
              <ProductionCalculatorMobile />
            ) : slug === 'calculadora-turnos' ? (
              <ShiftCalculatorMobile />
            ) : slug === 'gestor-financeiro' ? (
              <PersonalFinanceMobile />
            ) : slug === 'gerador-documentos' ? (
              <DocumentGeneratorMobile />
            ) : (
              <Card>
                <Text style={[styles.unsupported, { color: theme.colors.textSecondary }]}>
                  Esta ferramenta ainda não possui interface mobile dedicada.
                </Text>
              </Card>
            )}
          </>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 36 },
  metaBar: { padding: 12, marginBottom: 14 },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaText: { fontSize: 12, fontWeight: '500' },
  unsupported: { fontSize: 14, lineHeight: 20, textAlign: 'center', paddingVertical: 12 },
});
