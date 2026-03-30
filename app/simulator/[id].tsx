// ============================================================
// Anaxago Mobile — Investment Simulator Screen
// ============================================================

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useCampaign } from '@/src/api/hooks';
import { brand, spacing, radius, fontSize, fontWeight, shadows, Colors } from '@/src/constants/theme';
import { useColorScheme, useColors } from '@/hooks/use-color-scheme';
import { i18n } from '@/src/i18n';

type Scenario = 'low' | 'average' | 'high';

interface SimulationResult {
  periods: { year: number; low: number; average: number; high: number }[];
  capitalAtEnd: { low: number; average: number; high: number };
  generatedGain: { low: number; average: number; high: number };
  expectedRate: { low: number; average: number; high: number };
}

/** Extract a numeric rate from the targetRate label (e.g. "8,5% / an" → 8.5) */
function parseTargetRate(label: string | null): number {
  if (!label) return 6;
  const match = label.match(/([\d,\.]+)\s*%/);
  if (!match) return 6;
  return parseFloat(match[1].replace(',', '.')) || 6;
}

function runSimulation(amount: number, duration: number, rates: { low: number; avg: number; high: number }): SimulationResult {
  const scenarios: Scenario[] = ['low', 'average', 'high'];
  const rateMap = { low: rates.low / 100, average: rates.avg / 100, high: rates.high / 100 };

  const periods: SimulationResult['periods'] = [];
  const capitalAtEnd: any = {};
  const generatedGain: any = {};
  const expectedRate: any = {};

  for (let y = 0; y <= duration; y++) {
    const row: any = { year: y };
    for (const s of scenarios) {
      row[s] = Math.round(amount * Math.pow(1 + rateMap[s], y));
    }
    periods.push(row);
  }

  for (const s of scenarios) {
    capitalAtEnd[s] = periods[periods.length - 1][s];
    generatedGain[s] = capitalAtEnd[s] - amount;
    expectedRate[s] = rateMap[s] * 100;
  }

  return { periods, capitalAtEnd, generatedGain, expectedRate };
}

const DURATIONS = [3, 5, 8, 10];

export default function SimulatorScreen() {
  const styles = makeStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = useColors();
  const { data: campaign, isLoading } = useCampaign(id);

  // Derive config from real campaign data
  const avgRate = parseTargetRate(campaign?.targetRate ?? null);
  const rates = { low: Math.max(1, avgRate * 0.5), avg: avgRate, high: avgRate * 1.5 };
  const minTicket = campaign?.minimumPledge ?? 1000;
  const maxDuration = campaign?.duration ? Math.ceil(campaign.duration / 12) : 8;

  const [amountText, setAmountText] = useState(String(minTicket));
  const [duration, setDuration] = useState(() => {
    const d = maxDuration > 5 ? 8 : 3;
    return DURATIONS.includes(d) ? d : DURATIONS[0];
  });
  const [hasSimulated, setHasSimulated] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<Scenario>('average');

  const amount = parseInt(amountText.replace(/\s/g, ''), 10) || 0;
  const isValid = amount >= minTicket;

  const result = useMemo(() => {
    if (!hasSimulated || !isValid) return null;
    return runSimulation(amount, duration, rates);
  }, [hasSimulated, amount, duration, rates.avg]);

  const formatCurrency = (n: number) =>
    n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

  const maxVal = result ? Math.max(...result.periods.map((p) => p.high)) : 0;

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={brand.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>

        {/* Campaign name */}
        <Text style={[styles.campaignName, { color: colors.textSecondary }]}>
          {campaign?.title ?? ''}
        </Text>

        {/* Amount Input */}
        <View style={[styles.inputCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>{i18n.t('simulator.amountLabel')}</Text>
          <View style={[styles.inputRow, { borderColor: colors.border }]}>
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              placeholder={i18n.t('simulator.amountPlaceholder')}
              placeholderTextColor={colors.textTertiary}
            />
            <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>€</Text>
          </View>
          {amountText.length > 0 && !isValid && (
            <Text style={[styles.errorText, { color: brand.error }]}>
              {i18n.t('simulator.amountError', { min: minTicket.toLocaleString('fr-FR') })}
            </Text>
          )}
        </View>

        {/* Duration */}
        <View style={[styles.inputCard, { backgroundColor: colors.backgroundCard }]}>
          <Text style={[styles.inputLabel, { color: colors.text }]}>{i18n.t('simulator.durationLabel')}</Text>
          <View style={styles.durationRow}>
            {DURATIONS.filter((d) => d <= Math.max(maxDuration, 3)).map((d) => (
              <TouchableOpacity
                key={d}
                style={[
                  styles.durationChip,
                  duration === d
                    ? { backgroundColor: brand.accent }
                    : { backgroundColor: colors.backgroundCard, borderWidth: 1, borderColor: colors.border },
                ]}
                onPress={() => setDuration(d)}
              >
                <Text
                  style={[
                    styles.durationText,
                    { color: duration === d ? '#fff' : colors.text },
                  ]}
                >
                  {i18n.t('simulator.durationYears', { count: d })}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Run Button */}
        <TouchableOpacity
          style={[styles.runButton, !isValid && { opacity: 0.5 }]}
          onPress={() => isValid && setHasSimulated(true)}
          activeOpacity={0.9}
          disabled={!isValid}
        >
          <MaterialIcons name="calculate" size={20} color="#fff" />
          <Text style={styles.runButtonText}>{i18n.t('simulator.runSimulation')}</Text>
        </TouchableOpacity>

        {/* Results */}
        {result && (
          <View style={styles.resultsSection}>
            <Text style={[styles.resultsTitle, { color: colors.text }]}>{i18n.t('simulator.resultsTitle')}</Text>

            {/* Scenario Tabs */}
            <View style={styles.scenarioTabs}>
              {([
                { key: 'low' as Scenario, label: i18n.t('simulator.scenarioLow'), color: colors.textTertiary },
                { key: 'average' as Scenario, label: i18n.t('simulator.scenarioAverage'), color: brand.accent },
                { key: 'high' as Scenario, label: i18n.t('simulator.scenarioHigh'), color: brand.success },
              ]).map((s) => (
                <TouchableOpacity
                  key={s.key}
                  style={[
                    styles.scenarioTab,
                    selectedScenario === s.key && { borderBottomColor: s.color, borderBottomWidth: 2 },
                  ]}
                  onPress={() => setSelectedScenario(s.key)}
                >
                  <Text
                    style={[
                      styles.scenarioTabText,
                      { color: selectedScenario === s.key ? s.color : colors.textTertiary },
                    ]}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Summary Cards */}
            <View style={styles.summaryRow}>
              <View style={[styles.summaryCard, { backgroundColor: colors.backgroundCard }]}>
                <Text style={[styles.summaryValue, { color: brand.accent }]}>
                  {formatCurrency(result.capitalAtEnd[selectedScenario])}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>{i18n.t('simulator.capitalAtEnd')}</Text>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: colors.backgroundCard }]}>
                <Text style={[styles.summaryValue, { color: brand.success }]}>
                  +{formatCurrency(result.generatedGain[selectedScenario])}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.textTertiary }]}>{i18n.t('simulator.generatedGain')}</Text>
              </View>
            </View>
            <View style={[styles.rateCard, { backgroundColor: colors.backgroundCard }]}>
              <Text style={[styles.rateValue, { color: colors.text }]}>
                {result.expectedRate[selectedScenario].toFixed(1)}%
              </Text>
              <Text style={[styles.rateLabel, { color: colors.textTertiary }]}>{i18n.t('simulator.expectedRate')}</Text>
            </View>

            {/* Bar Chart */}
            <View style={[styles.chartCard, { backgroundColor: colors.backgroundCard }]}>
              <Text style={[styles.chartTitle, { color: colors.text }]}>{i18n.t('simulator.projectionChart')}</Text>
              <View style={styles.chartContainer}>
                {result.periods.filter((_, i) => i > 0).map((period) => {
                  const val = period[selectedScenario];
                  const heightPct = maxVal > 0 ? (val / maxVal) * 100 : 0;
                  const barColor =
                    selectedScenario === 'low'
                      ? colors.textTertiary
                      : selectedScenario === 'average'
                        ? brand.accent
                        : brand.success;

                  return (
                    <View key={period.year} style={styles.barColumn}>
                      <Text style={[styles.barValue, { color: colors.textSecondary }]}>
                        {(val / 1000).toFixed(0)}k
                      </Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            { height: `${Math.max(heightPct, 5)}%`, backgroundColor: barColor },
                          ]}
                        />
                      </View>
                      <Text style={[styles.barLabel, { color: colors.textTertiary }]}>
                        {period.year}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={styles.referenceLine}>
                <View style={[styles.referenceLineDash, { backgroundColor: colors.textTertiary }]} />
                <Text style={[styles.referenceText, { color: colors.textTertiary }]}>
                  {i18n.t('simulator.initialInvestment')} : {formatCurrency(amount)}
                </Text>
              </View>
            </View>

            {/* Disclaimer */}
            <View style={styles.disclaimerContainer}>
              <MaterialIcons name="info-outline" size={14} color={colors.textTertiary} />
              <Text style={[styles.disclaimerText, { color: colors.textTertiary }]}>
                {i18n.t('simulator.disclaimer')}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = () => StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: spacing.lg, paddingBottom: spacing['5xl'] },

  campaignName: { fontSize: fontSize.sm, marginBottom: spacing.lg },

  inputCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  inputLabel: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.md },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  textInput: {
    flex: 1,
    fontSize: fontSize.xl,
    fontWeight: fontWeight.bold,
    paddingVertical: spacing.md,
  },
  currencySymbol: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginLeft: spacing.sm },
  errorText: { fontSize: fontSize.xs, marginTop: spacing.xs },

  durationRow: { flexDirection: 'row', gap: spacing.sm },
  durationChip: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    alignItems: 'center',
  },
  durationText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  runButton: {
    flexDirection: 'row',
    backgroundColor: brand.accent,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  runButtonText: { color: '#fff', fontSize: fontSize.lg, fontWeight: fontWeight.bold },

  resultsSection: {},
  resultsTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.bold, marginBottom: spacing.lg },

  scenarioTabs: { flexDirection: 'row', marginBottom: spacing.lg },
  scenarioTab: { flex: 1, paddingBottom: spacing.md, alignItems: 'center' },
  scenarioTabText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium },

  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  summaryCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.card,
  },
  summaryValue: { fontSize: fontSize.xl, fontWeight: fontWeight.bold },
  summaryLabel: { fontSize: fontSize.xs, marginTop: spacing.xs, textAlign: 'center' },

  rateCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  rateValue: { fontSize: fontSize['2xl'], fontWeight: fontWeight.bold },
  rateLabel: { fontSize: fontSize.xs, marginTop: spacing.xs },

  chartCard: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.card,
  },
  chartTitle: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginBottom: spacing.lg },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 160,
    gap: spacing.xs,
  },
  barColumn: { flex: 1, alignItems: 'center', height: '100%' },
  barValue: { fontSize: 9, marginBottom: 4 },
  barTrack: { flex: 1, width: '70%', justifyContent: 'flex-end', borderRadius: radius.xs, overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: radius.xs },
  barLabel: { fontSize: 10, marginTop: 4 },
  referenceLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  referenceLineDash: { height: 1, width: 20 },
  referenceText: { fontSize: fontSize.xs },

  disclaimerContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    paddingTop: spacing.md,
  },
  disclaimerText: { flex: 1, fontSize: fontSize.xs, lineHeight: 18 },
});
