import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Check, Moon, Smartphone, Sun } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { getApiBaseUrl } from '@/services/api';
import { Card } from '@/components/ui';
import type { ThemePreference } from '@/utils/theme';

const OPTIONS: Array<{ id: ThemePreference; label: string; desc: string }> = [
  { id: 'system', label: 'Automático (Sistema)', desc: 'Acompanha a aparência do telemóvel.' },
  { id: 'light', label: 'Modo claro', desc: 'Fundo claro e elevado contraste.' },
  { id: 'dark', label: 'Modo escuro', desc: 'Confortável em ambientes com pouca luz.' },
];

export default function SettingsScreen() {
  const { theme, preference, setPreference } = useTheme();
  const apiUrl = getApiBaseUrl();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
    >
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Aparência</Text>
      <Card style={styles.card}>
        {OPTIONS.map((opt, idx) => {
          const selected = preference === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => setPreference(opt.id)}
              style={[
                styles.row,
                idx < OPTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
              ]}
            >
              <View style={[styles.iconWrap, { backgroundColor: theme.colors.primarySoft }]}>
                {opt.id === 'light' ? (
                  <Sun size={18} color={theme.colors.primary} />
                ) : opt.id === 'dark' ? (
                  <Moon size={18} color={theme.colors.primary} />
                ) : (
                  <Smartphone size={18} color={theme.colors.primary} />
                )}
              </View>
              <View style={styles.body}>
                <Text style={[styles.title, { color: theme.colors.text }]}>{opt.label}</Text>
                <Text style={[styles.sub, { color: theme.colors.textMuted }]}>{opt.desc}</Text>
              </View>
              {selected ? <Check size={18} color={theme.colors.primary} /> : null}
            </Pressable>
          );
        })}
      </Card>

      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Sobre a aplicação</Text>
      <Card style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Aplicação</Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>DIGITAL TOOLS Mobile</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Versão</Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>
            {Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Moeda</Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>Kwanza (Kz · AOA)</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Fuso horário</Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]}>Africa/Luanda</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={[styles.infoLabel, { color: theme.colors.textMuted }]}>Servidor API</Text>
          <Text style={[styles.infoValue, { color: theme.colors.text }]} numberOfLines={1}>
            {apiUrl ? apiUrl.replace(/^https?:\/\//, '') : 'Não configurado'}
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8, marginTop: 4 },
  card: { padding: 0, overflow: 'hidden', marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  iconWrap: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  infoCard: { padding: 16, gap: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
