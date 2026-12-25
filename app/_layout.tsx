import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { NetworkProvider, useNetwork } from '@/contexts/NetworkContext';
import { ThemeProvider, useTheme } from '@/contexts/ThemeContext';
import { LoadingView } from '@/components/ui';
import { OfflineScreen } from '@/components/OfflineScreen';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});

function RootNavigator() {
  const { theme } = useTheme();
  const { user, isLoading } = useAuth();
  const { isConnected, isChecking, checkConnection } = useNetwork();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const inLogin = segments[0] === 'login';
    if (!user && !inLogin) {
      router.replace('/login');
    } else if (user && (inLogin || segments[0] == null)) {
      router.replace('/(tabs)');
    }
  }, [user, isLoading, segments, router]);

  if (isLoading) {
    return (
      <>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <LoadingView message="A verificar sessão..." />
      </>
    );
  }

  // Não permite utilização de ferramentas pagas offline sem validação do servidor.
  if (!isConnected && user) {
    return (
      <>
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <OfflineScreen onRetry={() => void checkConnection()} checking={isChecking} />
      </>
    );
  }

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: theme.colors.background },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="tools/[slug]" options={{ title: 'Ferramenta' }} />
        <Stack.Screen name="change-password" options={{ title: 'Alterar senha' }} />
        <Stack.Screen name="settings" options={{ title: 'Configurações' }} />
        <Stack.Screen name="sessions" options={{ title: 'Sessões ativas' }} />
        <Stack.Screen name="payments" options={{ title: 'Meus pagamentos' }} />
        <Stack.Screen name="support" options={{ title: 'Suporte e renovação' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <NetworkProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </NetworkProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
