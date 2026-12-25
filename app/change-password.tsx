import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react-native';
import { changePasswordSchema, type ChangePasswordInput } from '@shared/schemas';
import { useTheme } from '@/contexts/ThemeContext';
import { changePassword } from '@/services/auth';
import { Card, ErrorBanner, FormField, PrimaryButton } from '@/components/ui';

export default function ChangePasswordScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = async (values: ChangePasswordInput) => {
    setError(null);
    try {
      const res = await changePassword(values.currentPassword, values.newPassword);
      reset();
      Alert.alert(
        'Senha atualizada',
        `${res.message} Por segurança, outras sessões foram encerradas.`,
        [{ text: 'OK', onPress: () => router.back() }],
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível alterar a senha.');
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={styles.card}>
        <Text style={[styles.desc, { color: theme.colors.textSecondary }]}>
          A nova senha deve ter pelo menos 8 caracteres. Ao alterar, todas as outras sessões Web e Mobile serão
          encerradas automaticamente.
        </Text>

        {error ? <ErrorBanner message={error} /> : null}

        <Controller
          control={control}
          name="currentPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Senha atual"
              placeholder="Introduza a senha atual"
              secureTextEntry={!showCurrent}
              autoCapitalize="none"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.currentPassword?.message}
              rightElement={
                <Pressable onPress={() => setShowCurrent((p) => !p)} hitSlop={10}>
                  {showCurrent ? (
                    <EyeOff size={20} color={theme.colors.textMuted} />
                  ) : (
                    <Eye size={20} color={theme.colors.textMuted} />
                  )}
                </Pressable>
              }
            />
          )}
        />

        <Controller
          control={control}
          name="newPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <FormField
              label="Nova senha"
              placeholder="Mínimo 8 caracteres"
              secureTextEntry={!showNext}
              autoCapitalize="none"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.newPassword?.message}
              rightElement={
                <Pressable onPress={() => setShowNext((p) => !p)} hitSlop={10}>
                  {showNext ? (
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
          title="Guardar nova senha"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          style={styles.btn}
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { padding: 16, paddingBottom: 32 },
  card: { padding: 18 },
  desc: { fontSize: 13, lineHeight: 19, marginBottom: 16 },
  btn: { marginTop: 6 },
});
