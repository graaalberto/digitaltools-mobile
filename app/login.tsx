import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ShieldCheck, Wrench } from 'lucide-react-native';
import { loginSchema, type LoginInput } from '@shared/schemas';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { isApiConfigured } from '@/services/api';
import { Card, ErrorBanner, FormField, PrimaryButton } from '@/components/ui';

export default function LoginScreen() {
  const { theme } = useTheme();
  const { login, sessionNotice, clearSessionNotice } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const apiReady = isApiConfigured();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginInput) => {
    setSubmitError(null);
    clearSessionNotice();
    try {
      await login(values.identifier, values.password);
      router.replace('/(tabs)');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Não foi possível iniciar sessão.');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandBlock}>
            <View style={[styles.logoBox, { backgroundColor: theme.colors.primary }]}>
              <Wrench size={30} color="#FFFFFF" />
            </View>
            <Text style={[styles.brandName, { color: theme.colors.text }]}>DIGITAL TOOLS</Text>
            <Text style={[styles.brandTagline, { color: theme.colors.textSecondary }]}>
              Aceda às suas ferramentas profissionais e pessoais com segurança.
            </Text>
          </View>

          {!apiReady ? (
            <ErrorBanner message="URL da API ausente ou inválida. Configure EXPO_PUBLIC_API_URL no .env para desenvolvimento ou no ambiente EAS do perfil do APK." />
          ) : null}

          {sessionNotice ? (
            <View
              style={[
                styles.noticeBox,
                { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
              ]}
            >
              <Text style={[styles.noticeText, { color: theme.colors.warning }]}>{sessionNotice}</Text>
            </View>
          ) : null}

          {submitError ? <ErrorBanner message={submitError} /> : null}

          <Card style={styles.formCard}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Iniciar sessão</Text>
            <Text style={[styles.cardSubtitle, { color: theme.colors.textMuted }]}>
              Utilize as credenciais fornecidas pelo administrador.
            </Text>

            <View style={styles.fields}>
              <Controller
                control={control}
                name="identifier"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormField
                    label="Email ou nome de usuário"
                    placeholder="ex.: cliente@exemplo.ao"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.identifier?.message}
                    returnKeyType="next"
                  />
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <FormField
                    label="Senha"
                    placeholder="Introduza a sua senha"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    value={value}
                    onBlur={onBlur}
                    onChangeText={onChange}
                    error={errors.password?.message}
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit(onSubmit)}
                    rightElement={
                      <Pressable
                        onPress={() => setShowPassword((prev) => !prev)}
                        hitSlop={10}
                        accessibilityLabel={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showPassword ? (
                          <EyeOff size={20} color={theme.colors.textMuted} />
                        ) : (
                          <Eye size={20} color={theme.colors.textMuted} />
                        )}
                      </Pressable>
                    }
                  />
                )}
              />

              <PrimaryButton
                title="Entrar"
                onPress={handleSubmit(onSubmit)}
                loading={isSubmitting}
                disabled={!apiReady}
                style={styles.submitBtn}
              />
            </View>
          </Card>

          <View style={styles.footer}>
            <ShieldCheck size={16} color={theme.colors.success} />
            <Text style={[styles.footerText, { color: theme.colors.textMuted }]}>
              Acesso exclusivo para clientes registados. Sem cadastro público.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandName: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  brandTagline: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    maxWidth: 300,
  },
  formCard: {
    padding: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  cardSubtitle: {
    fontSize: 13,
    marginTop: 4,
    marginBottom: 18,
  },
  fields: {
    marginTop: 4,
  },
  submitBtn: {
    marginTop: 6,
  },
  noticeBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  noticeText: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 22,
    paddingHorizontal: 12,
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
});
