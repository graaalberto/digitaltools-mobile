import React, { useMemo } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  HelpCircle,
  Star,
  Wrench,
} from 'lucide-react-native';
import { formatDateLuanda } from '@shared/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useTheme } from '@/contexts/ThemeContext';
import { fetchOverview } from '@/services/tools';
import { AccessBadge } from '@/components/AccessBadge';
import { ToolIcon } from '@/components/ToolIcon';
import { Card, EmptyState, ErrorBanner, LoadingView } from '@/components/ui';

function getGreetingLuanda(serverIso?: string): string {
  const date = serverIso ? new Date(serverIso) : new Date();
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Luanda',
    hour: '2-digit',
    hour12: false,
  }).format(date);
  const hour = Number(hourStr);
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function DashboardScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { favorites } = useFavorites(user?.id);

  const overviewQuery = useQuery({
    queryKey: ['overview'],
    queryFn: fetchOverview,
  });

  const data = overviewQuery.data;
  const firstName = (data?.user.name || user?.name || '').split(' ')[0] || 'Cliente';

  const expiringSoon = useMemo(() => {
    if (!data) return [];
    return data.tools
      .filter((t) => t.allowed && t.daysRemaining !== null && t.daysRemaining <= 7)
      .sort((a, b) => (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999));
  }, [data]);

  const favoriteTools = useMemo(() => {
    if (!data) return [];
    return data.tools.filter((t) => favorites.includes(t.slug));
  }, [data, favorites]);

  if (overviewQuery.isLoading && !data) {
    return <LoadingView message="A carregar o seu painel..." />;
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={overviewQuery.isRefetching}
            onRefresh={() => void overviewQuery.refetch()}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={[styles.greeting, { color: theme.colors.textSecondary }]}>
              {getGreetingLuanda(data?.serverTime)},
            </Text>
            <Text style={[styles.userName, { color: theme.colors.text }]} numberOfLines={1}>
              {firstName}
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/support')}
            style={[styles.helpBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            accessibilityLabel="Suporte"
          >
            <HelpCircle size={20} color={theme.colors.primary} />
          </Pressable>
        </View>

        {overviewQuery.isError ? (
          <ErrorBanner
            message={
              overviewQuery.error instanceof Error
                ? overviewQuery.error.message
                : 'Não foi possível carregar os dados.'
            }
            onRetry={() => void overviewQuery.refetch()}
          />
        ) : null}

        {data ? (
          <>
            <View style={styles.statsGrid}>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Wrench size={18} color={theme.colors.primary} />
                </View>
                <Text style={[styles.statValue, { color: theme.colors.text }]}>{data.summary.totalTools}</Text>
                <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Disponíveis</Text>
              </Card>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: theme.colors.successSoft }]}>
                  <CheckCircle2 size={18} color={theme.colors.success} />
                </View>
                <Text style={[styles.statValue, { color: theme.colors.text }]}>{data.summary.activeTools}</Text>
                <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>Ativas</Text>
              </Card>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: theme.colors.warningSoft }]}>
                  <CalendarClock size={18} color={theme.colors.warning} />
                </View>
                <Text style={[styles.statValue, { color: theme.colors.text }]}>{expiringSoon.length}</Text>
                <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>A expirar</Text>
              </Card>
            </View>

            <View style={styles.quickGrid}>
              <Pressable
                onPress={() => router.push('/(tabs)/tools')}
                style={[styles.quickCard, { backgroundColor: theme.colors.primary }]}
              >
                <Wrench size={20} color="#FFFFFF" />
                <Text style={styles.quickTitleLight}>Minhas ferramentas</Text>
                <Text style={styles.quickSubLight}>Abrir e gerir acessos</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/subscriptions')}
                style={[
                  styles.quickCard,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1 },
                ]}
              >
                <CreditCard size={20} color={theme.colors.primary} />
                <Text style={[styles.quickTitleDark, { color: theme.colors.text }]}>Minhas assinaturas</Text>
                <Text style={[styles.quickSubDark, { color: theme.colors.textMuted }]}>
                  {data.summary.pendingPayments > 0
                    ? `${data.summary.pendingPayments} pagamento(s) pendente(s)`
                    : 'Datas e renovações'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Próximos vencimentos</Text>
                <Pressable onPress={() => router.push('/(tabs)/subscriptions')}>
                  <Text style={[styles.sectionLink, { color: theme.colors.primary }]}>Ver tudo</Text>
                </Pressable>
              </View>
              {expiringSoon.length === 0 ? (
                <Card>
                  <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                    Nenhum acesso ativo expira nos próximos 7 dias.
                  </Text>
                </Card>
              ) : (
                expiringSoon.map((tool) => (
                  <Pressable
                    key={tool.id}
                    onPress={() => router.push({ pathname: '/tools/[slug]', params: { slug: tool.slug } })}
                  >
                    <Card style={styles.listCard}>
                      <View style={[styles.toolIconWrap, { backgroundColor: theme.colors.warningSoft }]}>
                        <ToolIcon name={tool.icon} color={theme.colors.warning} />
                      </View>
                      <View style={styles.listBody}>
                        <Text style={[styles.listTitle, { color: theme.colors.text }]}>{tool.name}</Text>
                        <Text style={[styles.listSub, { color: theme.colors.textMuted }]}>
                          Expira em {tool.daysRemaining} dia(s) · {formatDateLuanda(tool.expiresAt)}
                        </Text>
                      </View>
                      <ArrowRight size={18} color={theme.colors.textMuted} />
                    </Card>
                  </Pressable>
                ))
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.favHeading}>
                  <Star size={16} color={theme.colors.warning} />
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Ferramentas favoritas</Text>
                </View>
              </View>
              {favoriteTools.length === 0 ? (
                <EmptyState
                  title="Sem favoritas selecionadas"
                  description="Marque a estrela nas ferramentas no catálogo para acesso rápido aqui no início."
                  actionTitle="Explorar ferramentas"
                  onAction={() => router.push('/(tabs)/tools')}
                />
              ) : (
                favoriteTools.map((tool) => (
                  <Pressable
                    key={tool.id}
                    onPress={() => router.push({ pathname: '/tools/[slug]', params: { slug: tool.slug } })}
                  >
                    <Card style={styles.listCard}>
                      <View style={[styles.toolIconWrap, { backgroundColor: theme.colors.primarySoft }]}>
                        <ToolIcon name={tool.icon} color={theme.colors.primary} />
                      </View>
                      <View style={styles.listBody}>
                        <Text style={[styles.listTitle, { color: theme.colors.text }]}>{tool.name}</Text>
                        <View style={styles.badgeRow}>
                          <AccessBadge state={tool.accessState} />
                        </View>
                      </View>
                      <ArrowRight size={18} color={theme.colors.textMuted} />
                    </Card>
                  </Pressable>
                ))
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Acesso rápido</Text>
                <Pressable onPress={() => router.push('/(tabs)/tools')}>
                  <Text style={[styles.sectionLink, { color: theme.colors.primary }]}>Catálogo</Text>
                </Pressable>
              </View>
              {data.tools.slice(0, 4).map((tool) => (
                <Pressable
                  key={tool.id}
                  onPress={() => router.push({ pathname: '/tools/[slug]', params: { slug: tool.slug } })}
                >
                  <Card style={styles.listCard}>
                    <View
                      style={[
                        styles.toolIconWrap,
                        { backgroundColor: tool.allowed ? theme.colors.primarySoft : theme.colors.surfaceElevated },
                      ]}
                    >
                      <ToolIcon
                        name={tool.icon}
                        color={tool.allowed ? theme.colors.primary : theme.colors.textMuted}
                      />
                    </View>
                    <View style={styles.listBody}>
                      <Text style={[styles.listTitle, { color: theme.colors.text }]}>{tool.name}</Text>
                      <Text style={[styles.listSub, { color: theme.colors.textMuted }]} numberOfLines={1}>
                        {tool.expiresAt ? `Validade: ${formatDateLuanda(tool.expiresAt)}` : tool.accessState === 'active' ? 'Acesso permanente' : tool.category}
                      </Text>
                    </View>
                    <AccessBadge state={tool.accessState} />
                  </Card>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerText: { flex: 1, marginRight: 12 },
  greeting: { fontSize: 14, fontWeight: '500' },
  userName: { fontSize: 26, fontWeight: '800', marginTop: 2 },
  helpBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    padding: 12,
    alignItems: 'flex-start',
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 22,
  },
  quickCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  quickTitleLight: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 4 },
  quickSubLight: { color: 'rgba(255,255,255,0.82)', fontSize: 12 },
  quickTitleDark: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  quickSubDark: { fontSize: 12 },
  section: { marginBottom: 22 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  favHeading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionLink: { fontSize: 13, fontWeight: '600' },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    padding: 14,
  },
  toolIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listBody: { flex: 1 },
  listTitle: { fontSize: 15, fontWeight: '700' },
  listSub: { fontSize: 12, marginTop: 3 },
  badgeRow: { marginTop: 6 },
  infoText: { fontSize: 13, lineHeight: 19 },
});
