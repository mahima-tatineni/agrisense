import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { API_CONFIG } from '../config/api';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/appStore';

// Simple Slider Component (built-in alternative)
const SimpleSlider = ({ value, onValueChange, minimumValue, maximumValue, step, minimumTrackTintColor }: any) => {
  const range = maximumValue - minimumValue;
  const steps = Math.floor(range / step) + 1;
  
  return (
    <View style={sliderStyles.container}>
      {Array.from({ length: steps }).map((_, index) => {
        const stepValue = minimumValue + (index * step);
        const isActive = stepValue <= value;
        
        return (
          <TouchableOpacity
            key={index}
            style={[
              sliderStyles.step,
              isActive && { backgroundColor: minimumTrackTintColor || theme.colors.primary }
            ]}
            onPress={() => onValueChange(stepValue)}
          />
        );
      })}
    </View>
  );
};

const sliderStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 40,
    alignItems: 'center',
    gap: 4,
  },
  step: {
    flex: 1,
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: 4,
  },
});

export default function SimulatorScreen() {
  const router = useRouter();
  const { language, farmProfile, weatherData } = useAppStore();
  
  // Slider states - initialized with current/default values
  const [temperature, setTemperature] = useState(28);
  const [rainfall, setRainfall] = useState(100);
  const [waterAvailability, setWaterAvailability] = useState(50); // 0-100 scale
  const [humidity, setHumidity] = useState(65);
  
  // Base values from location data
  const [baseTemperature, setBaseTemperature] = useState(28);
  const [baseRainfall, setBaseRainfall] = useState(100);
  const [baseHumidity, setBaseHumidity] = useState(65);
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    // Initialize sliders with current weather data
    if (weatherData) {
      const temp = weatherData.temperature || 28;
      const humid = weatherData.humidity || 65;
      const rain = weatherData.rainfall || 100;
      
      setBaseTemperature(temp);
      setTemperature(temp);
      setBaseHumidity(humid);
      setHumidity(humid);
      setBaseRainfall(rain);
      setRainfall(rain);
    }
  }, [weatherData]);

  const runSimulation = async () => {
    setLoading(true);
    setResult(null);

    try {
      console.log('🔬 [SIMULATOR] Running simulation...');
      console.log('📊 [SIMULATOR] Parameters:', {
        temperature,
        rainfall,
        waterAvailability,
        humidity,
      });

      const response = await fetch(`${API_CONFIG.BASE_URL}/query-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `What crops should I plant with these conditions: temperature ${temperature}°C, rainfall ${rainfall}mm, water availability ${getWaterLevel(waterAvailability)}, humidity ${humidity}%? Give me specific crop recommendations and farming tips.`,
          farm_state: {
            location: `${farmProfile?.location.district}, ${farmProfile?.location.state}`,
            water: getWaterLevel(waterAvailability),
            season: getCurrentSeason(),
            // Simulated conditions
            simulated_temperature: temperature,
            simulated_rainfall: rainfall,
            simulated_humidity: humidity,
          },
          language: language,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ [SIMULATOR] Response received:', data);

      setResult({
        explanation: data.explanation,
        dataset_result: data.dataset_result,
        conditions: {
          temperature,
          rainfall,
          waterAvailability: getWaterLevel(waterAvailability),
          humidity,
        },
      });
    } catch (error) {
      console.error('❌ [SIMULATOR] Error:', error);
      Alert.alert(
        'Simulation Error',
        'Unable to run simulation. Please check your connection and try again.'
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

  const getWaterLevel = (value: number): string => {
    if (value < 25) return 'Low';
    if (value < 50) return 'Medium-Low';
    if (value < 75) return 'Medium';
    return 'High';
  };

  const getWeatherIcon = (value: number, base: number) => {
    if (value > base + 2) return '🔥';
    if (value < base - 2) return '❄️';
    return '🌤️';
  };

  const getRainIcon = (value: number) => {
    if (value < 50) return '☀️';
    if (value < 100) return '🌤️';
    if (value < 150) return '🌧️';
    return '⛈️';
  };

  const getWaterIcon = (value: number) => {
    if (value < 25) return '🏜️';
    if (value < 50) return '💧';
    if (value < 75) return '💦';
    return '🌊';
  };

  const resetToDefaults = () => {
    setTemperature(baseTemperature);
    setRainfall(baseRainfall);
    setHumidity(baseHumidity);
    setWaterAvailability(50);
    setResult(null);
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.header}>What-If Analysis</Text>
        <Text style={styles.subtitle}>
          Adjust conditions to see crop recommendations
        </Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        {/* Sliders Card */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.slidersCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Adjust Conditions</Text>
            <TouchableOpacity onPress={resetToDefaults} style={styles.resetButton}>
              <Text style={styles.resetText}>🔄 Reset</Text>
            </TouchableOpacity>
          </View>

          {/* Temperature Slider */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>
                {getWeatherIcon(temperature, baseTemperature)} Temperature
              </Text>
              <View style={styles.valueContainer}>
                <Text style={styles.sliderValue}>{temperature}°C</Text>
                {temperature !== baseTemperature && (
                  <Text style={styles.deltaText}>
                    ({temperature > baseTemperature ? '+' : ''}
                    {temperature - baseTemperature}°C)
                  </Text>
                )}
              </View>
            </View>
            <SimpleSlider
              style={styles.slider}
              minimumValue={baseTemperature - 5}
              maximumValue={baseTemperature + 5}
              step={1}
              value={temperature}
              onValueChange={setTemperature}
              minimumTrackTintColor={theme.colors.primary}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabelText}>{baseTemperature - 5}°C</Text>
              <Text style={styles.sliderLabelText}>Base: {baseTemperature}°C</Text>
              <Text style={styles.sliderLabelText}>{baseTemperature + 5}°C</Text>
            </View>
          </View>

          {/* Rainfall Slider */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>
                {getRainIcon(rainfall)} Rainfall
              </Text>
              <View style={styles.valueContainer}>
                <Text style={styles.sliderValue}>{rainfall}mm</Text>
                {rainfall !== baseRainfall && (
                  <Text style={styles.deltaText}>
                    ({rainfall > baseRainfall ? '+' : ''}
                    {rainfall - baseRainfall}mm)
                  </Text>
                )}
              </View>
            </View>
            <SimpleSlider
              style={styles.slider}
              minimumValue={0}
              maximumValue={200}
              step={10}
              value={rainfall}
              onValueChange={setRainfall}
              minimumTrackTintColor={theme.colors.info}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabelText}>0mm (Dry)</Text>
              <Text style={styles.sliderLabelText}>100mm</Text>
              <Text style={styles.sliderLabelText}>200mm (Heavy)</Text>
            </View>
          </View>

          {/* Water Availability Slider */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>
                {getWaterIcon(waterAvailability)} Water Availability
              </Text>
              <Text style={styles.sliderValue}>{getWaterLevel(waterAvailability)}</Text>
            </View>
            <SimpleSlider
              style={styles.slider}
              minimumValue={0}
              maximumValue={100}
              step={25}
              value={waterAvailability}
              onValueChange={setWaterAvailability}
              minimumTrackTintColor={theme.colors.secondary}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabelText}>Low</Text>
              <Text style={styles.sliderLabelText}>Medium</Text>
              <Text style={styles.sliderLabelText}>High</Text>
            </View>
          </View>

          {/* Humidity Slider */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>💨 Humidity</Text>
              <View style={styles.valueContainer}>
                <Text style={styles.sliderValue}>{humidity}%</Text>
                {humidity !== baseHumidity && (
                  <Text style={styles.deltaText}>
                    ({humidity > baseHumidity ? '+' : ''}
                    {humidity - baseHumidity}%)
                  </Text>
                )}
              </View>
            </View>
            <SimpleSlider
              style={styles.slider}
              minimumValue={30}
              maximumValue={100}
              step={5}
              value={humidity}
              onValueChange={setHumidity}
              minimumTrackTintColor={theme.colors.accent}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabelText}>30% (Dry)</Text>
              <Text style={styles.sliderLabelText}>65%</Text>
              <Text style={styles.sliderLabelText}>100% (Humid)</Text>
            </View>
          </View>

          {/* Run Simulation Button */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={runSimulation}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={theme.colors.white} />
            ) : (
              <Text style={styles.buttonText}>🔬 Run Simulation</Text>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* Results Card */}
        {result && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.resultCard}>
            <Text style={styles.resultTitle}>📊 Simulation Results</Text>

            {/* Conditions Summary */}
            <View style={styles.conditionsBox}>
              <Text style={styles.conditionsTitle}>Simulated Conditions:</Text>
              <View style={styles.conditionRow}>
                <Text style={styles.conditionLabel}>🌡️ Temperature:</Text>
                <Text style={styles.conditionValue}>{result.conditions.temperature}°C</Text>
              </View>
              <View style={styles.conditionRow}>
                <Text style={styles.conditionLabel}>🌧️ Rainfall:</Text>
                <Text style={styles.conditionValue}>{result.conditions.rainfall}mm</Text>
              </View>
              <View style={styles.conditionRow}>
                <Text style={styles.conditionLabel}>💧 Water:</Text>
                <Text style={styles.conditionValue}>{result.conditions.waterAvailability}</Text>
              </View>
              <View style={styles.conditionRow}>
                <Text style={styles.conditionLabel}>💨 Humidity:</Text>
                <Text style={styles.conditionValue}>{result.conditions.humidity}%</Text>
              </View>
            </View>

            {/* AI Recommendations */}
            <View style={styles.recommendationsBox}>
              <Text style={styles.recommendationsTitle}>🌾 Recommendations:</Text>
              <Text style={styles.recommendationsText}>{result.explanation}</Text>
            </View>

            {/* Dataset Crops (if available) */}
            {result.dataset_result?.recommendations && (
              <View style={styles.cropsBox}>
                <Text style={styles.cropsTitle}>Suitable Crops from Dataset:</Text>
                {result.dataset_result.recommendations.map((crop: any, index: number) => (
                  <View key={index} style={styles.cropItem}>
                    <View style={styles.cropHeader}>
                      <Text style={styles.cropName}>{crop.crop}</Text>
                      <Text style={styles.cropSuitability}>
                        {crop.suitability === 'High' ? '🌟' : crop.suitability === 'Medium' ? '⚖️' : 'ℹ️'}
                      </Text>
                    </View>
                    <Text style={styles.cropReason}>{crop.reason}</Text>
                    <Text style={styles.cropYield}>Expected: {crop.expected_yield}</Text>
                  </View>
                ))}
              </View>
            )}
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
    paddingBottom: 40,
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
  subtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  location: {
    fontSize: theme.fontSize.md,
    color: theme.colors.primary,
    marginBottom: theme.spacing.lg,
    fontWeight: '500',
  },
  slidersCard: {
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  cardTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  resetButton: {
    padding: theme.spacing.xs,
  },
  resetText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  sliderContainer: {
    marginBottom: theme.spacing.xl,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  sliderLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  sliderValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  deltaText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -8,
  },
  sliderLabelText: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md + 4,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    marginTop: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    color: theme.colors.white,
  },
  resultCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  resultTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  conditionsBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  conditionsTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  conditionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  conditionLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  conditionValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: theme.colors.text,
  },
  recommendationsBox: {
    backgroundColor: '#E8F5E9',
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.success,
  },
  recommendationsTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  recommendationsText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    lineHeight: 20,
  },
  cropsBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },
  cropsTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  cropItem: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  cropName: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
  },
  cropSuitability: {
    fontSize: 20,
  },
  cropReason: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  cropYield: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.primary,
    fontWeight: '600',
  },
});
