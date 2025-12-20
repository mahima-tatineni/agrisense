import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import Animated, {
    FadeInDown,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import {
    convertToLegacyFormat,
    fetchWeatherForecast,
    getDailyForecast,
    getDeviceLocation,
    getWeatherData,
    WeatherResponse
} from '../services/weatherService';
import { useAppStore } from '../store/appStore';
import { RiskAlert } from '../types';

export default function DashboardScreen() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  const {
    language,
    farmProfile,
    weatherData,
    soilData,
    riskAlerts,
    cachedLocation,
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

      // Check if we have cached location, if not try to get it
      let location = cachedLocation;
      
      if (!location) {
        console.log('📍 [DASHBOARD] No cached location, attempting to fetch...');
        location = await getDeviceLocation();
        
        if (location) {
          // Cache the location for future use
          useAppStore.getState().setCachedLocation(location);
          console.log('✅ [DASHBOARD] Location fetched and cached:', location);
        } else {
          console.warn('⚠️ [DASHBOARD] Could not get location, using default');
        }
      } else {
        console.log('✅ [DASHBOARD] Using cached location:', cachedLocation);
      }

      // Use cached location from store (or newly fetched)
      const weather = await getWeatherData(location);

      if (weather) {
        console.log('✅ [DASHBOARD] Weather data loaded:', weather);
        setWeatherData({
          temperature: weather.temperature,
          humidity: weather.humidity,
          rainfall: weather.rainfall,
          condition: weather.condition,
        });

        // Fetch full forecast for risk analysis
        const location = cachedLocation || (await getDeviceLocation());
        if (location) {
          const forecast = await fetchWeatherForecast(location.latitude, location.longitude);
          if (forecast) {
            // Convert Meteosource format to legacy format for risk analysis
            const legacyForecast = convertToLegacyFormat(forecast);
            setWeatherForecast(legacyForecast);
            // Generate risk alerts based on forecast
            const risks = generateRiskAlerts(legacyForecast);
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
    
    // Check if forecast data exists
    if (!forecast || !forecast.list || forecast.list.length === 0) {
      console.warn('⚠️ [RISK] No forecast data available for risk analysis');
      return [{
        id: `info-${Date.now()}`,
        type: 'weather',
        severity: 'low',
        message: 'Weather data unavailable',
        action: 'Check back later for weather-based recommendations',
        timestamp: new Date().toISOString(),
      }];
    }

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

    // Check for high humidity (pest risk) - safely access list
    try {
      const humidDays = forecast.list.filter(item => item?.main?.humidity > 80);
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
    } catch (e) {
      console.warn('⚠️ [RISK] Could not analyze humidity data');
    }

    // Check for strong winds - safely access list
    try {
      const windyDays = forecast.list.filter(item => item?.wind?.speed > 10);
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
    } catch (e) {
      console.warn('⚠️ [RISK] Could not analyze wind data');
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

  if (!fontsLoaded) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#ebd5ab" />
      </View>
    );
  }

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <Text style={styles.header}>{t('dashboard', language)}</Text>

        {/* Main Weather Display */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(400)}
          style={styles.mainWeatherSection}
        >
          {loadingWeather ? (
            <ActivityIndicator size="large" color="#ebd5ab" />
          ) : weatherData ? (
            <>
              <Text style={styles.mainTemperature}>
                {weatherData.temperature}°C
              </Text>
              <View style={styles.mainWeatherRight}>
                <Text style={styles.mainCondition}>
                  {weatherData.condition.charAt(0).toUpperCase() +
                    weatherData.condition.slice(1)}
                </Text>
                <Text style={styles.mainWeatherDetail}>
                  Humidity {weatherData.humidity}%
                </Text>
                <Text style={styles.mainWeatherDetail}>
                  Rainfall {weatherData.rainfall.toFixed(1)}%
                </Text>
              </View>
            </>
          ) : null}
        </Animated.View>

        {/* Three Metric Cards */}
        <View style={styles.metricsRow}>
          <Animated.View
            entering={FadeInDown.delay(200).duration(400)}
            style={styles.metricCard}
          >
            <Feather name="thermometer" size={24} color="#ebd5ab" style={{ marginBottom: 4 }} />
            <Text style={styles.metricLabel}>Temperature</Text>
            <Text style={styles.metricValue}>
              {weatherData?.temperature || 23}°C
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(250).duration(400)}
            style={styles.metricCard}
          >
            <Feather name="wind" size={24} color="#ebd5ab" style={{ marginBottom: 4 }} />
            <Text style={styles.metricLabel}>Wind</Text>
            <Text style={styles.metricValue}>
              {weatherData?.temperature || 23}°C
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(300).duration(400)}
            style={styles.metricCard}
          >
            <Feather name="cloud-rain" size={24} color="#ebd5ab" style={{ marginBottom: 4 }} />
            <Text style={styles.metricLabel}>Rainfall</Text>
            <Text style={styles.metricValue}>
              {weatherData?.temperature || 23}°C
            </Text>
          </Animated.View>
        </View>

        {/* Moisture Level Card */}
        <Animated.View
          entering={FadeInDown.delay(350).duration(400)}
          style={styles.moistureCard}
        >
          <View style={styles.moistureCircle}>
            <Text style={styles.moisturePercentage}>
              {soilData?.moisture || 75}%
            </Text>
          </View>
          <View style={styles.moistureInfo}>
            <Text style={styles.moistureTitle}>Moisture Level</Text>
            <Text style={styles.moistureSubtitle}>Optimum Range</Text>
          </View>
        </Animated.View>

        {/* Soil Status Card */}
        <Animated.View
          entering={FadeInDown.delay(400).duration(400)}
          style={styles.soilCard}
        >
          <Text style={styles.soilTitle}>Soil Status</Text>

          {/* NPK Nutrients */}
          <View style={styles.npkRow}>
            <View style={styles.npkItem}>
              <Text style={styles.npkLabel}>Nitrogen</Text>
              <Text style={[styles.npkStatus, { color: '#248143' }]}>High</Text>
              <View style={styles.npkBarBg}>
                <View style={[styles.npkBarFill, { width: '55%', backgroundColor: '#248143' }]} />
              </View>
            </View>

            <View style={styles.npkItem}>
              <Text style={styles.npkLabel}>Phosphorous</Text>
              <Text style={[styles.npkStatus, { color: '#ffec19' }]}>High</Text>
              <View style={styles.npkBarBg}>
                <View style={[styles.npkBarFill, { width: '55%', backgroundColor: '#ffec19' }]} />
              </View>
            </View>

            <View style={styles.npkItem}>
              <Text style={styles.npkLabel}>Potassium</Text>
              <Text style={[styles.npkStatus, { color: '#d03f3f' }]}>High</Text>
              <View style={styles.npkBarBg}>
                <View style={[styles.npkBarFill, { width: '55%', backgroundColor: '#d03f3f' }]} />
              </View>
            </View>
          </View>

          {/* Soil pH */}
          <View style={styles.phSection}>
            <Text style={styles.phLabel}>Soil pH</Text>
            <Text style={styles.phValue}>
              {soilData?.ph || 6.5} Neutral
            </Text>
          </View>
          <View style={styles.phBarBg}>
            <View style={[styles.phBarFill, { width: '70%' }]} />
          </View>
        </Animated.View>

        {/* Risk Alerts */}
        {riskAlerts.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(450).duration(400)}
            style={styles.riskCard}
          >
            <Text style={styles.riskTitle}>Risk Alerts</Text>
            {riskAlerts.map((alert, index) => (
              <View key={alert.id} style={styles.riskItem}>
                <Text style={styles.riskIcon}>{getTypeIcon(alert.type)}</Text>
                <View style={styles.riskContent}>
                  <Text style={styles.riskMessage}>{alert.message}</Text>
                  <Text style={styles.riskAction}>{alert.action}</Text>
                </View>
              </View>
            ))}
          </Animated.View>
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
    padding: 20,
    paddingTop: 60,
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
    marginBottom: 20,
  },
  // Main Weather Section
  mainWeatherSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  mainTemperature: {
    fontSize: 64,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
  },
  mainWeatherRight: {
    marginLeft: 20,
  },
  mainCondition: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
    marginBottom: 4,
  },
  mainWeatherDetail: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#1b211a',
  },
  // Metrics Row
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  metricCard: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    width: '31%',
    height: 122,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  metricLabel: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    textAlign: 'center',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  // Moisture Card
  moistureCard: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    height: 122,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  moistureCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 10,
    borderColor: '#8bae66',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
  },
  moisturePercentage: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  moistureInfo: {
    flex: 1,
  },
  moistureTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 4,
  },
  moistureSubtitle: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
  },
  // Soil Card
  soilCard: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  soilTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 16,
  },
  npkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  npkItem: {
    width: '31%',
    borderWidth: 1,
    borderColor: '#8bae66',
    borderRadius: 20,
    padding: 12,
    height: 76,
  },
  npkLabel: {
    fontSize: 12,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    marginBottom: 2,
  },
  npkStatus: {
    fontSize: 8,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    marginBottom: 4,
  },
  npkBarBg: {
    height: 10,
    backgroundColor: 'rgba(123, 123, 123, 0.5)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  npkBarFill: {
    height: 10,
    borderRadius: 5,
  },
  phSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  phLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  phValue: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  phBarBg: {
    height: 10,
    backgroundColor: 'rgba(128, 128, 128, 0.5)',
    borderRadius: 5,
    overflow: 'hidden',
  },
  phBarFill: {
    height: 10,
    backgroundColor: '#248143',
    borderRadius: 5,
  },
  // Risk Card
  riskCard: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  riskTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 16,
  },
  riskItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  riskIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  riskContent: {
    flex: 1,
  },
  riskMessage: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    marginBottom: 4,
  },
  riskAction: {
    fontSize: 12,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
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
