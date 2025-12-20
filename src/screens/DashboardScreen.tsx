import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Animated, {
  FadeInDown,
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import {
  SoilData as CsvSoilData,
  estimateMoisture,
  getAllLocations,
  getClosestSoilData,
  getNitrogenLevel,
  getPhCategory,
  getPhosphorusLevel,
  getPotassiumLevel
} from '../services/soilService';
import {
  convertToLegacyFormat,
  fetchWeatherForecast,
  getDailyForecast,
  getDeviceLocation,
  getWeatherData,
  MeteosourceResponse,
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
  const [csvSoilData, setCsvSoilData] = useState<CsvSoilData | null>(null);
  const [loadingSoil, setLoadingSoil] = useState(true);
  const [availableLocations, setAvailableLocations] = useState<Array<{ state: string; district: string; latitude: number; longitude: number }>>([]);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ state: string; district: string; latitude: number; longitude: number } | null>(null);
  const [useDeviceLocation, setUseDeviceLocation] = useState(true);

  useEffect(() => {
    loadDashboardData();
    loadAvailableLocations();
  }, []);

  useEffect(() => {
    // Reload data when location changes
    if (selectedLocation && !useDeviceLocation) {
      loadDashboardData();
    }
  }, [selectedLocation, useDeviceLocation]);

  const loadAvailableLocations = async () => {
    const locations = await getAllLocations();
    setAvailableLocations(locations);
  };

  const handleLocationSelect = (location: { state: string; district: string; latitude: number; longitude: number }) => {
    setSelectedLocation(location);
    setUseDeviceLocation(false);
    setShowLocationPicker(false);
  };

  const handleUseDeviceLocation = () => {
    setUseDeviceLocation(true);
    setSelectedLocation(null);
    setShowLocationPicker(false);
    loadDashboardData();
  };

  const loadDashboardData = async () => {
    console.log('📊 [DASHBOARD] Loading dashboard data...');

    // Load weather data from API
    await loadWeatherData();

    // Load soil data from CSV based on location
    await loadSoilData();
  };

  const loadSoilData = async () => {
    try {
      setLoadingSoil(true);
      console.log('🌱 [DASHBOARD] Fetching soil data from CSV...');

      // Use selected location or device location
      let location;
      if (!useDeviceLocation && selectedLocation) {
        location = {
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude
        };
        console.log(`📍 [DASHBOARD] Using selected location: ${selectedLocation.district}, ${selectedLocation.state}`);
      } else {
        location = cachedLocation || (await getDeviceLocation());
      }
      
      if (!location) {
        console.warn('⚠️ [DASHBOARD] No location available for soil data');
        // Use default soil data
        setSoilData({
          type: 'Loamy',
          ph: 6.5,
          nitrogen: 'Medium',
          phosphorus: 'Medium',
          potassium: 'Medium',
          organicCarbon: 0.8,
          moisture: 45,
          lastTested: new Date().toISOString(),
        });
        return;
      }

      // Get current month
      const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
      
      // Fetch closest soil data from CSV
      const closestSoil = await getClosestSoilData(
        location.latitude,
        location.longitude,
        currentMonth
      );

      if (closestSoil) {
        setCsvSoilData(closestSoil);
        
        // Get NPK levels
        const nLevel = getNitrogenLevel(closestSoil.nitrogen_mgkg);
        const pLevel = getPhosphorusLevel(closestSoil.phosphorus_mgkg);
        const kLevel = getPotassiumLevel(closestSoil.potassium_mgkg);
        const phCategory = getPhCategory(closestSoil.soil_pH);
        const moisture = estimateMoisture(closestSoil.soil_texture, closestSoil.rainfall_mm);

        // Update store with CSV data
        setSoilData({
          type: closestSoil.soil_type,
          ph: closestSoil.soil_pH,
          nitrogen: nLevel.level,
          phosphorus: pLevel.level,
          potassium: kLevel.level,
          organicCarbon: closestSoil.organic_carbon_pct,
          moisture: moisture,
          lastTested: new Date().toISOString(),
        });

        console.log(`✅ [DASHBOARD] Soil data loaded from ${closestSoil.district}, ${closestSoil.state}`);
      } else {
        console.warn('⚠️ [DASHBOARD] No soil data found, using defaults');
        setSoilData({
          type: 'Loamy',
          ph: 6.5,
          nitrogen: 'Medium',
          phosphorus: 'Medium',
          potassium: 'Medium',
          organicCarbon: 0.8,
          moisture: 45,
          lastTested: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error('❌ [DASHBOARD] Error loading soil data:', error);
      // Fallback to default
      setSoilData({
        type: 'Loamy',
        ph: 6.5,
        nitrogen: 'Medium',
        phosphorus: 'Medium',
        potassium: 'Medium',
        organicCarbon: 0.8,
        moisture: 45,
        lastTested: new Date().toISOString(),
      });
    } finally {
      setLoadingSoil(false);
    }
  };

  const loadWeatherData = async () => {
    try {
      setLoadingWeather(true);
      console.log('🌤️ [DASHBOARD] Fetching weather data...');

      // Use selected location or device location
      let location;
      if (!useDeviceLocation && selectedLocation) {
        location = {
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude
        };
      } else {
        location = cachedLocation;
        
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
          windSpeed: weather.windSpeed,
        });

        // Fetch full forecast for risk analysis
        if (location) {
          const forecast = await fetchWeatherForecast(location.latitude, location.longitude);
          if (forecast) {
            // Convert Meteosource format to legacy format for risk analysis
            const legacyForecast = convertToLegacyFormat(forecast);
            setWeatherForecast(legacyForecast);
            // Generate risk alerts based on forecast (use original Meteosource format)
            const risks = generateRiskAlerts(forecast);
            setRiskAlerts(risks);
          }
        }
      } else {
        console.warn('⚠️ [DASHBOARD] No weather data available, using CSV fallback');
        // Fallback to CSV data if available
        if (csvSoilData) {
          console.log('✅ [DASHBOARD] Using temperature from CSV dataset');
          setWeatherData({
            temperature: csvSoilData.avg_temperature_C,
            humidity: csvSoilData.humidity_pct,
            rainfall: csvSoilData.rainfall_mm,
            condition: 'Partly Cloudy',
            windSpeed: csvSoilData.wind_speed_kmh,
          });
        } else {
          // Final fallback to default data
          setWeatherData({
            temperature: 28,
            humidity: 65,
            rainfall: 0,
            condition: 'Partly Cloudy',
          });
        }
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

  const generateRiskAlerts = (forecast: MeteosourceResponse): RiskAlert[] => {
    const alerts: RiskAlert[] = [];
    
    // Check if forecast data exists
    if (!forecast || !forecast.data || forecast.data.length === 0) {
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

    // Check for high humidity (pest risk) - use Meteosource data
    try {
      const humidDays = forecast.data.filter(item => item?.humidity > 80);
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

    // Check for strong winds - use Meteosource data
    try {
      const windyDays = forecast.data.filter(item => item?.wind?.speed > 10);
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
        {/* Header with Location Switcher */}
        <View style={styles.headerContainer}>
          <Text style={styles.header}>{t('dashboard', language)}</Text>
          <TouchableOpacity 
            style={styles.locationButton}
            onPress={() => setShowLocationPicker(true)}
          >
            <Feather name="map-pin" size={16} color="#1b211a" />
            <Text style={styles.locationButtonText}>
              {useDeviceLocation 
                ? 'Current Location' 
                : `${selectedLocation?.district}, ${selectedLocation?.state}`}
            </Text>
            <Feather name="chevron-down" size={16} color="#1b211a" />
          </TouchableOpacity>
        </View>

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
              {weatherData?.windSpeed || 5} km/h
            </Text>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(300).duration(400)}
            style={styles.metricCard}
          >
            <Feather name="cloud-rain" size={24} color="#ebd5ab" style={{ marginBottom: 4 }} />
            <Text style={styles.metricLabel}>Rainfall</Text>
            <Text style={styles.metricValue}>
              {weatherData?.rainfall?.toFixed(1) || 0} mm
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

          {loadingSoil ? (
            <ActivityIndicator size="small" color="#ebd5ab" style={{ marginVertical: 20 }} />
          ) : csvSoilData ? (
            <>
              {/* NPK Nutrients */}
              <View style={styles.npkRow}>
                <View style={styles.npkItem}>
                  <Text style={styles.npkLabel}>Nitrogen</Text>
                  <Text style={[styles.npkStatus, { color: getNitrogenLevel(csvSoilData.nitrogen_mgkg).color }]}>
                    {getNitrogenLevel(csvSoilData.nitrogen_mgkg).level}
                  </Text>
                  <View style={styles.npkBarBg}>
                    <View style={[
                      styles.npkBarFill,
                      {
                        width: `${getNitrogenLevel(csvSoilData.nitrogen_mgkg).percentage}%`,
                        backgroundColor: getNitrogenLevel(csvSoilData.nitrogen_mgkg).color
                      }
                    ]} />
                  </View>
                </View>

                <View style={styles.npkItem}>
                  <Text style={styles.npkLabel}>Phosphorous</Text>
                  <Text style={[styles.npkStatus, { color: getPhosphorusLevel(csvSoilData.phosphorus_mgkg).color }]}>
                    {getPhosphorusLevel(csvSoilData.phosphorus_mgkg).level}
                  </Text>
                  <View style={styles.npkBarBg}>
                    <View style={[
                      styles.npkBarFill,
                      {
                        width: `${getPhosphorusLevel(csvSoilData.phosphorus_mgkg).percentage}%`,
                        backgroundColor: getPhosphorusLevel(csvSoilData.phosphorus_mgkg).color
                      }
                    ]} />
                  </View>
                </View>

                <View style={styles.npkItem}>
                  <Text style={styles.npkLabel}>Potassium</Text>
                  <Text style={[styles.npkStatus, { color: getPotassiumLevel(csvSoilData.potassium_mgkg).color }]}>
                    {getPotassiumLevel(csvSoilData.potassium_mgkg).level}
                  </Text>
                  <View style={styles.npkBarBg}>
                    <View style={[
                      styles.npkBarFill,
                      {
                        width: `${getPotassiumLevel(csvSoilData.potassium_mgkg).percentage}%`,
                        backgroundColor: getPotassiumLevel(csvSoilData.potassium_mgkg).color
                      }
                    ]} />
                  </View>
                </View>
              </View>

              {/* Soil pH */}
              <View style={styles.phSection}>
                <Text style={styles.phLabel}>Soil pH</Text>
                <Text style={styles.phValue}>
                  {csvSoilData.soil_pH.toFixed(1)} {getPhCategory(csvSoilData.soil_pH)}
                </Text>
              </View>
              <View style={styles.phBarBg}>
                <View style={[
                  styles.phBarFill,
                  {
                    width: `${Math.min((csvSoilData.soil_pH / 14) * 100, 100)}%`,
                    backgroundColor: csvSoilData.soil_pH < 6.5 ? '#d03f3f' : csvSoilData.soil_pH <= 7.5 ? '#248143' : '#ffec19'
                  }
                ]} />
              </View>
            </>
          ) : (
            <>
              {/* Fallback NPK Display */}
              <View style={styles.npkRow}>
                <View style={styles.npkItem}>
                  <Text style={styles.npkLabel}>Nitrogen</Text>
                  <Text style={[styles.npkStatus, { color: '#ffec19' }]}>Medium</Text>
                  <View style={styles.npkBarBg}>
                    <View style={[styles.npkBarFill, { width: '50%', backgroundColor: '#ffec19' }]} />
                  </View>
                </View>

                <View style={styles.npkItem}>
                  <Text style={styles.npkLabel}>Phosphorous</Text>
                  <Text style={[styles.npkStatus, { color: '#ffec19' }]}>Medium</Text>
                  <View style={styles.npkBarBg}>
                    <View style={[styles.npkBarFill, { width: '50%', backgroundColor: '#ffec19' }]} />
                  </View>
                </View>

                <View style={styles.npkItem}>
                  <Text style={styles.npkLabel}>Potassium</Text>
                  <Text style={[styles.npkStatus, { color: '#ffec19' }]}>Medium</Text>
                  <View style={styles.npkBarBg}>
                    <View style={[styles.npkBarFill, { width: '50%', backgroundColor: '#ffec19' }]} />
                  </View>
                </View>
              </View>

              {/* Soil pH */}
              <View style={styles.phSection}>
                <Text style={styles.phLabel}>Soil pH</Text>
                <Text style={styles.phValue}>6.5 Neutral</Text>
              </View>
              <View style={styles.phBarBg}>
                <View style={[styles.phBarFill, { width: '50%' }]} />
              </View>
            </>
          )}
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

      {/* Location Picker Modal */}
      <Modal
        visible={showLocationPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowLocationPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Location</Text>
              <TouchableOpacity onPress={() => setShowLocationPicker(false)}>
                <Feather name="x" size={24} color="#1b211a" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.locationList}>
              {/* Device Location Option */}
              <TouchableOpacity
                style={[styles.locationItem, useDeviceLocation && styles.locationItemActive]}
                onPress={handleUseDeviceLocation}
              >
                <Feather name="navigation" size={20} color={useDeviceLocation ? '#72ae3e' : '#1b211a'} />
                <Text style={[styles.locationItemText, useDeviceLocation && styles.locationItemTextActive]}>
                  Use Current Location
                </Text>
                {useDeviceLocation && <Feather name="check" size={20} color="#72ae3e" />}
              </TouchableOpacity>

              {/* Available Locations */}
              {availableLocations.map((loc, index) => {
                const isSelected = !useDeviceLocation && 
                  selectedLocation?.district === loc.district && 
                  selectedLocation?.state === loc.state;
                
                return (
                  <TouchableOpacity
                    key={`${loc.state}-${loc.district}-${index}`}
                    style={[styles.locationItem, isSelected && styles.locationItemActive]}
                    onPress={() => handleLocationSelect(loc)}
                  >
                    <Feather name="map-pin" size={20} color={isSelected ? '#72ae3e' : '#1b211a'} />
                    <View style={styles.locationItemInfo}>
                      <Text style={[styles.locationItemText, isSelected && styles.locationItemTextActive]}>
                        {loc.district}
                      </Text>
                      <Text style={styles.locationItemSubtext}>{loc.state}</Text>
                    </View>
                    {isSelected && <Feather name="check" size={20} color="#72ae3e" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  headerContainer: {
    marginBottom: 20,
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
    marginBottom: 8,
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 6,
  },
  locationButtonText: {
    fontSize: 14,
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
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
    fontSize: 20,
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
    fontSize: 10,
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
  // Location Picker Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fbfff6ff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#dbffb5ff',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
  },
  locationList: {
    maxHeight: 500,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#dbffb5ff',
    gap: 12,
  },
  locationItemActive: {
    backgroundColor: 'rgba(114, 174, 62, 0.1)',
  },
  locationItemInfo: {
    flex: 1,
  },
  locationItemText: {
    fontSize: 16,
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
  locationItemTextActive: {
    color: '#72ae3e',
  },
  locationItemSubtext: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#666',
    marginTop: 2,
  },
});
