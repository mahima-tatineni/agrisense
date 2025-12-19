import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import RNPickerSelect from 'react-native-picker-select';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { cropCatalog } from '../data/cropCatalog';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';
import { SimulationResult } from '../types';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const waterLevels = ['Low', 'Medium', 'High', 'Very High'];

export default function SimulatorScreen() {
  const router = useRouter();
  const { language, farmProfile } = useAppStore();
  const [selectedCrop, setSelectedCrop] = useState('');
  const [sowingMonth, setSowingMonth] = useState('');
  const [waterAvailability, setWaterAvailability] = useState('');
  const [result, setResult] = useState<SimulationResult | null>(null);

  const runSimulation = () => {
    if (!selectedCrop || !sowingMonth || !waterAvailability) return;

    const crop = cropCatalog.find((c) => c.name === selectedCrop);
    if (!crop) return;

    // Simple simulation logic
    const baseYield = crop.expectedYield;
    const waterMatch = crop.waterRequirement === waterAvailability;
    const yieldMultiplier = waterMatch ? 1.0 : 0.7;
    const yieldEstimate = Math.floor(baseYield * yieldMultiplier);

    const riskPercentage = crop.riskLevel * 15 + (waterMatch ? 0 : 20);
    const healthScore = Math.min(100, Math.floor(100 - riskPercentage + Math.random() * 10));

    const analysis = `Simulation for ${selectedCrop} in ${farmProfile?.location.district}. ` +
      `Sowing in ${sowingMonth} with ${waterAvailability} water availability. ` +
      `${waterMatch ? 'Water availability matches crop requirements.' : 'Water availability may not be optimal.'} ` +
      `Expected yield: ${yieldEstimate} kg/ha with ${riskPercentage}% risk.`;

    setResult({
      crop: selectedCrop,
      sowingMonth,
      waterAvailability,
      yieldEstimate,
      riskPercentage,
      healthScore,
      analysis,
    });
  };

  const cropOptions = cropCatalog.map((c) => ({ label: c.name, value: c.name }));
  const monthOptions = months.map((m) => ({ label: m, value: m }));
  const waterOptions = waterLevels.map((w) => ({ label: w, value: w }));

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.header}>{t('simulator_title', language)}</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        <View style={styles.inputCard}>
          <View style={styles.pickerContainer}>
            <Text style={styles.label}>{t('select_crop', language)}</Text>
            <View style={styles.pickerWrapper}>
              <RNPickerSelect
                onValueChange={setSelectedCrop}
                items={cropOptions}
                placeholder={{ label: t('select_crop', language), value: '' }}
                style={pickerSelectStyles}
                value={selectedCrop}
              />
            </View>
          </View>

          <View style={styles.pickerContainer}>
            <Text style={styles.label}>{t('sowing_month', language)}</Text>
            <View style={styles.pickerWrapper}>
              <RNPickerSelect
                onValueChange={setSowingMonth}
                items={monthOptions}
                placeholder={{ label: t('sowing_month', language), value: '' }}
                style={pickerSelectStyles}
                value={sowingMonth}
              />
            </View>
          </View>

          <View style={styles.pickerContainer}>
            <Text style={styles.label}>{t('water_availability', language)}</Text>
            <View style={styles.pickerWrapper}>
              <RNPickerSelect
                onValueChange={setWaterAvailability}
                items={waterOptions}
                placeholder={{ label: t('water_availability', language), value: '' }}
                style={pickerSelectStyles}
                value={waterAvailability}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.button,
              (!selectedCrop || !sowingMonth || !waterAvailability) && styles.buttonDisabled,
            ]}
            onPress={runSimulation}
            disabled={!selectedCrop || !sowingMonth || !waterAvailability}
          >
            <Text style={styles.buttonText}>{t('run_simulation', language)}</Text>
          </TouchableOpacity>
        </View>

        {result && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.resultCard}>
            <Text style={styles.resultTitle}>Simulation Results</Text>

            <View style={styles.gaugeContainer}>
              <View style={styles.gauge}>
                <Text style={styles.gaugeValue}>{result.yieldEstimate}</Text>
                <Text style={styles.gaugeLabel}>{t('yield_estimate', language)} (kg/ha)</Text>
              </View>
              <View style={styles.gauge}>
                <Text style={[styles.gaugeValue, { color: theme.colors.warning }]}>
                  {result.riskPercentage}%
                </Text>
                <Text style={styles.gaugeLabel}>{t('risk_percentage', language)}</Text>
              </View>
              <View style={styles.gauge}>
                <Text style={[styles.gaugeValue, { color: theme.colors.success }]}>
                  {result.healthScore}
                </Text>
                <Text style={styles.gaugeLabel}>{t('health_score', language)}</Text>
              </View>
            </View>

            <View style={styles.analysisBox}>
              <Text style={styles.analysisText}>{result.analysis}</Text>
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
    paddingTop: 60,
  },
  backButton: {
    marginBottom: theme.spacing.md,
  },
  backText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textLight,
  },
  header: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  location: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.lg,
  },
  inputCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  pickerContainer: {
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  pickerWrapper: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    marginTop: theme.spacing.md,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
  },
  resultCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
  },
  resultTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  gaugeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.lg,
  },
  gauge: {
    alignItems: 'center',
  },
  gaugeValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  gaugeLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  analysisBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },
  analysisText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 20,
  },
});

const pickerSelectStyles = StyleSheet.create({
  inputIOS: {
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: theme.colors.text,
  },
  inputAndroid: {
    fontSize: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    color: theme.colors.text,
  },
});
