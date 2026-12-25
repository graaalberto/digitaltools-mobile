import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react-native';
import {
  currentMonthInputLuanda,
  formatDateLuanda,
  formatKz,
  formatMonthLabel,
  todayLuanda,
} from '@shared/utils';
import { useTheme } from '@/contexts/ThemeContext';
import {
  createFinanceEntry,
  deleteFinanceEntry,
  fetchFinanceDashboard,
} from '@/services/finance';
import { Card, EmptyState, ErrorBanner, FormField, LoadingView, PrimaryButton } from '@/components/ui';
import type { FinanceType } from '@/types';

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 15));
  const nextY = date.getUTCFullYear();
  const nextM = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${nextY}-${nextM}`;
}

export function PersonalFinanceMobile() {
  const { theme } = useTheme();
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(currentMonthInputLuanda());
  const [typeFilter, setTypeFilter] = useState<'' | FinanceType>('');
  const [modalOpen, setModalOpen] = useState(false);

  const [entryType, setEntryType] = useState<FinanceType>('expense');
  const [category, setCategory] = useState('Alimentação');
  const [description, setDescription] = useState('');
  const [amountKz, setAmountKz] = useState('');
  const [entryDate, setEntryDate] = useState(todayLuanda());
  const [formError, setFormError] = useState<string | null>(null);

  const financeQuery = useQuery({
    queryKey: ['finance', month, typeFilter],
    queryFn: () => fetchFinanceDashboard({ month, type: typeFilter }),
  });

  const createMutation = useMutation({
    mutationFn: createFinanceEntry,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['finance'] });
      setModalOpen(false);
      setDescription('');
      setAmountKz('');
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Erro ao registar movimentação.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteFinanceEntry,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['finance'] });
    },
    onError: (err) => {
      Alert.alert('Erro', err instanceof Error ? err.message : 'Não foi possível eliminar o registo.');
    },
  });

  const data = financeQuery.data;

  const availableCategories = useMemo(() => {
    if (!data) return entryType === 'income' ? ['Salário', 'Outros'] : ['Alimentação', 'Transporte', 'Outros'];
    return entryType === 'income' ? data.categories.income : data.categories.expense;
  }, [data, entryType]);

  const openNewEntry = (defaultType: FinanceType) => {
    setEntryType(defaultType);
    const cats = data
      ? defaultType === 'income'
        ? data.categories.income
        : data.categories.expense
      : [];
    setCategory(cats[0] || (defaultType === 'income' ? 'Salário' : 'Alimentação'));
    setDescription('');
    setAmountKz('');
    setEntryDate(todayLuanda());
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = () => {
    setFormError(null);
    if (!description.trim()) {
      setFormError('Informe a descrição.');
      return;
    }
    if (!amountKz.trim()) {
      setFormError('Informe o valor em Kwanzas.');
      return;
    }
    createMutation.mutate({
      type: entryType,
      category: category.trim() || 'Outros',
      description: description.trim(),
      amountKz: amountKz.trim(),
      entryDate: entryDate.trim() || todayLuanda(),
    });
  };

  const confirmDelete = (id: string, label: string) => {
    Alert.alert('Eliminar movimentação', `Deseja eliminar "${label}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(id),
      },
    ]);
  };

  if (financeQuery.isLoading && !data) {
    return <LoadingView message="A carregar finanças pessoais..." />;
  }

  return (
    <View style={styles.wrap}>
      <Card style={styles.monthCard}>
        <Pressable onPress={() => setMonth((m) => shiftMonth(m, -1))} hitSlop={10}>
          <ChevronLeft size={22} color={theme.colors.text} />
        </Pressable>
        <Text style={[styles.monthTitle, { color: theme.colors.text }]}>{formatMonthLabel(month)}</Text>
        <Pressable onPress={() => setMonth((m) => shiftMonth(m, 1))} hitSlop={10}>
          <ChevronRight size={22} color={theme.colors.text} />
        </Pressable>
      </Card>

      {financeQuery.isError ? (
        <ErrorBanner
          message={financeQuery.error instanceof Error ? financeQuery.error.message : 'Erro ao carregar dados financeiros.'}
          onRetry={() => void financeQuery.refetch()}
        />
      ) : null}

      {data ? (
        <>
          <View style={styles.summaryRow}>
            <Card style={styles.summaryCard}>
              <Text style={[styles.sumLabel, { color: theme.colors.textMuted }]}>Receitas (mês)</Text>
              <Text style={[styles.sumValue, { color: theme.colors.success }]}>
                {formatKz(data.summary.monthIncome)}
              </Text>
            </Card>
            <Card style={styles.summaryCard}>
              <Text style={[styles.sumLabel, { color: theme.colors.textMuted }]}>Despesas (mês)</Text>
              <Text style={[styles.sumValue, { color: theme.colors.error }]}>
                {formatKz(data.summary.monthExpense)}
              </Text>
            </Card>
          </View>

          <Card style={styles.balanceCard}>
            <View>
              <Text style={[styles.sumLabel, { color: theme.colors.textMuted }]}>Saldo do mês</Text>
              <Text
                style={[
                  styles.balanceVal,
                  { color: data.summary.monthBalance >= 0 ? theme.colors.primary : theme.colors.error },
                ]}
              >
                {formatKz(data.summary.monthBalance)}
              </Text>
            </View>
            <View style={styles.totalRight}>
              <Text style={[styles.sumLabel, { color: theme.colors.textMuted }]}>Saldo total</Text>
              <Text style={[styles.totalVal, { color: theme.colors.text }]}>
                {formatKz(data.summary.totalBalance)}
              </Text>
            </View>
          </Card>

          <View style={styles.actionRow}>
            <PrimaryButton
              title="Nova receita"
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={() => openNewEntry('income')}
              style={[styles.flexBtn, { backgroundColor: theme.colors.success }]}
            />
            <PrimaryButton
              title="Nova despesa"
              icon={<Plus size={16} color="#FFFFFF" />}
              onPress={() => openNewEntry('expense')}
              style={[styles.flexBtn, { backgroundColor: theme.colors.error }]}
            />
          </View>

          <View style={styles.filterRow}>
            {(
              [
                { id: '', label: 'Todas' },
                { id: 'income', label: 'Receitas' },
                { id: 'expense', label: 'Despesas' },
              ] as const
            ).map((opt) => {
              const active = typeFilter === opt.id;
              return (
                <Pressable
                  key={opt.label}
                  onPress={() => setTypeFilter(opt.id)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                      borderColor: active ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.filterText, { color: active ? '#FFFFFF' : theme.colors.textSecondary }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {data.entries.length === 0 ? (
            <EmptyState
              title="Sem movimentações neste mês"
              description="Registe a sua primeira receita ou despesa em Kwanzas. Os dados sincronizam com a versão Web."
            />
          ) : (
            data.entries.map((entry) => (
              <Card key={entry.id} style={styles.entryCard}>
                <View style={styles.entryInfo}>
                  <Text style={[styles.entryDesc, { color: theme.colors.text }]}>{entry.description}</Text>
                  <Text style={[styles.entryMeta, { color: theme.colors.textMuted }]}>
                    {entry.category} · {formatDateLuanda(entry.entry_date)}
                  </Text>
                </View>
                <View style={styles.entryRight}>
                  <Text
                    style={[
                      styles.entryAmt,
                      { color: entry.type === 'income' ? theme.colors.success : theme.colors.error },
                    ]}
                  >
                    {entry.type === 'income' ? '+' : '-'} {formatKz(entry.amount)}
                  </Text>
                  <Pressable onPress={() => confirmDelete(entry.id, entry.description)} hitSlop={8}>
                    <Trash2 size={16} color={theme.colors.textMuted} />
                  </Pressable>
                </View>
              </Card>
            ))
          )}
        </>
      ) : null}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                {entryType === 'income' ? 'Registar receita' : 'Registar despesa'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={10}>
                <X size={22} color={theme.colors.textMuted} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              {formError ? <ErrorBanner message={formError} /> : null}

              <Text style={[styles.catLabel, { color: theme.colors.textSecondary }]}>Categoria</Text>
              <View style={styles.catGrid}>
                {availableCategories.map((cat) => {
                  const selected = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: selected ? theme.colors.primarySoft : theme.colors.surfaceElevated,
                          borderColor: selected ? theme.colors.primary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.catText,
                          { color: selected ? theme.colors.primary : theme.colors.textSecondary },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <FormField
                label="Descrição"
                placeholder="ex.: Supermercado, Salário mensal..."
                value={description}
                onChangeText={setDescription}
              />
              <FormField
                label="Valor (Kz)"
                placeholder="ex.: 15.000,00"
                keyboardType="decimal-pad"
                value={amountKz}
                onChangeText={setAmountKz}
              />
              <FormField
                label="Data (AAAA-MM-DD)"
                placeholder={todayLuanda()}
                value={entryDate}
                onChangeText={setEntryDate}
              />

              <PrimaryButton
                title="Guardar movimentação"
                onPress={handleSave}
                loading={createMutation.isPending}
                style={{ marginTop: 6 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  monthCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  monthTitle: { fontSize: 16, fontWeight: '700', textTransform: 'capitalize' },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: { flex: 1, padding: 14 },
  sumLabel: { fontSize: 11, fontWeight: '600' },
  sumValue: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  balanceVal: { fontSize: 22, fontWeight: '800', marginTop: 4 },
  totalRight: { alignItems: 'flex-end' },
  totalVal: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 10 },
  flexBtn: { flex: 1 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: { fontSize: 12, fontWeight: '600' },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    gap: 10,
  },
  entryInfo: { flex: 1 },
  entryDesc: { fontSize: 14, fontWeight: '700' },
  entryMeta: { fontSize: 12, marginTop: 3 },
  entryRight: { alignItems: 'flex-end', gap: 6 },
  entryAmt: { fontSize: 14, fontWeight: '800' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  catLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  catChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  catText: { fontSize: 12, fontWeight: '600' },
});
