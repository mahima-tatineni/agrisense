import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';
import { FertilizerPlan, WaterPlan } from '../types';

export default function PlanScreen() {
  const router = useRouter();
  const { language, farmProfile } = useAppStore();
  const [activeTab, setActiveTab] = useState<'water' | 'fertilizer'>('water');
  const [waterPlan, setWaterPlan] = useState<WaterPlan | null>(null);
  const [fertilizerPlan, setFertilizerPlan] = useState<FertilizerPlan | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = () => {
    // Sample water plan
    setWaterPlan({
      totalRequired: 1200,
      schedule: [
        {
          stage: 'Seedling',
          amount: 200,
          frequency: 'Daily',
          timing: 'Morning & Evening',
        },
        {
          stage: 'Vegetative',
          amount: 400,
          frequency: 'Every 2 days',
          timing: 'Morning',
        },
        {
          stage: 'Flowering',
          amount: 350,
          frequency: 'Every 3 days',
          timing: 'Morning',
        },
        {
          stage: 'Maturity',
          amount: 250,
          frequency: 'Weekly',
          timing: 'Morning',
        },
      ],
    });

    // Sample fertilizer plan
    setFertilizerPlan({
      schedule: [
        {
          stage: 'Basal',
          type: 'NPK 10:26:26',
          amount: 100,
          timing: 'At sowing',
        },
        {
          stage: 'Tillering',
          type: 'Urea',
          amount: 50,
          timing: '21 days after sowing',
        },
        {
          stage: 'Panicle Initiation',
          type: 'NPK 12:32:16',
          amount: 75,
          timing: '45 days after sowing',
        },
        {
          stage: 'Flowering',
          type: 'Potash',
          amount: 40,
          timing: '65 days after sowing',
        },
      ],
    });
  };

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.header}>{t('plan_title', language)}</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'water' && styles.tabActive]}
            onPress={() => setActiveTab('water')}
          >
            <Text style={[styles.tabText, activeTab === 'water' && styles.tabTextActive]}>
              💧 {t('water_schedule', language)}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'fertilizer' && styles.tabActive]}
            onPress={() => setActiveTab('fertilizer')}
          >
            <Text style={[styles.tabText, activeTab === 'fertilizer' && styles.tabTextActive]}>
              🌱 {t('fertilizer_schedule', language)}
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'water' && waterPlan && (
          <View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Total Water Required</Text>
              <Text style={styles.summaryValue}>{waterPlan.totalRequired} mm</Text>
            </View>

            {waterPlan.schedule.map((item, index) => (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 100).duration(400)}
                style={styles.scheduleCard}
              >
                <View style={styles.stageHeader}>
                  <Text style={styles.stageName}>{item.stage}</Text>
                  <Text style={styles.stageAmount}>{item.amount} mm</Text>
                </View>
                <View style={styles.scheduleDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t('frequency', language)}:</Text>
                    <Text style={styles.detailValue}>{item.frequency}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t('timing', language)}:</Text>
                    <Text style={styles.detailValue}>{item.timing}</Text>
                  </View>
                </View>
              </Animated.View>
            ))}
          </View>
        )}

        {activeTab === 'fertilizer' && fertilizerPlan && (
          <View>
            {fertilizerPlan.schedule.map((item, index) => (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 100).duration(400)}
                style={styles.scheduleCard}
              >
                <View style={styles.stageHeader}>
                  <Text style={styles.stageName}>{item.stage}</Text>
                  <Text style={styles.stageAmount}>{item.amount} kg/ha</Text>
                </View>
                <View style={styles.scheduleDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Type:</Text>
                    <Text style={styles.detailValue}>{item.type}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>{t('timing', language)}:</Text>
                    <Text style={styles.detailValue}>{item.timing}</Text>
                  </View>
                </View>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: 4,
    marginBottom: theme.spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    borderRadius: theme.borderRadius.sm,
  },
  tabActive: {
    backgroundColor: theme.colors.primary,
  },
  tabText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  tabTextActive: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  scheduleCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  stageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  stageName: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  stageAmount: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  scheduleDetails: {},
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  detailLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  detailValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: theme.colors.text,
  },
});
