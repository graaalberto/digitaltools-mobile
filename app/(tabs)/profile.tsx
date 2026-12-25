import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  CreditCard,
  HelpCircle,
  KeyRound,
  LogOut,
  Receipt,
  Settings,
  Smartphone,
} from 'lucide-react-native';
import { formatDateTimeLuanda } from '@shared/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Card, PrimaryButton } from '@/components/ui';

function MenuRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        { borderBottomColor: theme.colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.menuIcon, { backgroundColor: theme.colors.primarySoft }]}>{icon}</View>
      <View style={styles.menuBody}>
        <Text style={[styles.menuTitle, { color: theme.colors.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.menuSub, { color: theme.colors.textMuted }]}>{subtitle}</Text> : null}
      </View>
      <ChevronRight size={18} color={theme.colors.textMuted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const { theme } = useTheme();
  const { user, sessionExpiresAt, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    Alert.alert('Terminar sessão', 'Deseja sair da sua conta neste dispositivo?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: () => {
          void logout().then(() => router.replace('/login'));
        },
      },
    ]);
  };

  if (!user) return null;

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
    >
      <Card style={styles.profileCard}>
        <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
          <Text style={styles.avatarText}>{initials || 'DT'}</Text>
        </View>
        <Text style={[styles.name, { color: theme.colors.text }]}>{user.name}</Text>
        <Text style={[styles.email, { color: theme.colors.textSecondary }]}>{user.email}</Text>
        {user.phone ? (
          <Text style={[styles.phone, { color: theme.colors.textMuted }]}>{user.phone}</Text>
        ) : null}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  user.status === 'active' ? theme.colors.successSoft : theme.colors.errorSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: user.status === 'active' ? theme.colors.success : theme.colors.error },
              ]}
            >
              Conta {user.status === 'active' ? 'ativa' : 'bloqueada'}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
              {user.role === 'admin' ? 'Administrador' : 'Cliente'}
            </Text>
          </View>
        </View>
        {sessionExpiresAt ? (
          <Text style={[styles.sessionMeta, { color: theme.colors.textMuted }]}>
            Sessão válida até {formatDateTimeLuanda(sessionExpiresAt)}
          </Text>
        ) : null}
      </Card>

      <Card style={styles.menuCard}>
        <MenuRow
          icon={<CreditCard size={18} color={theme.colors.primary} />}
          title="Minhas assinaturas"
          subtitle="Ferramentas contratadas e validades"
          onPress={() => router.push('/(tabs)/subscriptions')}
        />
        <MenuRow
          icon={<Receipt size={18} color={theme.colors.primary} />}
          title="Meus pagamentos"
          subtitle="Histórico de pagamentos presenciais"
          onPress={() => router.push('/payments')}
        />
        <MenuRow
          icon={<KeyRound size={18} color={theme.colors.primary} />}
          title="Alterar senha"
          subtitle="Atualize a sua senha de acesso"
          onPress={() => router.push('/change-password')}
        />
        <MenuRow
          icon={<Smartphone size={18} color={theme.colors.primary} />}
          title="Sessões ativas"
          subtitle="Dispositivos conectados à sua conta"
          onPress={() => router.push('/sessions')}
        />
        <MenuRow
          icon={<Settings size={18} color={theme.colors.primary} />}
          title="Configurações"
          subtitle="Tema claro, escuro e informações da app"
          onPress={() => router.push('/settings')}
        />
        <Pressable
          onPress={() => router.push('/support')}
          style={({ pressed }) => [styles.menuRowLast, { opacity: pressed ? 0.7 : 1 }]}
        >
          <View style={[styles.menuIcon, { backgroundColor: theme.colors.primarySoft }]}>
            <HelpCircle size={18} color={theme.colors.primary} />
          </View>
          <View style={styles.menuBody}>
            <Text style={[styles.menuTitle, { color: theme.colors.text }]}>Suporte e renovação</Text>
            <Text style={[styles.menuSub, { color: theme.colors.textMuted }]}>
              Contactar o administrador
            </Text>
          </View>
          <ChevronRight size={18} color={theme.colors.textMuted} />
        </Pressable>
      </Card>

      <PrimaryButton
        title="Terminar sessão"
        variant="danger"
        icon={<LogOut size={18} color="#FFFFFF" />}
        onPress={handleLogout}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32 },
  profileCard: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '800' },
  email: { fontSize: 14, marginTop: 4 },
  phone: { fontSize: 13, marginTop: 2 },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '600' },
  sessionMeta: { fontSize: 11, marginTop: 12 },
  menuCard: { padding: 0, overflow: 'hidden', marginBottom: 18 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
    borderBottomWidth: 1,
  },
  menuRowLast: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBody: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: '600' },
  menuSub: { fontSize: 12, marginTop: 2 },
});
