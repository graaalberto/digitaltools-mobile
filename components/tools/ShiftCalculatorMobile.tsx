import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, Moon, Plus, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { calculateShiftRemote, fetchShiftCalendar, saveShiftCalendar } from '@/services/tools';
import { Card, ErrorBanner, FormField, PrimaryButton } from '@/components/ui';
import type {
  ShiftCalendarData,
  ShiftCalendarOccurrence,
  ShiftCycleBlock,
  ShiftInput,
  ShiftResult,
} from '@/types';

type ShiftKind = ShiftCycleBlock['kind'];
type OccurrenceKind = ShiftCalendarOccurrence['kind'];

const PRESETS = [
  { label: 'Diurno 08:00–17:00', start: '08:00', end: '17:00', brk: '60' },
  { label: 'Tarde 14:00–22:00', start: '14:00', end: '22:00', brk: '30' },
  { label: 'Noturno 22:00–06:00', start: '22:00', end: '06:00', brk: '30' },
];
const SHIFT_META: Record<ShiftKind, { label: string; short: string; start: string; end: string; brk: number }> = {
  morning: { label: 'Manhã', short: 'M', start: '07:00', end: '19:00', brk: 60 },
  afternoon: { label: 'Tarde', short: 'T', start: '14:00', end: '22:00', brk: 30 },
  night: { label: 'Noite', short: 'N', start: '19:00', end: '07:00', brk: 60 },
  off: { label: 'Folga', short: 'F', start: '00:00', end: '00:00', brk: 0 },
};
const OCCURRENCE_KINDS: Array<{ kind: OccurrenceKind; label: string }> = [
  { kind: 'absence', label: 'Falta' },
  { kind: 'sick', label: 'Baixa' },
  { kind: 'overtime', label: 'Extra' },
  { kind: 'swap', label: 'Troca' },
  { kind: 'vacation', label: 'Férias' },
  { kind: 'event', label: 'Nota' },
];
const DEFAULT_CYCLE: ShiftCycleBlock[] = [
  { id: 'm-12', kind: 'morning', days: 2, startTime: '07:00', endTime: '19:00', breakMinutes: 60 },
  { id: 'n-12', kind: 'night', days: 2, startTime: '19:00', endTime: '07:00', breakMinutes: 60 },
  { id: 'o-12', kind: 'off', days: 2, startTime: '00:00', endTime: '00:00', breakMinutes: 0 },
];
const isoDate = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-${String(date.getDate()).padStart(2, '0')}`;
};
const parseDate = (iso: string) => {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
};
const isValidIsoDate = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso) && isoDate(parseDate(iso)) === iso;
const shiftDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const dayDifference = (date: Date, anchor: Date) =>
  Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
    Date.UTC(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())) / 86_400_000);
const monthLabel = (date: Date) =>
  date.toLocaleDateString('pt-AO', { month: 'long', year: 'numeric' });
const getNetMinutes = (start: string, end: string, pause: number) => {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const startMin = sh * 60 + sm;
  let endMin = eh * 60 + em;
  if (endMin <= startMin) endMin += 24 * 60;
  return Math.max(0, endMin - startMin - pause);
};
const initialAnchor = isoDate(new Date());
export function ShiftCalculatorMobile() {
  const { theme } = useTheme();
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('17:00');
  const [breakMinutes, setBreakMinutes] = useState('60');
  const [daysPerWeek, setDaysPerWeek] = useState('5');
  const [weeksPerMonth, setWeeksPerMonth] = useState('4');
  const [result, setResult] = useState<ShiftResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [anchorDate, setAnchorDate] = useState(initialAnchor);
  const [anchorDateDraft, setAnchorDateDraft] = useState(initialAnchor);
  const [cycleBlocks, setCycleBlocks] = useState<ShiftCycleBlock[]>(DEFAULT_CYCLE);
  const [overrides, setOverrides] = useState<Record<string, ShiftKind>>({});
  const [occurrences, setOccurrences] = useState<ShiftCalendarOccurrence[]>([]);
  const [viewMonth, setViewMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(initialAnchor);
  const [calendarLoaded, setCalendarLoaded] = useState(false);
  const [occurrenceKind, setOccurrenceKind] = useState<OccurrenceKind>('absence');
  const [occurrenceTitle, setOccurrenceTitle] = useState('Falta registada');
  const [occurrenceTime, setOccurrenceTime] = useState('');
  const [occurrenceNotes, setOccurrenceNotes] = useState('');
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    fetchShiftCalendar()
      .then((data) => {
        if (!active) return;
        if (data) {
          setAnchorDate(data.anchorDate);
          setAnchorDateDraft(data.anchorDate);
          setCycleBlocks(data.cycleBlocks);
          setOverrides(data.overrides);
          setOccurrences(data.occurrences);
          setSelectedDate(data.anchorDate);
          const anchor = parseDate(data.anchorDate);
          setViewMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
        }
        setCalendarLoaded(true);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Não foi possível carregar o calendário.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!calendarLoaded) return;
    const data: ShiftCalendarData = { anchorDate, cycleBlocks, overrides, occurrences };
    const timeoutId = setTimeout(() => {
      saveQueue.current = saveQueue.current
        .then(() => saveShiftCalendar(data))
        .catch((err) => setError(err instanceof Error ? err.message : 'Não foi possível guardar o calendário.'));
    }, 400);
    return () => clearTimeout(timeoutId);
  }, [anchorDate, cycleBlocks, overrides, occurrences, calendarLoaded]);

  const expandedCycle = useMemo(
    () => cycleBlocks.flatMap((block) => Array.from({ length: Math.max(1, Math.min(31, block.days)) }, () => block)),
    [cycleBlocks],
  );
  const anchor = useMemo(() => parseDate(anchorDate), [anchorDate]);
  const assignments = useMemo(() => {
    const first = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    const mondayOffset = (first.getDay() + 6) % 7;
    const gridStart = shiftDays(first, -mondayOffset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = shiftDays(gridStart, index);
      const iso = isoDate(date);
      const offset = dayDifference(date, anchor);
      const cycleIndex = ((offset % expandedCycle.length) + expandedCycle.length) % expandedCycle.length;
      const base = expandedCycle[cycleIndex] ?? DEFAULT_CYCLE[0];
      const override = overrides[iso];
      const block = override
        ? {
            ...base,
            kind: override,
            startTime: override === base.kind ? base.startTime : SHIFT_META[override].start,
            endTime: override === base.kind ? base.endTime : SHIFT_META[override].end,
            breakMinutes: override === base.kind ? base.breakMinutes : SHIFT_META[override].brk,
          }
        : base;
      return { iso, date, block, inMonth: date.getMonth() === viewMonth.getMonth() };
    });
  }, [anchor, expandedCycle, overrides, viewMonth]);
  const selectedAssignment = assignments.find((item) => item.iso === selectedDate) ?? (() => {
    const date = parseDate(selectedDate);
    const offset = dayDifference(date, anchor);
    const index = ((offset % expandedCycle.length) + expandedCycle.length) % expandedCycle.length;
    const base = expandedCycle[index] ?? DEFAULT_CYCLE[0];
    const override = overrides[selectedDate];
    return {
      iso: selectedDate,
      date,
      inMonth: true,
      block: override
        ? {
            ...base,
            kind: override,
            startTime: override === base.kind ? base.startTime : SHIFT_META[override].start,
            endTime: override === base.kind ? base.endTime : SHIFT_META[override].end,
            breakMinutes: override === base.kind ? base.breakMinutes : SHIFT_META[override].brk,
          }
        : base,
    };
  })();
  const selectedOccurrences = occurrences.filter((item) => item.date === selectedDate);
  const monthlySummary = useMemo(() => {
    const days = assignments.filter((item) => item.inMonth);
    return {
      shifts: days.filter((item) => item.block.kind !== 'off').length,
      hours: days.reduce((sum, item) => sum + getNetMinutes(item.block.startTime, item.block.endTime, item.block.breakMinutes), 0) / 60,
    };
  }, [assignments]);

  const handleCalculate = async () => {
    setError(null);
    setLoading(true);
    try {
      const input: ShiftInput = {
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        breakMinutes: Number(breakMinutes) || 0,
        daysPerWeek: Number(daysPerWeek) || 5,
        weeksPerMonth: Number(weeksPerMonth) || 4,
      };
      setResult(await calculateShiftRemote(input));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao calcular turno.');
    } finally {
      setLoading(false);
    }
  };

  const applyCyclePreset = (preset: '12h-6d' | '8h-3t' | '4x2') => {
    if (preset === '12h-6d') setCycleBlocks(DEFAULT_CYCLE);
    else if (preset === '8h-3t') {
      setCycleBlocks([
        { id: 'm-8', kind: 'morning', days: 5, startTime: '06:00', endTime: '14:00', breakMinutes: 30 },
        { id: 'o-8a', kind: 'off', days: 2, startTime: '00:00', endTime: '00:00', breakMinutes: 0 },
        { id: 'a-8', kind: 'afternoon', days: 5, startTime: '14:00', endTime: '22:00', breakMinutes: 30 },
        { id: 'o-8b', kind: 'off', days: 2, startTime: '00:00', endTime: '00:00', breakMinutes: 0 },
        { id: 'n-8', kind: 'night', days: 5, startTime: '22:00', endTime: '06:00', breakMinutes: 30 },
        { id: 'o-8c', kind: 'off', days: 2, startTime: '00:00', endTime: '00:00', breakMinutes: 0 },
      ]);
    } else {
      setCycleBlocks([
        { id: 'w-4x2', kind: 'morning', days: 4, startTime: '08:00', endTime: '17:00', breakMinutes: 60 },
        { id: 'o-4x2', kind: 'off', days: 2, startTime: '00:00', endTime: '00:00', breakMinutes: 0 },
      ]);
    }
    setOverrides({});
  };

  const updateBlock = (id: string, patch: Partial<ShiftCycleBlock>) => {
    setCycleBlocks((blocks) =>
      blocks.map((block) => {
        if (block.id !== id) return block;
        const nextKind = patch.kind ?? block.kind;
        const kindChanged = patch.kind !== undefined && patch.kind !== block.kind;
        return {
          ...block,
          ...patch,
          startTime: patch.startTime ?? (kindChanged ? SHIFT_META[nextKind].start : block.startTime),
          endTime: patch.endTime ?? (kindChanged ? SHIFT_META[nextKind].end : block.endTime),
          breakMinutes: patch.breakMinutes ?? (kindChanged ? SHIFT_META[nextKind].brk : block.breakMinutes),
        };
      }),
    );
  };

  const changeOverride = (kind: ShiftKind | null) => {
    setOverrides((current) => {
      const next = { ...current };
      if (kind) next[selectedDate] = kind;
      else delete next[selectedDate];
      return next;
    });
  };

  const addOccurrence = () => {
    const title = occurrenceTitle.trim() || OCCURRENCE_KINDS.find((item) => item.kind === occurrenceKind)!.label;
    setOccurrences((items) => [{
      id: `occ-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: selectedDate,
      kind: occurrenceKind,
      title,
      notes: occurrenceNotes.trim() || undefined,
      time: occurrenceTime.trim() || undefined,
      resolved: false,
    }, ...items]);
    setOccurrenceNotes('');
    setOccurrenceTime('');
  };

  const setOccurrenceKindAndTitle = (kind: OccurrenceKind) => {
    setOccurrenceKind(kind);
    setOccurrenceTitle(OCCURRENCE_KINDS.find((item) => item.kind === kind)!.label);
  };

  return (
    <View style={styles.wrap}>
      {error ? <ErrorBanner message={error} /> : null}
      <Card style={styles.card}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Horário do turno</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          Suporta turnos diurnos e noturnos que atravessam a meia-noite (HH:mm).
        </Text>
        <View style={styles.chips}>
          {PRESETS.map((preset) => (
            <Pressable
              key={preset.label}
              onPress={() => {
                setStartTime(preset.start);
                setEndTime(preset.end);
                setBreakMinutes(preset.brk);
              }}
              style={[styles.chip, { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border }]}
            >
              <Text style={[styles.chipText, { color: theme.colors.textSecondary }]}>{preset.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.row}>
          <View style={styles.column}><FormField label="Hora de entrada" placeholder="08:00" value={startTime} onChangeText={setStartTime} /></View>
          <View style={styles.column}><FormField label="Hora de saída" placeholder="17:00" value={endTime} onChangeText={setEndTime} /></View>
        </View>
        <FormField label="Intervalo (minutos)" keyboardType="number-pad" value={breakMinutes} onChangeText={setBreakMinutes} />
        <View style={styles.row}>
          <View style={styles.column}><FormField label="Dias / semana" keyboardType="number-pad" value={daysPerWeek} onChangeText={setDaysPerWeek} /></View>
          <View style={styles.column}><FormField label="Semanas / mês" keyboardType="decimal-pad" value={weeksPerMonth} onChangeText={setWeeksPerMonth} /></View>
        </View>
        <PrimaryButton title="Calcular carga horária" onPress={() => void handleCalculate()} loading={loading} />
        {result ? (
          <View style={[styles.summary, { backgroundColor: theme.colors.surfaceElevated }]}>
            {result.crossesMidnight ? (
              <View style={styles.row}>
                <Moon size={16} color={theme.colors.primary} />
                <Text style={[styles.summaryText, { color: theme.colors.primary }]}>Turno noturno detetado (atravessa a meia-noite).</Text>
              </View>
            ) : null}
            <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>Por turno: {result.formattedDaily} · {result.netHours} h</Text>
            <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>Semanal: {result.formattedWeekly} ({result.weeklyHours} h)</Text>
            <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>Mensal: {result.formattedMonthly} ({result.monthlyHours} h)</Text>
            <Text style={[styles.summaryText, { color: theme.colors.textMuted }]}>Duração bruta: {(result.grossMinutes / 60).toFixed(2)} h · Intervalo: {result.breakMinutes} min</Text>
          </View>
        ) : null}
      </Card>

      {!calendarLoaded ? (
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>A carregar o calendário da sua conta...</Text>
      ) : null}
      <View
        pointerEvents={calendarLoaded ? 'auto' : 'none'}
        style={!calendarLoaded ? styles.disabledCalendar : undefined}
      >
      <Card style={styles.card}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Escala &amp; calendário de turnos</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          A escala, as alterações e as ocorrências ficam guardadas na sua conta.
        </Text>
        <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Modelos de ciclo</Text>
        <View style={styles.chips}>
          <PrimaryButton title="12h · 2/2/2" variant="outline" onPress={() => applyCyclePreset('12h-6d')} />
          <PrimaryButton title="8h rotativo" variant="outline" onPress={() => applyCyclePreset('8h-3t')} />
          <PrimaryButton title="4x2" variant="outline" onPress={() => applyCyclePreset('4x2')} />
        </View>
        <FormField
          label="Data de início do ciclo (AAAA-MM-DD)"
          value={anchorDateDraft}
          onChangeText={setAnchorDateDraft}
          onEndEditing={() => {
            if (!isValidIsoDate(anchorDateDraft)) {
              setError('Informe uma data válida no formato AAAA-MM-DD.');
              setAnchorDateDraft(anchorDate);
              return;
            }
            setError(null);
            setAnchorDate(anchorDateDraft);
          }}
        />
        {cycleBlocks.map((block) => (
          <View key={block.id} style={[styles.block, { borderColor: theme.colors.border }]}>
            <View style={styles.blockHeader}>
              <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>{SHIFT_META[block.kind].label} · {block.days} dia(s)</Text>
              {cycleBlocks.length > 1 ? (
                <Pressable onPress={() => setCycleBlocks((blocks) => blocks.filter((item) => item.id !== block.id))} accessibilityLabel="Remover bloco">
                  <Trash2 size={17} color={theme.colors.error} />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.chips}>
              {(Object.keys(SHIFT_META) as ShiftKind[]).map((kind) => (
                <PrimaryButton key={kind} title={SHIFT_META[kind].label} variant={block.kind === kind ? 'primary' : 'outline'} onPress={() => updateBlock(block.id, { kind })} />
              ))}
            </View>
            <View style={styles.row}>
              <View style={styles.column}><FormField label="Dias" keyboardType="number-pad" value={String(block.days)} onChangeText={(value) => updateBlock(block.id, { days: Math.max(1, Math.min(31, Number(value) || 1)) })} /></View>
              <View style={styles.column}><FormField label="Intervalo (min)" keyboardType="number-pad" value={String(block.breakMinutes)} onChangeText={(value) => updateBlock(block.id, { breakMinutes: Math.max(0, Math.min(720, Number(value) || 0)) })} /></View>
            </View>
            {block.kind !== 'off' ? (
              <View style={styles.row}>
                <View style={styles.column}><FormField label="Entrada" value={block.startTime} onChangeText={(value) => updateBlock(block.id, { startTime: value })} /></View>
                <View style={styles.column}><FormField label="Saída" value={block.endTime} onChangeText={(value) => updateBlock(block.id, { endTime: value })} /></View>
              </View>
            ) : null}
          </View>
        ))}
        <PrimaryButton
          title="Adicionar bloco"
          variant="outline"
          icon={<Plus size={16} color={theme.colors.text} />}
          onPress={() => setCycleBlocks((blocks) => [...blocks, {
            id: `blk-${Date.now()}`,
            kind: 'afternoon',
            days: 2,
            startTime: SHIFT_META.afternoon.start,
            endTime: SHIFT_META.afternoon.end,
            breakMinutes: SHIFT_META.afternoon.brk,
          }])}
        />

        <View style={styles.monthHeader}>
          <Pressable onPress={() => setViewMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))} accessibilityLabel="Mês anterior">
            <ChevronLeft size={22} color={theme.colors.text} />
          </Pressable>
          <Text style={[styles.monthTitle, { color: theme.colors.text }]}>{monthLabel(viewMonth)}</Text>
          <Pressable onPress={() => setViewMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))} accessibilityLabel="Próximo mês">
            <ChevronRight size={22} color={theme.colors.text} />
          </Pressable>
        </View>
        <View style={styles.weekHeader}>
          {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((day) => (
            <Text key={day} style={[styles.weekDay, { color: theme.colors.textMuted }]}>{day}</Text>
          ))}
        </View>
        <View style={styles.calendarGrid}>
          {assignments.map((day) => {
            const selected = day.iso === selectedDate;
            const dayOccurrences = occurrences.filter((item) => item.date === day.iso).length;
            return (
              <Pressable
                key={day.iso}
                onPress={() => setSelectedDate(day.iso)}
                style={[
                  styles.dayCell,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.border,
                    backgroundColor: selected ? theme.colors.primarySoft : theme.colors.surface,
                    opacity: day.inMonth ? 1 : 0.45,
                  },
                ]}
              >
                <Text style={[styles.dayNumber, { color: theme.colors.text }]}>{day.date.getDate()}</Text>
                <Text style={[styles.dayShift, { color: theme.colors.primary }]}>{SHIFT_META[day.block.kind].short}</Text>
                {dayOccurrences ? <View style={[styles.occurrenceDot, { backgroundColor: theme.colors.error }]} /> : null}
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.summary, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>Resumo do mês</Text>
          <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>
            {monthlySummary.shifts} dias de turno · {monthlySummary.hours.toLocaleString('pt-AO', { maximumFractionDigits: 1 })} horas previstas
          </Text>
        </View>

        <View style={[styles.selectedDay, { borderColor: theme.colors.border }]}>
          <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>
            {selectedDate} · {SHIFT_META[selectedAssignment.block.kind].label}
          </Text>
          <Text style={[styles.summaryText, { color: theme.colors.textSecondary }]}>
            {selectedAssignment.block.kind === 'off'
              ? 'Dia de folga'
              : `${selectedAssignment.block.startTime}–${selectedAssignment.block.endTime} · intervalo ${selectedAssignment.block.breakMinutes} min`}
          </Text>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Alterar turno deste dia</Text>
          <View style={styles.chips}>
            {(Object.keys(SHIFT_META) as ShiftKind[]).map((kind) => (
              <PrimaryButton
                key={kind}
                title={SHIFT_META[kind].label}
                variant={selectedAssignment.block.kind === kind ? 'primary' : 'outline'}
                onPress={() => changeOverride(kind)}
              />
            ))}
            {overrides[selectedDate] ? <PrimaryButton title="Repor ciclo" variant="outline" onPress={() => changeOverride(null)} /> : null}
          </View>
        </View>

        <View style={styles.occurrenceSection}>
          <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>Ocorrências e eventos ({selectedOccurrences.length})</Text>
          {selectedOccurrences.map((item) => (
            <View key={item.id} style={[styles.occurrenceItem, { borderColor: theme.colors.border }]}>
              <View style={styles.occurrenceText}>
                <Text style={[styles.summaryTitle, { color: theme.colors.text }]}>{item.title}{item.time ? ` · ${item.time}` : ''}</Text>
                <Text style={[styles.summaryText, { color: theme.colors.textMuted }]}>{item.kind} {item.resolved ? '· resolvida' : ''}{item.notes ? ` · ${item.notes}` : ''}</Text>
              </View>
              <View style={styles.occurrenceActions}>
                <Pressable onPress={() => setOccurrences((items) => items.map((occ) => occ.id === item.id ? { ...occ, resolved: !occ.resolved } : occ))}>
                  <Text style={[styles.actionText, { color: theme.colors.primary }]}>{item.resolved ? 'Reabrir' : 'Resolver'}</Text>
                </Pressable>
                <Pressable onPress={() => setOccurrences((items) => items.filter((occ) => occ.id !== item.id))} accessibilityLabel="Remover ocorrência">
                  <Trash2 size={16} color={theme.colors.error} />
                </Pressable>
              </View>
            </View>
          ))}
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Registar ocorrência</Text>
          <View style={styles.chips}>
            {OCCURRENCE_KINDS.map((item) => (
              <PrimaryButton key={item.kind} title={item.label} variant={occurrenceKind === item.kind ? 'primary' : 'outline'} onPress={() => setOccurrenceKindAndTitle(item.kind)} />
            ))}
          </View>
          <FormField label="Título" value={occurrenceTitle} onChangeText={setOccurrenceTitle} />
          <FormField label="Hora (opcional)" placeholder="HH:mm" value={occurrenceTime} onChangeText={setOccurrenceTime} />
          <FormField label="Notas (opcional)" multiline value={occurrenceNotes} onChangeText={setOccurrenceNotes} />
          <PrimaryButton title="Guardar ocorrência" onPress={addOccurrence} />
        </View>
      </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  disabledCalendar: { opacity: 0.45 },
  card: { padding: 18, gap: 10 },
  title: { fontSize: 17, fontWeight: '700' },
  subtitle: { fontSize: 13, lineHeight: 19, marginTop: 4, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  column: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 7 },
  chipText: { fontSize: 12, fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  summary: { borderRadius: 12, padding: 12, gap: 5, marginTop: 6 },
  summaryTitle: { fontSize: 13, fontWeight: '700' },
  summaryText: { fontSize: 12, lineHeight: 18 },
  block: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8, marginTop: 6 },
  blockHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  monthTitle: { fontSize: 16, fontWeight: '700', textTransform: 'capitalize' },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: { width: '13.5%', textAlign: 'center', fontSize: 10, fontWeight: '700' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 5 },
  dayCell: { width: '13.5%', aspectRatio: 0.85, borderWidth: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  dayNumber: { fontSize: 12, fontWeight: '600' },
  dayShift: { fontSize: 11, fontWeight: '800', marginTop: 2 },
  occurrenceDot: { position: 'absolute', width: 5, height: 5, borderRadius: 3, top: 4, right: 4 },
  selectedDay: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6, marginTop: 4 },
  occurrenceSection: { gap: 8, marginTop: 8 },
  occurrenceItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderWidth: 1, borderRadius: 10, padding: 10 },
  occurrenceText: { flex: 1, gap: 3 },
  occurrenceActions: { alignItems: 'center', gap: 8 },
  actionText: { fontSize: 11, fontWeight: '700' },
});
