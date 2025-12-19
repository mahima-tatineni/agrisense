import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { API_CONFIG } from '../config/api';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';

interface CropRecommendation {
  crop: string;
  suitability: string;
  reason: string;
  expected_yield: string;
}

interface DatasetResult {
  found: boolean;
  location: string;
  soil_summary: {
    avg_pH: number;
    avg_nitrogen: number;
    avg_phosphorus: number;
    avg_potassium: number;
    avg_temperature: number;
    avg_rainfall: number;
    avg_humidity: number;
  };
  recommendations: CropRecommendation[];
  data_points: number;
}

export default function CropsScreen() {
  const router = useRouter();
  const { language, farmProfile } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [datasetResult, setDatasetResult] = useState<DatasetResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      const location = `${farmProfile?.location.district}, ${farmProfile?.location.state}`;
      
      console.log('🌾 [CROPS] Fetching recommendations for:', location);

      const response = await fetch(`${API_CONFIG.BASE_URL}/query-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: 'What crops should I plant? Give me recommendations.',
          farm_state: {
            location: location,
            water: farmProfile?.waterAvailability || 'Medium',
            season: getCurrentSeason(),
          },
          language: language,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ [CROPS] Response received:', data);

      if (data.dataset_result && data.dataset_result.found) {
        setDatasetResult(data.dataset_result);
      } else {
        setError('No data available for your location. Showing general recommendations.');
        // Use fallback data
        setDatasetResult({
          found: true,
          location: location,
          soil_summary: {
            avg_pH: 7.0,
            avg_nitrogen: 200,
            avg_phosphorus: 15,
            avg_potassium: 200,
            avg_temperature: 25,
            avg_rainfall: 100,
            avg_humidity: 60,
          },
          recommendations: [
            {
              crop: 'Rice',
              suitability: 'Medium',
              reason: 'General recommendation for your region',
              expected_yield: '3-4 tons/acre',
            },
            {
              crop: 'Maize',
              suitability: 'Medium',
              reason: 'Versatile crop suitable for various conditions',
              expected_yield: '3-4 tons/acre',
            },
          ],
          data_points: 0,
        });
      }
    } catch (err) {
      console.error('❌ [CROPS] Error fetching recommendations:', err);
      setError('Unable to fetch recommendations. Please check your connection.');
      Alert.alert(
        'Connection Error',
        'Unable to fetch crop recommendations. Please check your internet connection and try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const getCurrentSeason = () => {
    const month = new Date().getMonth() + 1;
    if (month >= 6 && month <= 10) return 'Kharif';
    if (month >= 11 || month <= 2) return 'Rabi';
    return 'Zaid';
  };

  const getSuitabilityColor = (suitability: string) => {
    switch (suitability.toLowerCase()) {
      case 'high':
        return theme.colors.success;
      case 'medium':
        return theme.colors.warning;
      case 'low':
        return theme.colors.error;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getSuitabilityIcon = (suitability: string) => {
    switch (suitability.toLowerCase()) {
      case 'high':
        return '🌟';
      case 'medium':
        return '⚖️';
      case 'low':
        return '⚠️';
      default:
        return '📊';
    }
  };

  const renderCropCard = (crop: CropRecommendation, index: number) => (
    <Animated.View
      key={`${crop.crop}-${index}`}
      entering={FadeInDown.delay(index * 100).duration(400)}
      style={styles.cropCard}
    >
      <View style={styles.cropHeader}>
        <Text style={styles.cropName}>{crop.crop}</Text>
        <View style={[styles.suitabilityBadge, { backgroundColor: getSuitabilityColor(crop.suitability) + '20' }]}>
          <Text style={[styles.suitabilityText, { color: getSuitabilityColor(crop.suitability) }]}>
            {getSuitabilityIcon(crop.suitability)} {crop.suitability}
          </Text>
        </View>
      </View>
      
      <View style={styles.cropDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Expected Yield:</Text>
          <Text style={styles.detailValue}>{crop.expected_yield}</Text>
        </View>
      </View>
      
      <Text style={styles.reasoning}>{crop.reason}</Text>
    </Animated.View>
  );

  const renderSoilInfo = () => {
    if (!datasetResult?.soil_summary) return null;

    const soil = datasetResult.soil_summary;

    return (
      <Animated.View entering={FadeInDown.duration(400)} style={styles.soilCard}>
        <Text style={styles.soilTitle}>📊 Soil & Climate Analysis</Text>
        <Text style={styles.soilSubtitle}>
          Based on {datasetResult.data_points} data points from your region
        </Text>
        
        <View style={styles.soilGrid}>
          <View style={styles.soilItem}>
            <Text style={styles.soilLabel}>pH Level</Text>
            <Text style={styles.soilValue}>{soil.avg_pH}</Text>
          </View>
          <View style={styles.soilItem}>
            <Text style={styles.soilLabel}>Temperature</Text>
            <Text style={styles.soilValue}>{soil.avg_temperature}°C</Text>
          </View>
          <View style={styles.soilItem}>
            <Text style={styles.soilLabel}>Rainfall</Text>
            <Text style={styles.soilValue}>{soil.avg_rainfall} mm</Text>
          </View>
          <View style={styles.soilItem}>
            <Text style={styles.soilLabel}>Humidity</Text>
            <Text style={styles.soilValue}>{soil.avg_humidity}%</Text>
          </View>
          <View style={styles.soilItem}>
            <Text style={styles.soilLabel}>Nitrogen</Text>
            <Text style={styles.soilValue}>{soil.avg_nitrogen} mg/kg</Text>
          </View>
          <View style={styles.soilItem}>
            <Text style={styles.soilLabel}>Phosphorus</Text>
            <Text style={styles.soilValue}>{soil.avg_phosphorus} mg/kg</Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Analyzing soil and climate data...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.header}>{t('crop_recommendations', language)}</Text>
        <Text style={styles.location}>
          📍 {datasetResult?.location || `${farmProfile?.location.district}, ${farmProfile?.location.state}`}
        </Text>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
          </View>
        )}

        {renderSoilInfo()}

        <View style={styles.recommendationsHeader}>
          <Text style={styles.categoryTitle}>🌾 Recommended Crops</Text>
          <TouchableOpacity onPress={fetchRecommendations} style={styles.refreshButton}>
            <Text style={styles.refreshText}>🔄 Refresh</Text>
          </TouchableOpacity>
        </View>

        {datasetResult?.recommendations && datasetResult.recommendations.length > 0 ? (
          datasetResult.recommendations.map((crop, index) => renderCropCard(crop, index))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No recommendations available</Text>
            <TouchableOpacity onPress={fetchRecommendations} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            💡 Recommendations based on real agricultural data from your region
          </Text>
        </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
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
  errorBanner: {
    backgroundColor: '#FFF3CD',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning,
  },
  errorText: {
    fontSize: theme.fontSize.sm,
    color: '#856404',
  },
  soilCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  soilTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  soilSubtitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  soilGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  soilItem: {
    width: '48%',
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.sm,
  },
  soilLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  soilValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  recommendationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  categoryTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
  },
  refreshButton: {
    padding: theme.spacing.sm,
  },
  refreshText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: '600',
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
  cropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  cropName: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
    flex: 1,
  },
  suitabilityBadge: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.lg,
  },
  suitabilityText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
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
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  emptyText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
  },
  retryButtonText: {
    color: theme.colors.white,
    fontSize: theme.fontSize.md,
    fontWeight: '600',
  },
  footer: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
  },
  footerText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
});
