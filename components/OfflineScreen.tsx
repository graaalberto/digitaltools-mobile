import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';

interface OfflineScreenProps {
  onRetry: () => void;
  checking?: boolean;
}

export function OfflineScreen({ onRetry, checking = false }: OfflineScreenProps) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.colors.errorSoft }]}>
        <WifiOff size={32} color={theme.colors.error} />
      </View>
      <Text style={[styles.title, { color: theme.colors.text }]}>Sem ligação à internet</Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Para garantir a segurança e validar as suas permissões em tempo real, o DIGITAL TOOLS requer ligação ativa ao
        servidor.
      </Text>
      <Pressable
        onPress={onRetry}
        disabled={checking}
        style={[styles.button, { backgroundColor: theme.colors.primary, opacity: checking ? 0.7 : 1 }]}
      >
        {checking ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.buttonText}>Tentar novamente</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
    minWidth: 180,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
});
