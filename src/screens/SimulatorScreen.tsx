import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });
  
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
    if (value > base + 2) return <Feather name="sun" size={16} color="#d03f3f" />;
    if (value < base - 2) return <Feather name="cloud-snow" size={16} color="#248143" />;
    return <Feather name="cloud" size={16} color="#8bae66" />;
  };

  const getRainIcon = (value: number) => {
    if (value < 50) return <Feather name="sun" size={16} color="#ffec19" />;
    if (value < 100) return <Feather name="cloud" size={16} color="#8bae66" />;
    if (value < 150) return <Feather name="cloud-rain" size={16} color="#248143" />;
    return <Feather name="cloud-lightning" size={16} color="#d03f3f" />;
  };

  const getWaterIcon = (value: number) => {
    if (value < 25) return <MaterialCommunityIcons name="water-off" size={16} color="#d03f3f" />;
    if (value < 50) return <Feather name="droplet" size={16} color="#ffec19" />;
    if (value < 75) return <MaterialCommunityIcons name="water" size={16} color="#248143" />;
    return <MaterialCommunityIcons name="waves" size={16} color="#248143" />;
  };

  const resetToDefaults = () => {
    setTemperature(baseTemperature);
    setRainfall(baseRainfall);
    setHumidity(baseHumidity);
    setWaterAvailability(50);
    setResult(null);
  };

  if (!fontsLoaded) {
    return (
      <LinearGradient
        colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
        style={styles.container}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ebd5ab" />
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>What-If Analysis</Text>
        <Text style={styles.subtitle}>
          Adjust conditions to see crop recommendations
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <Feather name="map-pin" size={16} color="#1b211a" style={{ marginRight: 4 }} />
          <Text style={styles.location}>
            {farmProfile?.location.district}, {farmProfile?.location.state}
          </Text>
        </View>

        {/* Sliders Card */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.slidersCard}>
          <View style={styles.cardHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name="tune" size={24} color="#ebd5ab" style={{ marginRight: 8 }} />
              <Text style={styles.cardTitle}>Adjust Conditions</Text>
            </View>
            <TouchableOpacity onPress={resetToDefaults} style={styles.resetButton}>
              <Feather name="rotate-ccw" size={20} color="#8bae66" />
            </TouchableOpacity>
          </View>

          {/* Temperature Slider */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {getWeatherIcon(temperature, baseTemperature)}
                <Text style={styles.sliderLabel}>Temperature</Text>
              </View>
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {getRainIcon(rainfall)}
                <Text style={styles.sliderLabel}>Rainfall</Text>
              </View>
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {getWaterIcon(waterAvailability)}
                <Text style={styles.sliderLabel}>Water Availability</Text>
              </View>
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MaterialCommunityIcons name="water-percent" size={16} color="#8bae66" />
                <Text style={styles.sliderLabel}>Humidity</Text>
              </View>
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
              <ActivityIndicator color="#1b211a" />
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <MaterialCommunityIcons name="flask" size={20} color="#1b211a" />
                <Text style={styles.buttonText}>Run Simulation</Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>

        {/* Results Card */}
        {result && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.resultCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <MaterialCommunityIcons name="chart-bar" size={24} color="#ebd5ab" style={{ marginRight: 8 }} />
              <Text style={styles.resultTitle}>Simulation Results</Text>
            </View>

            {/* Conditions Summary */}
            <View style={styles.conditionsBox}>
              <Text style={styles.conditionsTitle}>Simulated Conditions:</Text>
              <View style={styles.conditionRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Feather name="thermometer" size={14} color="#8bae66" />
                  <Text style={styles.conditionLabel}>Temperature:</Text>
                </View>
                <Text style={styles.conditionValue}>{result.conditions.temperature}°C</Text>
              </View>
              <View style={styles.conditionRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Feather name="cloud-rain" size={14} color="#8bae66" />
                  <Text style={styles.conditionLabel}>Rainfall:</Text>
                </View>
                <Text style={styles.conditionValue}>{result.conditions.rainfall}mm</Text>
              </View>
              <View style={styles.conditionRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Feather name="droplet" size={14} color="#8bae66" />
                  <Text style={styles.conditionLabel}>Water:</Text>
                </View>
                <Text style={styles.conditionValue}>{result.conditions.waterAvailability}</Text>
              </View>
              <View style={styles.conditionRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <MaterialCommunityIcons name="water-percent" size={14} color="#8bae66" />
                  <Text style={styles.conditionLabel}>Humidity:</Text>
                </View>
                <Text style={styles.conditionValue}>{result.conditions.humidity}%</Text>
              </View>
            </View>

            {/* AI Recommendations */}
            <View style={styles.recommendationsBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <MaterialCommunityIcons name="sprout" size={20} color="#248143" style={{ marginRight: 8 }} />
                <Text style={styles.recommendationsTitle}>Recommendations:</Text>
              </View>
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
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        {crop.suitability === 'High' ? (
                          <Feather name="check-circle" size={16} color="#248143" />
                        ) : crop.suitability === 'Medium' ? (
                          <Feather name="alert-circle" size={16} color="#ffec19" />
                        ) : (
                          <Feather name="info" size={16} color="#8bae66" />
                        )}
                      </View>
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
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#1b211a',
    marginBottom: 8,
  },
  location: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#1b211a',
  },
  slidersCard: {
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  resetButton: {
    padding: 8,
  },
  sliderContainer: {
    marginBottom: 24,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sliderLabel: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  valueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sliderValue: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#8bae66',
  },
  deltaText: {
    fontSize: 12,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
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
    fontSize: 11,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  button: {
    backgroundColor: '#8bae66',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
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
    fontSize: 16,
    fontWeight: '700',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
  },
  resultCard: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  conditionsBox: {
    backgroundColor: 'rgba(139, 174, 102, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#8bae66',
  },
  conditionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
    marginBottom: 12,
  },
  conditionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  conditionLabel: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  conditionValue: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  recommendationsBox: {
    backgroundColor: 'rgba(36, 129, 67, 0.2)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#248143',
  },
  recommendationsTitle: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  recommendationsText: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    lineHeight: 20,
  },
  cropsBox: {
    backgroundColor: 'rgba(139, 174, 102, 0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#8bae66',
  },
  cropsTitle: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
    marginBottom: 12,
  },
  cropItem: {
    backgroundColor: 'rgba(27, 33, 26, 0.5)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#8bae66',
  },
  cropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cropName: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  cropReason: {
    fontSize: 12,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    marginBottom: 4,
  },
  cropYield: {
    fontSize: 11,
    fontFamily: 'Figtree_600SemiBold',
    color: '#8bae66',
    fontWeight: '600',
  },
});
