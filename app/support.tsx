import React from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Clock, Mail, MessageCircle, Phone } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { fetchSupportInfo } from '@/services/support';
import { Card, EmptyState, ErrorBanner, LoadingView, PrimaryButton } from '@/components/ui';

export default function SupportScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ tool?: string }>();
  const toolName = typeof params.tool === 'string' ? params.tool : '';

  const supportQuery = useQuery({
    queryKey: ['support-info'],
    queryFn: fetchSupportInfo,
  });

  const openUrl = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Não disponível', 'Não foi possível abrir esta aplicação no dispositivo.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o contacto.');
    }
  };

  if (supportQuery.isLoading && !supportQuery.data) {
    return <LoadingView message="A obter contactos do administrador..." />;
  }

  const info = supportQuery.data;
  const hasContacts = Boolean(info && (info.supportEmail || info.supportPhone || info.supportWhatsapp));
  const renewalMessage = toolName
    ? `Olá, sou ${user?.name ?? 'cliente'} (${user?.email ?? ''}). Gostaria de solicitar a renovação/ativação da ferramenta: ${toolName}.`
    : `Olá, sou ${user?.name ?? 'cliente'} (${user?.email ?? ''}). Preciso de apoio na plataforma DIGITAL TOOLS.`;

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
    >
      <Card style={styles.introCard}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {toolName ? 'Solicitar renovação' : 'Suporte ao cliente'}
        </Text>
        <Text style={[styles.desc, { color: theme.colors.textSecondary }]}>
          {toolName
            ? `Os pagamentos e ativações são feitos presencialmente com o administrador. Contacte para renovar "${toolName}".`
            : 'Os pagamentos e renovações de acesso são geridos diretamente com o administrador da plataforma.'}
        </Text>
      </Card>

      {supportQuery.isError ? (
        <ErrorBanner
          message={supportQuery.error instanceof Error ? supportQuery.error.message : 'Erro ao carregar contactos.'}
          onRetry={() => void supportQuery.refetch()}
        />
      ) : null}

      {info && hasContacts ? (
        <Card style={styles.contactCard}>
          {info.supportWhatsapp ? (
            <PrimaryButton
              title={`WhatsApp: ${info.supportWhatsapp}`}
              icon={<MessageCircle size={18} color="#FFFFFF" />}
              onPress={() => {
                const digits = info.supportWhatsapp.replace(/\D/g, '');
                const url = `https://wa.me/${digits}?text=${encodeURIComponent(renewalMessage)}`;
                void openUrl(url);
              }}
              style={{ backgroundColor: theme.colors.success }}
            />
          ) : null}

          {info.supportPhone ? (
            <PrimaryButton
              title={`Telefone: ${info.supportPhone}`}
              variant="outline"
              icon={<Phone size={18} color={theme.colors.primary} />}
              onPress={() => void openUrl(`tel:${info.supportPhone.replace(/\s+/g, '')}`)}
            />
          ) : null}

          {info.supportEmail ? (
            <PrimaryButton
              title={`Email: ${info.supportEmail}`}
              variant="outline"
              icon={<Mail size={18} color={theme.colors.primary} />}
              onPress={() =>
                void openUrl(
                  `mailto:${info.supportEmail}?subject=${encodeURIComponent(
                    toolName ? `Renovação — ${toolName}` : 'Suporte DIGITAL TOOLS',
                  )}&body=${encodeURIComponent(renewalMessage)}`,
                )
              }
            />
          ) : null}

          {info.supportHours ? (
            <View style={styles.hoursRow}>
              <Clock size={16} color={theme.colors.textMuted} />
              <Text style={[styles.hoursText, { color: theme.colors.textMuted }]}>
                Atendimento: {info.supportHours}
              </Text>
            </View>
          ) : null}
        </Card>
      ) : info ? (
        <EmptyState
          title="Contactos ainda não configurados"
          description="O administrador ainda não definiu os canais de suporte no servidor (settings: support_phone, support_whatsapp, support_email). Fale diretamente com o responsável presencialmente."
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32, gap: 14 },
  introCard: { padding: 18 },
  title: { fontSize: 19, fontWeight: '700' },
  desc: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  contactCard: { padding: 18, gap: 12 },
  hoursRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  hoursText: { fontSize: 12 },
});
