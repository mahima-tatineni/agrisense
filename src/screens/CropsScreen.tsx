import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { API_CONFIG } from '../config/api';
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

interface DiseaseDetection {
  prediction: string;
  confidence: number;
  imageUri: string;
}

export default function CropsScreen() {
  const { language, farmProfile, cachedLocation } = useAppStore();
  const [loading, setLoading] = useState(true);
  const [datasetResult, setDatasetResult] = useState<DatasetResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [diseaseDetection, setDiseaseDetection] = useState<DiseaseDetection | null>(null);
  const [detectingDisease, setDetectingDisease] = useState(false);
  const [showDiseaseModal, setShowDiseaseModal] = useState(false);
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check if farmProfile exists, if not try to fetch location
      if (!farmProfile?.location?.district || !farmProfile?.location?.state) {
        console.warn('⚠️ [CROPS] Farm profile not set, attempting to fetch location...');
        
        // First check if we have cached location from store
        let location = cachedLocation;
        
        // If no cached location, try to get device location
        if (!location) {
          const { getDeviceLocation } = await import('../services/weatherService');
          location = await getDeviceLocation();
          
          if (location) {
            // Cache the location for future use
            useAppStore.getState().setCachedLocation(location);
            console.log('✅ [CROPS] Location fetched and cached:', location);
          }
        } else {
          console.log('✅ [CROPS] Using cached location:', location);
        }
        
        if (location) {
          // Try reverse geocoding to get district/state using Expo Location API
          try {
            console.log(`🌍 [CROPS] Reverse geocoding: ${location.latitude}, ${location.longitude}`);
            
            // Import Location from expo-location
            const Location = await import('expo-location');
            
            const reverseGeocode = await Location.reverseGeocodeAsync({
              latitude: location.latitude,
              longitude: location.longitude,
            });
            
            if (reverseGeocode.length > 0) {
              const place = reverseGeocode[0];
              console.log('📍 [CROPS] Geocoded place:', place);
              
              const state = place.region || 'Unknown State';
              const district = place.subregion || place.city || place.district || 'Unknown District';
              
              console.log('✅ [CROPS] Geocoded location:', district, state);
              
              // Continue with fetched location
              const locationString = `${district}, ${state}`;
              await fetchRecommendationsForLocation(locationString);
              return;
            } else {
              console.warn('⚠️ [CROPS] Reverse geocoding returned no results');
            }
          } catch (geoError) {
            console.warn('⚠️ [CROPS] Reverse geocoding error:', geoError);
          }
        }
        
        // If location fetch failed, show default recommendations
        console.warn('⚠️ [CROPS] Could not fetch location, using default');
        setError('Please set your location in the Location screen for personalized recommendations.');
        setDatasetResult({
          found: true,
          location: 'Default Location',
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
              reason: 'General recommendation. Set your location for personalized suggestions.',
              expected_yield: '3-4 tons/acre',
            },
            {
              crop: 'Wheat',
              suitability: 'Medium',
              reason: 'General recommendation. Set your location for personalized suggestions.',
              expected_yield: '3-4 tons/acre',
            },
          ],
          data_points: 0,
        });
        setLoading(false);
        return;
      }

      const location = `${farmProfile.location.district}, ${farmProfile.location.state}`;
      await fetchRecommendationsForLocation(location);
      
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

  const fetchRecommendationsForLocation = async (location: string) => {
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
  };

  const getCurrentSeason = () => {
    const month = new Date().getMonth() + 1;
    if (month >= 6 && month <= 10) return 'Kharif';
    if (month >= 11 || month <= 2) return 'Rabi';
    return 'Zaid';
  };

  const openCamera = async () => {
    try {
      // Request camera permissions
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Camera permission is required to take photos of your crops.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Launch camera
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await detectPlantDisease(result.assets[0].uri);
      }
    } catch (error) {
      console.error('❌ [CAMERA] Error opening camera:', error);
      Alert.alert('Error', 'Failed to open camera. Please try again.');
    }
  };

  const pickImage = async () => {
    try {
      // Request media library permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Photo library permission is required to select images.',
          [{ text: 'OK' }]
        );
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await detectPlantDisease(result.assets[0].uri);
      }
    } catch (error) {
      console.error('❌ [PICKER] Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const detectPlantDisease = async (imageUri: string) => {
    setDetectingDisease(true);
    
    try {
      console.log('🔍 [DISEASE] Detecting disease from image:', imageUri);

      // Create form data
      const formData = new FormData();
      const filename = imageUri.split('/').pop() || 'image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri: imageUri,
        name: filename,
        type,
      } as any);

      // Send to plant disease detection API
      const response = await fetch(`${API_CONFIG.BASE_URL}/predict`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ [DISEASE] Detection result:', data);

      setDiseaseDetection({
        prediction: data.prediction,
        confidence: data.confidence,
        imageUri,
      });
      setShowDiseaseModal(true);
    } catch (error) {
      console.error('❌ [DISEASE] Error detecting disease:', error);
      Alert.alert(
        'Detection Error',
        'Failed to analyze the image. Please make sure the plant disease detection service is running and try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setDetectingDisease(false);
    }
  };

  const showImageSourceOptions = () => {
    Alert.alert(
      'Plant Disease Detection',
      'Choose an option to analyze your crop',
      [
        {
          text: 'Take Photo',
          onPress: openCamera,
        },
        {
          text: 'Choose from Gallery',
          onPress: pickImage,
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  const getSuitabilityColor = (suitability: string) => {
    switch (suitability.toLowerCase()) {
      case 'high':
        return '#248143';
      case 'medium':
        return '#ffec19';
      case 'low':
        return '#d03f3f';
      default:
        return '#8bae66';
    }
  };

  const getSuitabilityIcon = (suitability: string) => {
    const color = getSuitabilityColor(suitability);
    switch (suitability.toLowerCase()) {
      case 'high':
        return <Feather name="check-circle" size={16} color={color} />;
      case 'medium':
        return <Feather name="alert-circle" size={16} color={color} />;
      case 'low':
        return <Feather name="x-circle" size={16} color={color} />;
      default:
        return <Feather name="info" size={16} color={color} />;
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
        <View style={[styles.suitabilityBadge, { backgroundColor: getSuitabilityColor(crop.suitability) + '30' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {getSuitabilityIcon(crop.suitability)}
            <Text style={[styles.suitabilityText, { color: getSuitabilityColor(crop.suitability) }]}>
              {crop.suitability}
            </Text>
          </View>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
          <MaterialCommunityIcons name="chart-bar" size={24} color="#ebd5ab" style={{ marginRight: 8 }} />
          <Text style={styles.soilTitle}>Soil & Climate Analysis</Text>
        </View>
        <Text style={styles.soilSubtitle}>
          Based on {datasetResult.data_points} data points from your region
        </Text>
        
        <View style={styles.soilGrid}>
          <View style={styles.soilItem}>
            <Feather name="droplet" size={16} color="#8bae66" style={{ marginBottom: 4 }} />
            <Text style={styles.soilLabel}>pH Level</Text>
            <Text style={styles.soilValue}>{soil.avg_pH}</Text>
          </View>
          <View style={styles.soilItem}>
            <Feather name="thermometer" size={16} color="#8bae66" style={{ marginBottom: 4 }} />
            <Text style={styles.soilLabel}>Temperature</Text>
            <Text style={styles.soilValue}>{soil.avg_temperature}°C</Text>
          </View>
          <View style={styles.soilItem}>
            <Feather name="cloud-rain" size={16} color="#8bae66" style={{ marginBottom: 4 }} />
            <Text style={styles.soilLabel}>Rainfall</Text>
            <Text style={styles.soilValue}>{soil.avg_rainfall} mm</Text>
          </View>
          <View style={styles.soilItem}>
            <MaterialCommunityIcons name="water-percent" size={16} color="#8bae66" style={{ marginBottom: 4 }} />
            <Text style={styles.soilLabel}>Humidity</Text>
            <Text style={styles.soilValue}>{soil.avg_humidity}%</Text>
          </View>
          <View style={styles.soilItem}>
            <MaterialCommunityIcons name="leaf" size={16} color="#8bae66" style={{ marginBottom: 4 }} />
            <Text style={styles.soilLabel}>Nitrogen</Text>
            <Text style={styles.soilValue}>{soil.avg_nitrogen} mg/kg</Text>
          </View>
          <View style={styles.soilItem}>
            <MaterialCommunityIcons name="flask" size={16} color="#8bae66" style={{ marginBottom: 4 }} />
            <Text style={styles.soilLabel}>Phosphorus</Text>
            <Text style={styles.soilValue}>{soil.avg_phosphorus} mg/kg</Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  if (loading || !fontsLoaded) {
    return (
      <LinearGradient
        colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
        style={styles.container}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ebd5ab" />
          <Text style={styles.loadingText}>Analyzing soil and climate data...</Text>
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
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.header}>{t('crop_recommendations', language)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
              <Feather name="map-pin" size={16} color="#1b211a" style={{ marginRight: 4 }} />
              <Text style={styles.location}>
                {datasetResult?.location || `${farmProfile?.location.district}, ${farmProfile?.location.state}`}
              </Text>
            </View>
          </View>
          
          {/* Camera Button */}
          <TouchableOpacity 
            onPress={showImageSourceOptions}
            style={styles.cameraButton}
            disabled={detectingDisease}
          >
            {detectingDisease ? (
              <ActivityIndicator size="small" color="#1b211a" />
            ) : (
              <Feather name="camera" size={24} color="#1b211a" />
            )}
          </TouchableOpacity>
        </View>

        {error && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.errorBanner}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Feather name="alert-triangle" size={20} color="#ffec19" style={{ marginRight: 8 }} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          </Animated.View>
        )}

        {renderSoilInfo()}

        <View style={styles.recommendationsHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <MaterialCommunityIcons name="sprout" size={24} color="#1b211a" style={{ marginRight: 8 }} />
            <Text style={styles.categoryTitle}>Recommended Crops</Text>
          </View>
          <TouchableOpacity onPress={fetchRecommendations} style={styles.refreshButton}>
            <Feather name="refresh-cw" size={20} color="#1b211a" />
          </TouchableOpacity>
        </View>

        {datasetResult?.recommendations && datasetResult.recommendations.length > 0 ? (
          datasetResult.recommendations.map((crop, index) => renderCropCard(crop, index))
        ) : (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={48} color="#8bae66" style={{ marginBottom: 16 }} />
            <Text style={styles.emptyText}>No recommendations available</Text>
            <TouchableOpacity onPress={fetchRecommendations} style={styles.retryButton}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.footer}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Feather name="info" size={16} color="#8bae66" style={{ marginRight: 8 }} />
            <Text style={styles.footerText}>
              Recommendations based on real agricultural data from your region
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Disease Detection Modal */}
      <Modal
        visible={showDiseaseModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDiseaseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View entering={FadeInDown.duration(300)} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Disease Detection Result</Text>
              <TouchableOpacity onPress={() => setShowDiseaseModal(false)}>
                <Feather name="x" size={24} color="#ebd5ab" />
              </TouchableOpacity>
            </View>

            {diseaseDetection && (
              <>
                <Image 
                  source={{ uri: diseaseDetection.imageUri }} 
                  style={styles.diseaseImage}
                  resizeMode="cover"
                />

                <View style={styles.resultSection}>
                  <View style={styles.resultRow}>
                    <Text style={styles.resultLabel}>Diagnosis:</Text>
                    <Text style={styles.resultValue}>{diseaseDetection.prediction}</Text>
                  </View>

                  <View style={styles.resultRow}>
                    <Text style={styles.resultLabel}>Confidence:</Text>
                    <Text style={styles.resultValue}>
                      {(diseaseDetection.confidence * 100).toFixed(1)}%
                    </Text>
                  </View>

                  <View style={styles.confidenceBar}>
                    <View 
                      style={[
                        styles.confidenceBarFill, 
                        { 
                          width: `${diseaseDetection.confidence * 100}%`,
                          backgroundColor: diseaseDetection.confidence > 0.7 ? '#248143' : 
                                         diseaseDetection.confidence > 0.4 ? '#ffec19' : '#d03f3f'
                        }
                      ]} 
                    />
                  </View>

                  {diseaseDetection.prediction.toLowerCase().includes('healthy') ? (
                    <View style={styles.healthyBanner}>
                      <Feather name="check-circle" size={20} color="#248143" style={{ marginRight: 8 }} />
                      <Text style={styles.healthyText}>
                        Your crop appears to be healthy! Continue regular monitoring.
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.diseaseBanner}>
                      <Feather name="alert-triangle" size={20} color="#d03f3f" style={{ marginRight: 8 }} />
                      <Text style={styles.diseaseText}>
                        Disease detected. Consider consulting with an agricultural expert for treatment options.
                      </Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity 
                  style={styles.modalButton}
                  onPress={() => setShowDiseaseModal(false)}
                >
                  <Text style={styles.modalButtonText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </Animated.View>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 0,
  },
  cameraButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ebd5ab',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
  },
  backButton: {
    marginBottom: 16,
  },
  backText: {
    fontSize: 16,
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
    marginBottom: 8,
  },
  location: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#1b211a',
    marginBottom: 20,
  },
  errorBanner: {
    backgroundColor: '#1b211a',
    padding: 16,
    borderRadius: 20,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#ffec19',
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
  },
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
    marginBottom: 4,
  },
  soilSubtitle: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    marginBottom: 16,
  },
  soilGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  soilItem: {
    width: '48%',
    backgroundColor: 'rgba(139, 174, 102, 0.1)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#8bae66',
  },
  soilLabel: {
    fontSize: 11,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    marginBottom: 4,
  },
  soilValue: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  recommendationsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  categoryTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
  refreshButton: {
    padding: 8,
  },
  refreshText: {
    fontSize: 14,
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
  cropCard: {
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
  cropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cropName: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    flex: 1,
  },
  suitabilityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  suitabilityText: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
  },
  cropDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  reasoning: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#1b211a',
    borderRadius: 20,
    marginBottom: 14,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#8bae66',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#1b211a',
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
  },
  footer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#1b211a',
    borderRadius: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#8bae66',
  },
  footerText: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    lineHeight: 20,
  },
  // Disease Detection Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  diseaseImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 20,
  },
  resultSection: {
    marginBottom: 20,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultLabel: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  resultValue: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
  },
  confidenceBar: {
    height: 8,
    backgroundColor: 'rgba(139, 174, 102, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 16,
  },
  confidenceBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  healthyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(36, 129, 67, 0.2)',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#248143',
  },
  healthyText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    lineHeight: 18,
  },
  diseaseBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(208, 63, 63, 0.2)',
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#d03f3f',
  },
  diseaseText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#ebd5ab',
    lineHeight: 18,
  },
  modalButton: {
    backgroundColor: '#8bae66',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
});
