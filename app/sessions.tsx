import React from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Smartphone, Trash2 } from 'lucide-react-native';
import { formatDateTimeLuanda } from '@shared/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { fetchSessions, revokeSession } from '@/services/auth';
import { Card, EmptyState, ErrorBanner, LoadingView, PrimaryButton } from '@/components/ui';

export default function SessionsScreen() {
  const { theme } = useTheme();
  const { logoutAll } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery({
    queryKey: ['sessions'],
    queryFn: fetchSessions,
  });

  const revokeMutation = useMutation({
    mutationFn: revokeSession,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
    onError: (err) => {
      Alert.alert('Erro', err instanceof Error ? err.message : 'Não foi possível encerrar a sessão.');
    },
  });

  const handleRevoke = (id: string, isCurrent: boolean) => {
    if (isCurrent) {
      Alert.alert('Encerrar sessão atual', 'Para sair deste dispositivo, use "Terminar sessão" no Perfil.');
      return;
    }
    Alert.alert('Encerrar sessão', 'Este dispositivo terá de iniciar sessão novamente.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Encerrar', style: 'destructive', onPress: () => revokeMutation.mutate(id) },
    ]);
  };

  const handleLogoutAll = () => {
    Alert.alert(
      'Encerrar todas as sessões',
      'Isto irá desconectar a sua conta em todos os dispositivos Web e Mobile.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Encerrar tudo',
          style: 'destructive',
          onPress: () => {
            void logoutAll().then(() => router.replace('/login'));
          },
        },
      ],
    );
  };

  if (sessionsQuery.isLoading && !sessionsQuery.data) {
    return <LoadingView message="A carregar sessões ativas..." />;
  }

  const sessions = sessionsQuery.data?.sessions ?? [];

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={sessionsQuery.isRefetching}
          onRefresh={() => void sessionsQuery.refetch()}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Dispositivos com sessão ativa na sua conta DIGITAL TOOLS.
      </Text>

      {sessionsQuery.isError ? (
        <ErrorBanner
          message={sessionsQuery.error instanceof Error ? sessionsQuery.error.message : 'Erro ao listar sessões.'}
          onRetry={() => void sessionsQuery.refetch()}
        />
      ) : null}

      {sessions.length === 0 ? (
        <EmptyState title="Nenhuma sessão ativa" description="Não foram encontradas sessões abertas." />
      ) : (
        sessions.map((session) => (
          <Card key={session.id} style={styles.card}>
            <View style={styles.topRow}>
              <View style={[styles.iconWrap, { backgroundColor: theme.colors.primarySoft }]}>
                <Smartphone size={18} color={theme.colors.primary} />
              </View>
              <View style={styles.body}>
                <Text style={[styles.agent, { color: theme.colors.text }]} numberOfLines={2}>
                  {session.user_agent || 'Dispositivo Web / Mobile'}
                </Text>
                <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                  IP: {session.ip_address || '—'} · Criada em {formatDateTimeLuanda(session.created_at)}
                </Text>
                <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                  Expira em {formatDateTimeLuanda(session.expires_at)}
                </Text>
              </View>
            </View>
            {session.isCurrent ? (
              <View style={[styles.currentBadge, { backgroundColor: theme.colors.successSoft }]}>
                <Text style={[styles.currentText, { color: theme.colors.success }]}>Este dispositivo</Text>
              </View>
            ) : (
              <PrimaryButton
                title="Revogar sessão"
                variant="outline"
                icon={<Trash2 size={15} color={theme.colors.error} />}
                onPress={() => handleRevoke(session.id, session.isCurrent)}
                loading={revokeMutation.isPending}
                style={styles.revokeBtn}
              />
            )}
          </Card>
        ))
      )}

      {sessions.length > 0 ? (
        <PrimaryButton
          title="Encerrar todas as sessões"
          variant="danger"
          icon={<LogOut size={16} color="#FFFFFF" />}
          onPress={handleLogoutAll}
          style={styles.logoutAllBtn}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32 },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  card: { marginBottom: 12, padding: 14 },
  topRow: { flexDirection: 'row', gap: 12 },
  iconWrap: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  agent: { fontSize: 14, fontWeight: '700' },
  meta: { fontSize: 11, marginTop: 3 },
  currentBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginTop: 10 },
  currentText: { fontSize: 12, fontWeight: '600' },
  revokeBtn: { marginTop: 12, minHeight: 42 },
  logoutAllBtn: { marginTop: 10 },
});
