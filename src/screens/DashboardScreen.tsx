import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import {
    fetchWeatherForecast,
    getDailyForecast,
    getDeviceLocation,
    getWeatherData,
    WeatherResponse
} from '../services/weatherService';
import { useAppStore } from '../store/appStore';
import { RiskAlert } from '../types';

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
  const {
    language,
    farmProfile,
    weatherData,
    soilData,
    riskAlerts,
    setWeatherData,
    setSoilData,
    setRiskAlerts,
  } = useAppStore();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [weatherForecast, setWeatherForecast] = useState<WeatherResponse | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    console.log('📊 [DASHBOARD] Loading dashboard data...');

    // Load weather data from API
    await loadWeatherData();

    // Load soil data (simulated for now)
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
  };

  const loadWeatherData = async () => {
    try {
      setLoadingWeather(true);
      console.log('🌤️ [DASHBOARD] Fetching weather data...');

      const weather = await getWeatherData();

      if (weather) {
        console.log('✅ [DASHBOARD] Weather data loaded:', weather);
        setWeatherData({
          temperature: weather.temperature,
          humidity: weather.humidity,
          rainfall: weather.rainfall,
          condition: weather.condition,
        });

        // Fetch full forecast for risk analysis
        const location = await getDeviceLocation();
        if (location) {
          const forecast = await fetchWeatherForecast(location.latitude, location.longitude);
          if (forecast) {
            setWeatherForecast(forecast);
            // Generate risk alerts based on forecast
            const risks = generateRiskAlerts(forecast);
            setRiskAlerts(risks);
          }
        }
      } else {
        console.warn('⚠️ [DASHBOARD] No weather data available, using defaults');
        // Fallback to default data
        setWeatherData({
          temperature: 28,
          humidity: 65,
          rainfall: 0,
          condition: 'Partly Cloudy',
        });
        setRiskAlerts([]);
      }
    } catch (error) {
      console.error('❌ [DASHBOARD] Error loading weather:', error);
      Alert.alert(
        'Weather Error',
        'Unable to fetch weather data. Using default values.'
      );
      // Fallback to default data
      setWeatherData({
        temperature: 28,
        humidity: 65,
        rainfall: 0,
        condition: 'Partly Cloudy',
      });
      setRiskAlerts([]);
    } finally {
      setLoadingWeather(false);
    }
  };

  const generateRiskAlerts = (forecast: WeatherResponse): RiskAlert[] => {
    const alerts: RiskAlert[] = [];
    const dailyForecast = getDailyForecast(forecast);

    console.log('🔍 [RISK] Analyzing weather forecast for risks...');

    // Check for heavy rainfall
    const heavyRainDays = dailyForecast.filter(day => day.rainfall > 10);
    if (heavyRainDays.length > 0) {
      const daysAway = dailyForecast.indexOf(heavyRainDays[0]) + 1;
      alerts.push({
        id: `rain-${Date.now()}`,
        type: 'weather',
        severity: heavyRainDays[0].rainfall > 20 ? 'high' : 'medium',
        message: `Heavy rainfall expected in ${daysAway} day${daysAway > 1 ? 's' : ''} (${heavyRainDays[0].rainfall.toFixed(1)}mm)`,
        action: 'Ensure proper drainage, avoid irrigation, protect crops from waterlogging',
        timestamp: new Date().toISOString(),
      });
    }

    // Check for extreme temperatures
    const hotDays = dailyForecast.filter(day => day.tempMax > 35);
    if (hotDays.length > 0) {
      const daysAway = dailyForecast.indexOf(hotDays[0]) + 1;
      alerts.push({
        id: `heat-${Date.now()}`,
        type: 'weather',
        severity: hotDays[0].tempMax > 40 ? 'high' : 'medium',
        message: `High temperature expected in ${daysAway} day${daysAway > 1 ? 's' : ''} (${hotDays[0].tempMax}°C)`,
        action: 'Increase irrigation frequency, provide shade for sensitive crops, monitor for heat stress',
        timestamp: new Date().toISOString(),
      });
    }

    // Check for cold temperatures
    const coldDays = dailyForecast.filter(day => day.tempMin < 10);
    if (coldDays.length > 0) {
      const daysAway = dailyForecast.indexOf(coldDays[0]) + 1;
      alerts.push({
        id: `cold-${Date.now()}`,
        type: 'weather',
        severity: coldDays[0].tempMin < 5 ? 'high' : 'medium',
        message: `Low temperature expected in ${daysAway} day${daysAway > 1 ? 's' : ''} (${coldDays[0].tempMin}°C)`,
        action: 'Protect sensitive crops, consider frost protection measures, delay planting if needed',
        timestamp: new Date().toISOString(),
      });
    }

    // Check for dry spell (no rain for multiple days)
    const dryDays = dailyForecast.filter(day => day.rainfall < 1);
    if (dryDays.length >= 4) {
      alerts.push({
        id: `drought-${Date.now()}`,
        type: 'weather',
        severity: 'medium',
        message: `Dry spell expected - No significant rainfall for ${dryDays.length} days`,
        action: 'Plan irrigation schedule, conserve water, mulch soil to retain moisture',
        timestamp: new Date().toISOString(),
      });
    }

    // Check for high humidity (pest risk)
    const humidDays = forecast.list.filter(item => item.main.humidity > 80);
    if (humidDays.length > 5) {
      alerts.push({
        id: `pest-${Date.now()}`,
        type: 'pest',
        severity: 'medium',
        message: `High humidity conditions favorable for pests and diseases`,
        action: 'Monitor crops for fungal diseases, inspect for pests, apply preventive treatments if needed',
        timestamp: new Date().toISOString(),
      });
    }

    // Check for strong winds
    const windyDays = forecast.list.filter(item => item.wind.speed > 10);
    if (windyDays.length > 3) {
      alerts.push({
        id: `wind-${Date.now()}`,
        type: 'weather',
        severity: 'low',
        message: `Strong winds expected in coming days`,
        action: 'Secure loose structures, stake tall plants, delay spraying operations',
        timestamp: new Date().toISOString(),
      });
    }

    // If no specific risks, add a positive message
    if (alerts.length === 0) {
      alerts.push({
        id: `good-${Date.now()}`,
        type: 'weather',
        severity: 'low',
        message: `Favorable weather conditions expected`,
        action: 'Good time for field operations and crop management activities',
        timestamp: new Date().toISOString(),
      });
    }

    console.log(`✅ [RISK] Generated ${alerts.length} risk alerts`);
    return alerts.slice(0, 3); // Return top 3 alerts
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high':
        return theme.colors.error;
      case 'medium':
        return theme.colors.warning;
      case 'low':
        return theme.colors.success;
      default:
        return theme.colors.textSecondary;
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high':
        return '🚨';
      case 'medium':
        return '⚠️';
      case 'low':
        return 'ℹ️';
      default:
        return '📊';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'weather':
        return '🌤️';
      case 'pest':
        return '🐛';
      case 'disease':
        return '🦠';
      case 'market':
        return '💰';
      default:
        return '📊';
    }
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
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Text style={styles.header}>{t('dashboard', language)}</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        {/* Weather Card */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(400)}
          style={styles.card}
        >
          <Text style={styles.cardTitle}>{t('weather', language)}</Text>
          {loadingWeather ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Fetching weather data...</Text>
            </View>
          ) : weatherData ? (
            <View style={styles.weatherContent}>
              <View style={styles.weatherMain}>
                <Text style={styles.temperature}>
                  {weatherData.temperature}°C
                </Text>
                <Text style={styles.condition}>
                  {weatherData.condition.charAt(0).toUpperCase() +
                    weatherData.condition.slice(1)}
                </Text>
              </View>
              <View style={styles.weatherDetails}>
                <View style={styles.weatherItem}>
                  <Text style={styles.weatherLabel}>Humidity</Text>
                  <Text style={styles.weatherValue}>
                    {weatherData.humidity}%
                  </Text>
                </View>
                <View style={styles.weatherItem}>
                  <Text style={styles.weatherLabel}>Rainfall</Text>
                  <Text style={styles.weatherValue}>
                    {weatherData.rainfall.toFixed(1)}mm
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <Text style={styles.noDataText}>Weather data unavailable</Text>
          )}
        </Animated.View>

        {/* Soil Status Card */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(400)}
          style={styles.card}
        >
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
                  <Text style={styles.nutrientValue}>
                    {soilData.phosphorus}
                  </Text>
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
          <Animated.View
            entering={FadeInDown.delay(300).duration(400)}
            style={styles.alertCard}
          >
            <View style={styles.alertHeader}>
              <Text style={styles.cardTitle}>{t('risk_alerts', language)}</Text>
              <Text style={styles.alertCount}>{riskAlerts.length}</Text>
            </View>
            {riskAlerts.map((alert, index) => (
              <View 
                key={alert.id} 
                style={[
                  styles.alertItem,
                  index < riskAlerts.length - 1 && styles.alertItemBorder
                ]}
              >
                <View style={styles.alertTop}>
                  <View style={styles.alertIconRow}>
                    <Text style={styles.alertTypeIcon}>{getTypeIcon(alert.type)}</Text>
                    <Text style={styles.alertSeverityIcon}>{getSeverityIcon(alert.severity)}</Text>
                  </View>
                  <View style={[
                    styles.severityBadge,
                    { backgroundColor: getSeverityColor(alert.severity) + '20' }
                  ]}>
                    <Text style={[
                      styles.severityText,
                      { color: getSeverityColor(alert.severity) }
                    ]}>
                      {alert.severity.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.alertMessage}>{alert.message}</Text>
                <View style={styles.alertActionContainer}>
                  <Text style={styles.alertActionLabel}>Action:</Text>
                  <Text style={styles.alertAction}>{alert.action}</Text>
                </View>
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
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  alertCount: {
    backgroundColor: theme.colors.warning,
    color: theme.colors.white,
    fontSize: theme.fontSize.sm,
    fontWeight: 'bold',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: 12,
    overflow: 'hidden',
  },
  alertItem: {
    marginBottom: theme.spacing.md,
  },
  alertItemBorder: {
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0B2',
  },
  alertTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  alertIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  alertTypeIcon: {
    fontSize: 20,
  },
  alertSeverityIcon: {
    fontSize: 18,
  },
  severityBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: 8,
  },
  severityText: {
    fontSize: theme.fontSize.xs,
    fontWeight: 'bold',
  },
  alertMessage: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    fontWeight: '500',
  },
  alertActionContainer: {
    backgroundColor: '#FFFFFF',
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    borderLeftWidth: 2,
    borderLeftColor: theme.colors.primary,
  },
  alertActionLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  alertAction: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 18,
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
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg,
  },
  loadingText: {
    marginTop: theme.spacing.sm,
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  noDataText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    paddingVertical: theme.spacing.md,
  },
});
