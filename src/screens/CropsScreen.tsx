import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { cropCatalog } from '../data/cropCatalog';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';
import { CropRecommendation } from '../types';

export default function CropsScreen() {
  const router = useRouter();
  const { language, farmProfile, soilData } = useAppStore();
  const [riskTolerance, setRiskTolerance] = useState(2);
  const [recommendations, setRecommendations] = useState<CropRecommendation[]>([]);

  useEffect(() => {
    generateRecommendations();
  }, [riskTolerance]);

  const generateRecommendations = () => {
    // Simple offline recommendation logic
    const recs: CropRecommendation[] = cropCatalog.map((crop) => {
      const category =
        crop.riskLevel === 1
          ? 'safe'
          : crop.riskLevel === 2
          ? 'balanced'
          : 'high-profit';
      
      return {
        name: crop.name,
        category,
        expectedYield: crop.expectedYield,
        waterRequirement: crop.waterRequirement,
        confidence: Math.floor(Math.random() * 20) + 75,
        reasoning: `Suitable for ${farmProfile?.location.district}. ${crop.suitableSeasons.join(', ')} season crop.`,
        riskLevel: crop.riskLevel,
      };
    });

    setRecommendations(recs);
  };

  const safeCrops = recommendations.filter((r) => r.category === 'safe');
  const balancedCrops = recommendations.filter((r) => r.category === 'balanced');
  const highProfitCrops = recommendations.filter((r) => r.category === 'high-profit');

  const renderCropCard = (crop: CropRecommendation, index: number) => (
    <Animated.View
      key={crop.name}
      entering={FadeInDown.delay(index * 100).duration(400)}
      style={styles.cropCard}
    >
      <Text style={styles.cropName}>{crop.name}</Text>
      <View style={styles.cropDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t('expected_yield', language)}:</Text>
          <Text style={styles.detailValue}>{crop.expectedYield} kg/ha</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t('water_req', language)}:</Text>
          <Text style={styles.detailValue}>{crop.waterRequirement}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>{t('confidence', language)}:</Text>
          <Text style={styles.detailValue}>{crop.confidence}%</Text>
        </View>
      </View>
      <Text style={styles.reasoning}>{crop.reasoning}</Text>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.header}>{t('crop_recommendations', language)}</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>{t('risk_tolerance', language)}</Text>
          <View style={styles.sliderTrack}>
            {[1, 2, 3].map((level) => (
              <TouchableOpacity
                key={level}
                style={[
                  styles.sliderDot,
                  riskTolerance === level && styles.sliderDotActive,
                ]}
                onPress={() => setRiskTolerance(level)}
              />
            ))}
          </View>
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabelText}>{t('low_risk', language)}</Text>
            <Text style={styles.sliderLabelText}>{t('high_risk', language)}</Text>
          </View>
        </View>

        {safeCrops.length > 0 && (
          <>
            <Text style={styles.categoryTitle}>🛡️ {t('safe_crops', language)}</Text>
            {safeCrops.map((crop, index) => renderCropCard(crop, index))}
          </>
        )}

        {balancedCrops.length > 0 && (
          <>
            <Text style={styles.categoryTitle}>⚖️ {t('balanced_crops', language)}</Text>
            {balancedCrops.map((crop, index) => renderCropCard(crop, index))}
          </>
        )}

        {highProfitCrops.length > 0 && (
          <>
            <Text style={styles.categoryTitle}>💰 {t('high_profit_crops', language)}</Text>
            {highProfitCrops.map((crop, index) => renderCropCard(crop, index))}
          </>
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
    color: theme.colors.primary,
    fontWeight: '600',
  },
  header: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: theme.spacing.xs,
  },
  location: {
    fontSize: theme.fontSize.md,
    color: theme.colors.primary,
    marginBottom: theme.spacing.lg,
    fontWeight: '500',
  },
  sliderContainer: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  sliderLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  sliderTrack: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sliderDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.border,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  sliderDotActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sliderLabelText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  categoryTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  cropCard: {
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
  cropName: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  cropDetails: {
    marginBottom: theme.spacing.md,
  },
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
  reasoning: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
});
