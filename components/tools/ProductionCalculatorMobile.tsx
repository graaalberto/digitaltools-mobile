import React, { useEffect, useRef, useState } from 'react';
import { Share, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, RotateCcw, Share2, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { calculateProductionRemote, fetchProductionHistory, saveProductionHistory } from '@/services/tools';
import { Card, ErrorBanner, FormField, PrimaryButton } from '@/components/ui';
import type { ProductionHistoryItem, ProductionHistoryResult, ProductionResult } from '@/types';

type LinePreset = { base1h: number; bottlesPerBox: number; boxesPerPallet: number };
type ShiftLength = 8 | 12 | 24;

const lineIds = Array.from({ length: 30 }, (_, index) => `L${index + 1}`);
const shiftLengths: ShiftLength[] = [8, 12, 24];
const linePreset = (line: string): LinePreset => {
  const number = Number(line.slice(1));
  if (number === 1) return { base1h: 2625, bottlesPerBox: 4, boxesPerPallet: 50 };
  if (number === 2) return { base1h: 6000, bottlesPerBox: 4, boxesPerPallet: 50 };
  if (number <= 5) return { base1h: 8000, bottlesPerBox: 12, boxesPerPallet: 60 };
  if (number <= 15) return { base1h: 12000, bottlesPerBox: 6, boxesPerPallet: 80 };
  return { base1h: 15000, bottlesPerBox: 12, boxesPerPallet: 100 };
};
const numberFrom = (value: string) => Number(value.replace(',', '.'));
const formatNumber = (value: number, digits = 0) =>
  value.toLocaleString('pt-AO', { maximumFractionDigits: digits });
const formatDelta = (value: number) => {
  const rounded = Math.round(value);
  return `${rounded > 0 ? '+' : ''}${rounded} minutos`;
};
const formatDateTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('pt-AO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};
const buildHistorySummary = (item: ProductionHistoryItem) => {
  const result = item.result;
  return [
    `Contador de Garrafas — ${item.line} (Turno ${item.shiftType}h)`,
    `Data/Hora: ${formatDateTime(item.timestamp)}`,
    `Contador: ${formatNumber(item.counter)} garrafas`,
    `Garrafas/Embalagem: ${item.bottlesPerBox} | Base 1h: ${formatNumber(item.bottlesPerHour)} | Meta Turno (${item.shiftType}h): ${formatNumber(result.shiftTargetBottles)}`,
    `Caixas por Hora: ${formatNumber(result.boxesPerHour, 2)}`,
    `Caixas Total (soma hora a hora · ${result.hourlyReadingsCount}/${item.shiftType}h): ${formatNumber(result.boxesTotal, 2)} | Total de Garrafas: ${formatNumber(result.bottlesTotal)}`,
    `Tempo perdido (1h): ${formatDelta(result.deltaMinutes1h)}`,
    `Tempo perdido (Turno ${item.shiftType}h): ${formatDelta(result.deltaMinutesShift)}`,
    `% Hora: ${formatNumber(result.percentHour, 1)}%`,
    `% Turno (${item.shiftType}h): ${formatNumber(result.percentShift, 1)}%`,
    `Palete: ${formatNumber(result.pallets, 2)}`,
  ].join('\n');
};

export function ProductionCalculatorMobile() {
  const { theme } = useTheme();
  const [produced, setProduced] = useState('0');
  const [target, setTarget] = useState('1000');
  const [hoursWorked, setHoursWorked] = useState('8');
  const [result, setResult] = useState<ProductionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedLine, setSelectedLine] = useState('L1');
  const [shiftType, setShiftType] = useState<ShiftLength>(12);
  const [bottleCounter, setBottleCounter] = useState('4500');
  const [bottlesPerHour, setBottlesPerHour] = useState(String(linePreset('L1').base1h));
  const [shiftTarget, setShiftTarget] = useState(String(linePreset('L1').base1h * 12));
  const [bottlesPerBox, setBottlesPerBox] = useState(String(linePreset('L1').bottlesPerBox));
  const [boxesPerPallet, setBoxesPerPallet] = useState(String(linePreset('L1').boxesPerPallet));
  const [bottleResult, setBottleResult] = useState<ProductionHistoryResult | null>(null);
  const [history, setHistory] = useState<ProductionHistoryItem[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null);
  const copiedTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    fetchProductionHistory()
      .then((items) => {
        if (active) {
          setHistory(items);
          setHistoryLoaded(true);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Não foi possível carregar o histórico.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    const timeoutId = setTimeout(() => {
      saveQueue.current = saveQueue.current
        .then(() => saveProductionHistory(history))
        .catch((err) => setError(err instanceof Error ? err.message : 'Não foi possível guardar o histórico.'));
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [history, historyLoaded]);

  useEffect(() => () => {
    if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
  }, []);

  const handleCalculate = async () => {
    setError(null);
    const p = numberFrom(produced);
    const t = numberFrom(target);
    const h = numberFrom(hoursWorked);
    if (!Number.isFinite(p) || p < 0) return setError('A quantidade produzida deve ser zero ou superior.');
    if (!Number.isFinite(t) || t <= 0) return setError('A meta de produção deve ser maior que zero.');
    if (!Number.isFinite(h) || h <= 0) return setError('O tempo trabalhado deve ser maior que zero.');

    setLoading(true);
    try {
      setResult(await calculateProductionRemote({ produced: p, target: t, hoursWorked: h }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao calcular produção.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectLine = (line: string) => {
    const preset = linePreset(line);
    setSelectedLine(line);
    setBottlesPerHour(String(preset.base1h));
    setShiftTarget(String(preset.base1h * shiftType));
    setBottlesPerBox(String(preset.bottlesPerBox));
    setBoxesPerPallet(String(preset.boxesPerPallet));
    setBottleResult(null);
  };

  const handleSelectShift = (shift: ShiftLength) => {
    setShiftType(shift);
    setHoursWorked(String(shift));
    setShiftTarget(String(numberFrom(bottlesPerHour) * shift));
    setBottleResult(null);
  };

  const handleCalculateBottles = () => {
    if (!historyLoaded) {
      setError('Aguarde pelo carregamento do histórico antes de registar um cálculo.');
      return;
    }
    setError(null);
    const counter = numberFrom(bottleCounter);
    const perHour = numberFrom(bottlesPerHour);
    const targetBottles = numberFrom(shiftTarget) || perHour * shiftType;
    const perBox = numberFrom(bottlesPerBox);
    const perPallet = numberFrom(boxesPerPallet);
    if (!Number.isFinite(counter) || counter < 0) return setError('O contador deve ser zero ou superior.');
    if (!Number.isFinite(perHour) || perHour <= 0) return setError('A base de produção por hora deve ser maior que zero.');
    if (!Number.isFinite(targetBottles) || targetBottles <= 0) return setError('A meta do turno deve ser maior que zero.');
    if (!Number.isFinite(perBox) || perBox <= 0) return setError('Garrafas por embalagem deve ser maior que zero.');
    if (!Number.isFinite(perPallet) || perPallet <= 0) return setError('Caixas por palete deve ser maior que zero.');

    const boxesPerHour = counter / perBox;
    const previousReadings = [
      {
        result: {
          boxesPerHour: 0,
          bottlesTotal: 0,
        },
      },
      ...history
        .filter((item) => item.line === selectedLine && item.shiftType === shiftType)
        .slice(0, shiftType - 1),
    ];
    const boxesTotal = boxesPerHour + previousReadings.reduce((sum, item) => sum + item.result.boxesPerHour, 0);
    const bottlesTotal = counter + previousReadings.reduce((sum, item) => sum + item.result.bottlesTotal, 0);
    const finalResult: ProductionHistoryResult = {
      line: selectedLine,
      shiftType,
      counter,
      bottlesPerBox: perBox,
      boxesPerHour,
      boxesTotal,
      bottlesTotal,
      hourlyReadingsCount: Math.min(shiftType, previousReadings.length),
      deltaMinutes1h: (counter * 60) / perHour - 60,
      deltaMinutesShift: (counter * shiftType * 60) / targetBottles - shiftType * 60,
      shiftTargetBottles: targetBottles,
      percentHour: (counter / perHour) * 100,
      percentShift: (counter / targetBottles) * 100,
      pallets: boxesTotal / perPallet,
    };
    const entry: ProductionHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      line: selectedLine,
      shiftType,
      counter,
      bottlesPerHour: perHour,
      bottlesPerBox: perBox,
      boxesPerPallet: perPallet,
      hoursWorked: shiftType,
      result: finalResult,
    };
    setBottleResult(finalResult);
    setHistory((previous) => [entry, ...previous].slice(0, 50));
  };

  const handleReset = () => {
    setProduced('0');
    setTarget('1000');
    setHoursWorked(String(shiftType));
    setResult(null);
    setError(null);
  };

  const handleCopyHistory = async (item: ProductionHistoryItem) => {
    setError(null);
    try {
      await Clipboard.setStringAsync(buildHistorySummary(item));
      setCopiedHistoryId(item.id);
      if (copiedTimeout.current) clearTimeout(copiedTimeout.current);
      copiedTimeout.current = setTimeout(() => setCopiedHistoryId(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível copiar o histórico.');
    }
  };

  const handleShareHistory = async (item: ProductionHistoryItem) => {
    setError(null);
    try {
      await Share.share({
        title: `Cálculo ${item.line}`,
        message: buildHistorySummary(item),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível partilhar o histórico.');
    }
  };

  const progressWidth = result ? Math.min(100, Math.max(0, result.percentage)) : 0;

  return (
    <View style={styles.wrap}>
      {error ? <ErrorBanner message={error} /> : null}
      <Card style={styles.card}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Dados de produção</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          Informe os valores do período para calcular o desempenho em relação à meta.
        </Text>
        <FormField label="Quantidade produzida" keyboardType="decimal-pad" value={produced} onChangeText={setProduced} />
        <FormField label="Meta de produção" keyboardType="decimal-pad" value={target} onChangeText={setTarget} />
        <FormField label="Horas decorridas" keyboardType="decimal-pad" value={hoursWorked} onChangeText={setHoursWorked} />
        <View style={styles.btnRow}>
          <PrimaryButton title="Calcular resultado" onPress={() => void handleCalculate()} loading={loading} style={styles.flexBtn} />
          <PrimaryButton title="Limpar" variant="outline" icon={<RotateCcw size={16} color={theme.colors.text} />} onPress={handleReset} />
        </View>
      </Card>

      {result ? (
        <Card style={styles.card}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Resultado da análise</Text>
          <View style={styles.resultRow}>
            <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Percentagem alcançada</Text>
            <Text style={[styles.resultValue, { color: result.targetReached ? theme.colors.success : theme.colors.primary }]}>
              {formatNumber(result.percentage, 2)}%
            </Text>
          </View>
          <View style={[styles.barTrack, { backgroundColor: theme.colors.surfaceElevated }]}>
            <View
              style={[
                styles.barFill,
                {
                  width: `${progressWidth}%`,
                  backgroundColor: result.targetReached ? theme.colors.success : theme.colors.primary,
                },
              ]}
            />
          </View>
          <Text style={[styles.barHint, { color: theme.colors.textMuted }]}>
            {result.targetReached
              ? `Meta atingida com excedente de ${formatNumber(result.surplus)} unidades.`
              : `Meta ainda em curso. ${formatNumber(result.remaining)} unidades restantes.`}
          </Text>
          <View style={[styles.metricsGrid, { borderTopColor: theme.colors.border }]}>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>Quantidade restante</Text>
              <Text style={[styles.metricVal, { color: theme.colors.text }]}>{formatNumber(result.remaining)}</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>Média por hora</Text>
              <Text style={[styles.metricVal, { color: theme.colors.text }]}>{formatNumber(result.averagePerHour, 2)} / h</Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>Produzido / Meta</Text>
              <Text style={[styles.metricSmall, { color: theme.colors.textSecondary }]}>
                {formatNumber(result.produced)} / {formatNumber(result.target)}
              </Text>
            </View>
            <View style={styles.metricCell}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>Previsão restante</Text>
              <Text style={[styles.metricSmall, { color: theme.colors.textSecondary }]}>
                {result.targetReached
                  ? 'Concluída'
                  : result.requiredPerHourRemaining !== null
                    ? `~${formatNumber(result.requiredPerHourRemaining, 1)} h`
                    : 'Indisponível'}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Contador de garrafas por linha</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          Histórico privado da sua conta, sincronizado com o servidor.
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {lineIds.map((line) => (
            <PrimaryButton
              key={line}
              title={line}
              variant={selectedLine === line ? 'primary' : 'outline'}
              onPress={() => handleSelectLine(line)}
              style={styles.chipButton}
            />
          ))}
        </ScrollView>
        <View style={styles.chips}>
          {shiftLengths.map((shift) => (
            <PrimaryButton
              key={shift}
              title={`Turno ${shift}h`}
              variant={shiftType === shift ? 'primary' : 'outline'}
              onPress={() => handleSelectShift(shift)}
              style={styles.chipButton}
            />
          ))}
        </View>
        <FormField label="Contador de garrafas" keyboardType="number-pad" value={bottleCounter} onChangeText={setBottleCounter} />
        <FormField label="Produção base por hora" keyboardType="number-pad" value={bottlesPerHour} onChangeText={(value) => {
          setBottlesPerHour(value);
          const parsed = numberFrom(value);
          if (parsed > 0) setShiftTarget(String(parsed * shiftType));
        }} />
        <FormField label={`Meta do turno (${shiftType}h)`} keyboardType="number-pad" value={shiftTarget} onChangeText={setShiftTarget} />
        <View style={styles.row}>
          <View style={styles.flexBtn}>
            <FormField label="Garrafas / embalagem" keyboardType="number-pad" value={bottlesPerBox} onChangeText={setBottlesPerBox} />
          </View>
          <View style={styles.flexBtn}>
            <FormField label="Caixas / palete" keyboardType="number-pad" value={boxesPerPallet} onChangeText={setBoxesPerPallet} />
          </View>
        </View>
        <PrimaryButton title="Calcular contador" onPress={handleCalculateBottles} />
        {bottleResult ? (
          <View style={[styles.summary, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceElevated }]}>
            <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
              {selectedLine} · {bottleResult.hourlyReadingsCount}/{shiftType} leituras do turno
            </Text>
            <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>
              Caixas nesta leitura: {formatNumber(bottleResult.boxesPerHour, 2)} · Total do turno: {formatNumber(bottleResult.boxesTotal, 2)} CX / {formatNumber(bottleResult.bottlesTotal)} garrafas
            </Text>
            <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>
              Hora: {formatNumber(bottleResult.percentHour, 1)}% ({formatDelta(bottleResult.deltaMinutes1h)}) · Turno: {formatNumber(bottleResult.percentShift, 1)}% ({formatDelta(bottleResult.deltaMinutesShift)})
            </Text>
            <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>
              Paletes: {formatNumber(bottleResult.pallets, 2)}
            </Text>
          </View>
        ) : null}
      </Card>

      <Card style={styles.card}>
        <View style={styles.historyHeader}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Histórico ({history.length})</Text>
          {history.length > 0 ? (
            <PrimaryButton
              title="Limpar"
              variant="outline"
              icon={<Trash2 size={15} color={theme.colors.text} />}
              onPress={() => setHistory([])}
            />
          ) : null}
        </View>
        {history.length === 0 ? (
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>Ainda não há cálculos registados.</Text>
        ) : (
          history.map((item) => (
            <View key={item.id} style={[styles.historyItem, { borderBottomColor: theme.colors.border }]}>
              <View style={styles.historyContent}>
                <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
                  {item.line} · Turno {item.shiftType}h · {formatDateTime(item.timestamp)}
                </Text>
                <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>
                  {formatNumber(item.counter)} garrafas · {formatNumber(item.result.boxesPerHour, 2)} CX/h · {formatNumber(item.result.boxesTotal, 2)} CX total
                </Text>
              </View>
              <View style={styles.historyActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Copiar resumo do cálculo"
                  onPress={() => void handleCopyHistory(item)}
                  style={[styles.actionButton, { borderColor: theme.colors.border }]}
                >
                  {copiedHistoryId === item.id
                    ? <Check size={15} color={theme.colors.success} />
                    : <Copy size={15} color={theme.colors.textSecondary} />}
                  <Text style={[styles.actionText, { color: copiedHistoryId === item.id ? theme.colors.success : theme.colors.textSecondary }]}>
                    {copiedHistoryId === item.id ? 'Copiado' : 'Copiar'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Partilhar cálculo"
                  onPress={() => void handleShareHistory(item)}
                  style={[styles.actionButton, { borderColor: theme.colors.border }]}
                >
                  <Share2 size={15} color={theme.colors.textSecondary} />
                  <Text style={[styles.actionText, { color: theme.colors.textSecondary }]}>Partilhar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remover registo"
                  onPress={() => setHistory((items) => items.filter((entry) => entry.id !== item.id))}
                  style={[styles.actionButton, { borderColor: theme.colors.border }]}
                >
                  <Trash2 size={15} color={theme.colors.error} />
                  <Text style={[styles.actionText, { color: theme.colors.error }]}>Remover</Text>
                </Pressable>
              </View>
            </View>
          ))
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  card: { padding: 18, gap: 10 },
  title: { fontSize: 17, fontWeight: '700' },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 3, marginBottom: 8 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  flexBtn: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 },
  chipButton: { minWidth: 62 },
  row: { flexDirection: 'row', gap: 10 },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  resultValue: { fontSize: 24, fontWeight: '800' },
  barTrack: { height: 12, borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6 },
  barHint: { fontSize: 12, marginTop: 2 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, marginTop: 8, paddingTop: 12, rowGap: 12 },
  metricCell: { width: '50%' },
  metricLabel: { fontSize: 11, fontWeight: '600', marginBottom: 3 },
  metricVal: { fontSize: 18, fontWeight: '800' },
  metricSmall: { fontSize: 13, fontWeight: '700' },
  summary: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 5, marginTop: 8 },
  summaryTitle: { fontSize: 13, fontWeight: '700' },
  summaryText: { fontSize: 12, lineHeight: 18 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  historyItem: { gap: 9, borderBottomWidth: 1, paddingVertical: 10 },
  historyContent: { gap: 3 },
  historyActions: { flexDirection: 'row', gap: 6 },
  actionButton: { flex: 1, minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, borderWidth: 1, borderRadius: 8, paddingHorizontal: 5, paddingVertical: 6 },
  actionText: { fontSize: 11, fontWeight: '600' },
});
