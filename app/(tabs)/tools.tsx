import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Lock, Search, Star } from 'lucide-react-native';
import { formatDateLuanda, formatKz, getToolGroup } from '@shared/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useFavorites } from '@/hooks/useFavorites';
import { useTheme } from '@/contexts/ThemeContext';
import { fetchMyTools } from '@/services/tools';
import { AccessBadge } from '@/components/AccessBadge';
import { ToolIcon } from '@/components/ToolIcon';
import { Card, EmptyState, ErrorBanner, LoadingView, PrimaryButton } from '@/components/ui';

type FilterTab = 'Todas' | 'Profissionais' | 'Pessoais';

export default function ToolsCatalogScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useFavorites(user?.id);
  const [filter, setFilter] = useState<FilterTab>('Todas');
  const [search, setSearch] = useState('');

  const toolsQuery = useQuery({
    queryKey: ['my-tools'],
    queryFn: fetchMyTools,
  });

  const filteredTools = useMemo(() => {
    const list = toolsQuery.data?.tools ?? [];
    const term = search.trim().toLowerCase();
    return list.filter((tool) => {
      const group = getToolGroup(tool.category);
      if (filter !== 'Todas' && group !== filter) return false;
      if (term && !tool.name.toLowerCase().includes(term) && !tool.description.toLowerCase().includes(term)) {
        return false;
      }
      return true;
    });
  }, [toolsQuery.data, filter, search]);

  if (toolsQuery.isLoading && !toolsQuery.data) {
    return <LoadingView message="A carregar catálogo de ferramentas..." />;
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={toolsQuery.isRefetching}
          onRefresh={() => void toolsQuery.refetch()}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      <View
        style={[
          styles.searchBox,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Search size={18} color={theme.colors.textMuted} />
        <TextInput
          placeholder="Pesquisar ferramenta..."
          placeholderTextColor={theme.colors.textMuted}
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: theme.colors.text }]}
        />
      </View>

      <View style={styles.filterRow}>
        {(['Todas', 'Profissionais', 'Pessoais'] as FilterTab[]).map((tab) => {
          const active = filter === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setFilter(tab)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                },
              ]}
            >
              <Text style={[styles.filterText, { color: active ? '#FFFFFF' : theme.colors.textSecondary }]}>
                {tab}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {toolsQuery.isError ? (
        <ErrorBanner
          message={toolsQuery.error instanceof Error ? toolsQuery.error.message : 'Erro ao listar ferramentas.'}
          onRetry={() => void toolsQuery.refetch()}
        />
      ) : null}

      {filteredTools.length === 0 ? (
        <EmptyState
          title="Nenhuma ferramenta encontrada"
          description="Ajuste o filtro ou a pesquisa para visualizar o catálogo."
        />
      ) : (
        filteredTools.map((tool) => {
          const group = getToolGroup(tool.category);
          const fav = isFavorite(tool.slug);
          return (
            <Card key={tool.id} style={styles.toolCard}>
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: tool.allowed ? theme.colors.primarySoft : theme.colors.surfaceElevated },
                  ]}
                >
                  <ToolIcon
                    name={tool.icon}
                    color={tool.allowed ? theme.colors.primary : theme.colors.textMuted}
                  />
                </View>
                <View style={styles.titleBlock}>
                  <Text style={[styles.toolName, { color: theme.colors.text }]}>{tool.name}</Text>
                  <Text style={[styles.categoryText, { color: theme.colors.textMuted }]}>
                    {group} · {formatKz(tool.price)}
                  </Text>
                </View>
                <Pressable
                  onPress={() => toggleFavorite(tool.slug)}
                  hitSlop={10}
                  accessibilityLabel={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                >
                  <Star
                    size={20}
                    color={fav ? theme.colors.warning : theme.colors.textMuted}
                    fill={fav ? theme.colors.warning : 'transparent'}
                  />
                </Pressable>
              </View>

              <Text style={[styles.desc, { color: theme.colors.textSecondary }]}>{tool.description}</Text>

              <View style={[styles.metaRow, { borderTopColor: theme.colors.border }]}>
                <AccessBadge state={tool.accessState} />
                <Text style={[styles.validity, { color: theme.colors.textMuted }]}>
                  {tool.expiresAt
                    ? `Validade: ${formatDateLuanda(tool.expiresAt)}`
                    : tool.allowed
                      ? 'Sem data de expiração'
                      : 'Sem acesso ativo'}
                </Text>
              </View>

              {tool.accessState === 'expired' ? (
                <Text style={[styles.hintText, { color: theme.colors.warning }]}>
                  Acesso expirado. Solicite a renovação junto do administrador.
                </Text>
              ) : null}

              <PrimaryButton
                title={tool.allowed ? 'Abrir ferramenta' : tool.accessState === 'expired' ? 'Solicitar renovação' : 'Ver estado do acesso'}
                variant={tool.allowed ? 'primary' : 'outline'}
                icon={!tool.allowed ? <Lock size={16} color={theme.colors.textSecondary} /> : undefined}
                onPress={() => {
                  if (tool.accessState === 'expired') {
                    router.push({ pathname: '/support', params: { tool: tool.name } });
                  } else {
                    router.push({ pathname: '/tools/[slug]', params: { slug: tool.slug } });
                  }
                }}
                style={styles.openBtn}
              />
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 15 },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: '600' },
  toolCard: { marginBottom: 14, padding: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: { flex: 1 },
  toolName: { fontSize: 16, fontWeight: '700' },
  categoryText: { fontSize: 12, marginTop: 2 },
  desc: { fontSize: 13, lineHeight: 19, marginTop: 12 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
  validity: { fontSize: 12, fontWeight: '500' },
  hintText: { fontSize: 12, fontWeight: '500', marginTop: 8 },
  openBtn: { marginTop: 14 },
});
