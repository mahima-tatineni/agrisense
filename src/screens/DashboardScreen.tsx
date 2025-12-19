import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withSpring
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';

// Animated action card component
const AnimatedActionCard = ({ action, index, onPress }: any) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.95);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(400 + index * 100).duration(400)}
      style={[styles.actionCard, animatedStyle]}
    >
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
      >
        <Text style={styles.actionIcon}>{action.icon}</Text>
        <Text style={styles.actionTitle}>{action.title}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function DashboardScreen() {
  const router = useRouter();
  const { language, farmProfile, weatherData, soilData, riskAlerts, setWeatherData, setSoilData, setRiskAlerts } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    // Simulate loading data (in production, fetch from API or local storage)
    setWeatherData({
      temperature: 28,
      humidity: 65,
      rainfall: 12,
      condition: 'Partly Cloudy',
    });

    setSoilData({
      type: 'Loamy',
      ph: 6.5,
      nitrogen: 'Medium',
      phosphorus: 'High',
      potassium: 'Medium',
      organicCarbon: 0.8,
      moisture: 45,
      lastTested: new Date().toISOString(),
    });

    setRiskAlerts([
      {
        id: '1',
        type: 'weather',
        severity: 'medium',
        message: 'Heavy rainfall expected in 3 days',
        action: 'Ensure proper drainage',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const quickActions = [
    { title: t('crop_recommendations', language), icon: '🌾', route: '/crops' },
    { title: t('water_plan', language), icon: '💧', route: '/plan' },
    { title: t('ai_chat', language), icon: '💬', route: '/chat' },
    { title: t('simulator', language), icon: '🔬', route: '/simulator' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.header}>{t('dashboard', language)}</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        {/* Weather Card */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.card}>
          <Text style={styles.cardTitle}>{t('weather', language)}</Text>
          {weatherData && (
            <View style={styles.weatherContent}>
              <View style={styles.weatherMain}>
                <Text style={styles.temperature}>{weatherData.temperature}°C</Text>
                <Text style={styles.condition}>{weatherData.condition}</Text>
              </View>
              <View style={styles.weatherDetails}>
                <View style={styles.weatherItem}>
                  <Text style={styles.weatherLabel}>Humidity</Text>
                  <Text style={styles.weatherValue}>{weatherData.humidity}%</Text>
                </View>
                <View style={styles.weatherItem}>
                  <Text style={styles.weatherLabel}>Rainfall</Text>
                  <Text style={styles.weatherValue}>{weatherData.rainfall}mm</Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Soil Status Card */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.card}>
          <Text style={styles.cardTitle}>{t('soil_status', language)}</Text>
          {soilData && (
            <View style={styles.soilContent}>
              <View style={styles.soilRow}>
                <Text style={styles.soilLabel}>Type:</Text>
                <Text style={styles.soilValue}>{soilData.type}</Text>
              </View>
              <View style={styles.soilRow}>
                <Text style={styles.soilLabel}>pH:</Text>
                <Text style={styles.soilValue}>{soilData.ph}</Text>
              </View>
              <View style={styles.soilRow}>
                <Text style={styles.soilLabel}>Moisture:</Text>
                <Text style={styles.soilValue}>{soilData.moisture}%</Text>
              </View>
              <View style={styles.nutrientRow}>
                <View style={styles.nutrientItem}>
                  <Text style={styles.nutrientLabel}>N</Text>
                  <Text style={styles.nutrientValue}>{soilData.nitrogen}</Text>
                </View>
                <View style={styles.nutrientItem}>
                  <Text style={styles.nutrientLabel}>P</Text>
                  <Text style={styles.nutrientValue}>{soilData.phosphorus}</Text>
                </View>
                <View style={styles.nutrientItem}>
                  <Text style={styles.nutrientLabel}>K</Text>
                  <Text style={styles.nutrientValue}>{soilData.potassium}</Text>
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Risk Alerts */}
        {riskAlerts.length > 0 && (
          <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.alertCard}>
            <Text style={styles.cardTitle}>{t('risk_alerts', language)}</Text>
            {riskAlerts.map((alert) => (
              <View key={alert.id} style={styles.alertItem}>
                <Text style={styles.alertMessage}>⚠️ {alert.message}</Text>
                <Text style={styles.alertAction}>{alert.action}</Text>
              </View>
            ))}
          </Animated.View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>{t('quick_actions', language)}</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action, index) => (
            <AnimatedActionCard
              key={action.route}
              action={action}
              index={index}
              onPress={() => router.push(action.route as any)}
            />
          ))}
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
  card: {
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
  alertCard: {
    backgroundColor: '#FFF3E0',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.warning,
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  weatherContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weatherMain: {
    flex: 1,
  },
  temperature: {
    fontSize: 36,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  condition: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },
  weatherDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  weatherItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  weatherLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  weatherValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: theme.colors.text,
  },
  soilContent: {},
  soilRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  soilLabel: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },
  soilValue: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
  },
  nutrientRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  nutrientItem: {
    alignItems: 'center',
  },
  nutrientLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  nutrientValue: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
  },
  alertItem: {
    marginBottom: theme.spacing.sm,
  },
  alertMessage: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    marginBottom: 4,
  },
  alertAction: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 40,
    marginBottom: theme.spacing.sm,
  },
  actionTitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    textAlign: 'center',
    fontWeight: '500',
  },
});
