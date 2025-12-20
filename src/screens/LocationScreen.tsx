import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import Animated, {
    FadeInDown,
    FadeInUp,
    useAnimatedStyle,
    useSharedValue,
    withSpring
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { indianStates } from '../data/indianStates';
import { useAppStore } from '../store/appStore';

// Multi-language content
const translations = {
  en: {
    title: 'Set your farm location',
    subtitle: 'This helps AgriSense give soil, season, and crop advice for your area',
    autoDetect: 'Use current location',
    autoDetectSub: 'Best accuracy, needs GPS',
    manualSelect: 'Choose location manually',
    manualSelectSub: 'Works even without internet',
    detecting: 'Detecting your farm...',
    searchPlaceholder: 'Search city, district, or state',
    selected: 'Selected',
    useLocation: 'Use this location',
    gpsEnabled: 'GPS enabled',
    gpsOff: 'GPS off – using manual selection',
    helperText: 'You can change this later from Settings',
    locationDetected: 'Location detected',
    permissionDenied: 'Location permission denied',
    permissionMessage: 'Please enable location permissions in settings to use GPS detection',
    detectionFailed: 'Detection failed',
    detectionFailedMessage: 'Unable to detect location. Please try again or select manually',
  },
  te: {
    title: 'మీ వ్యవసాయ స్థానాన్ని సెట్ చేయండి',
    subtitle: 'ఇది మీ ప్రాంతానికి నేల, సీజన్ మరియు పంట సలహాలను అందించడంలో సహాయపడుతుంది',
    autoDetect: 'ప్రస్తుత స్థానాన్ని ఉపయోగించండి',
    autoDetectSub: 'ఉత్తమ ఖచ్చితత్వం, GPS అవసరం',
    manualSelect: 'స్థానాన్ని మాన్యువల్‌గా ఎంచుకోండి',
    manualSelectSub: 'ఇంటర్నెట్ లేకుండా కూడా పనిచేస్తుంది',
    detecting: 'మీ వ్యవసాయాన్ని గుర్తిస్తోంది...',
    searchPlaceholder: 'నగరం, జిల్లా లేదా రాష్ట్రాన్ని శోధించండి',
    selected: 'ఎంచుకున్నది',
    useLocation: 'ఈ స్థానాన్ని ఉపయోగించండి',
    gpsEnabled: 'GPS ప్రారంభించబడింది',
    gpsOff: 'GPS ఆఫ్ – మాన్యువల్ ఎంపికను ఉపయోగిస్తోంది',
    helperText: 'మీరు దీన్ని తర్వాత సెట్టింగ్‌ల నుండి మార్చవచ్చు',
    locationDetected: 'స్థానం గుర్తించబడింది',
    permissionDenied: 'స్థాన అనుమతి నిరాకరించబడింది',
    permissionMessage: 'GPS గుర్తింపును ఉపయోగించడానికి దయచేసి సెట్టింగ్‌లలో స్థాన అనుమతులను ప్రారంభించండి',
    detectionFailed: 'గుర్తింపు విఫలమైంది',
    detectionFailedMessage: 'స్థానాన్ని గుర్తించలేకపోయింది. దయచేసి మళ్లీ ప్రయత్నించండి లేదా మాన్యువల్‌గా ఎంచుకోండి',
  },
  hi: {
    title: 'अपने खेत का स्थान सेट करें',
    subtitle: 'यह AgriSense को आपके क्षेत्र के लिए मिट्टी, मौसम और फसल सलाह देने में मदद करता है',
    autoDetect: 'वर्तमान स्थान का उपयोग करें',
    autoDetectSub: 'सर्वोत्तम सटीकता, GPS की आवश्यकता है',
    manualSelect: 'स्थान मैन्युअल रूप से चुनें',
    manualSelectSub: 'इंटरनेट के बिना भी काम करता है',
    detecting: 'आपके खेत का पता लगाया जा रहा है...',
    searchPlaceholder: 'शहर, जिला या राज्य खोजें',
    selected: 'चयनित',
    useLocation: 'इस स्थान का उपयोग करें',
    gpsEnabled: 'GPS सक्षम',
    gpsOff: 'GPS बंद – मैन्युअल चयन का उपयोग कर रहे हैं',
    helperText: 'आप इसे बाद में सेटिंग्स से बदल सकते हैं',
    locationDetected: 'स्थान का पता चला',
    permissionDenied: 'स्थान अनुमति अस्वीकृत',
    permissionMessage: 'GPS पहचान का उपयोग करने के लिए कृपया सेटिंग्स में स्थान अनुमतियां सक्षम करें',
    detectionFailed: 'पहचान विफल',
    detectionFailedMessage: 'स्थान का पता लगाने में असमर्थ। कृपया पुनः प्रयास करें या मैन्युअल रूप से चुनें',
  },
};

export default function LocationScreen() {
  const router = useRouter();
  const { language, setFarmProfile } = useAppStore();
  const [detecting, setDetecting] = useState(true); // Start with detecting true
  const [showManualSelection, setShowManualSelection] = useState(false);
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [autoDetectAttempted, setAutoDetectAttempted] = useState(false);
  const lastGeocodeTimeRef = React.useRef<number>(0);

  const t = translations[language];

  // Auto-detect location on mount
  React.useEffect(() => {
    detectLocation();
  }, []);

  const detectLocation = async () => {
    setDetecting(true);
    setAutoDetectAttempted(true);
    
    try {
      console.log('📍 [LOCATION] Requesting location permissions...');
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        console.warn('⚠️ [LOCATION] Permission denied');
        setDetecting(false);
        setShowManualSelection(true);
        return;
      }

      console.log('✅ [LOCATION] Permission granted');
      setGpsEnabled(true);

      console.log('📍 [LOCATION] Getting current position...');
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced, // Changed from High to Balanced for better reliability
        timeInterval: 5000,
        distanceInterval: 0,
      });

      console.log('✅ [LOCATION] Position obtained:', location.coords);
      setCoords({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      // Try reverse geocoding, but don't fail if it doesn't work
      try {
        console.log('🔍 [LOCATION] Attempting reverse geocoding...');
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });

        if (reverseGeocode.length > 0) {
          const place = reverseGeocode[0];
          console.log('📍 [LOCATION] Geocoded place:', place);
          
          const detectedState = place.region || '';
          const detectedDistrict = place.subregion || place.city || place.district || '';

          if (detectedState && detectedDistrict) {
            const matchedState = indianStates.find(
              (s) =>
                s.name.toLowerCase().includes(detectedState.toLowerCase()) ||
                detectedState.toLowerCase().includes(s.name.toLowerCase())
            );

            if (matchedState) {
              setSelectedState(matchedState.name);

              const matchedDistrict = matchedState.districts.find(
                (d) =>
                  d.toLowerCase().includes(detectedDistrict.toLowerCase()) ||
                  detectedDistrict.toLowerCase().includes(d.toLowerCase())
              );

              if (matchedDistrict) {
                setSelectedDistrict(matchedDistrict);
              } else {
                setSelectedDistrict(detectedDistrict);
              }
              
              console.log('✅ [LOCATION] Location detected:', matchedState.name, matchedDistrict || detectedDistrict);
              
              // Auto-continue if we have both state and district
              setTimeout(() => {
                autoSaveAndContinue(
                  matchedState.name,
                  matchedDistrict || detectedDistrict,
                  location.coords
                );
              }, 1500);
              return; // Success, exit early
            } else {
              setSelectedState(detectedState);
              setSelectedDistrict(detectedDistrict);
              
              setTimeout(() => {
                autoSaveAndContinue(detectedState, detectedDistrict, location.coords);
              }, 1500);
              return; // Success, exit early
            }
          }
        }
      } catch (geocodeError) {
        console.warn('⚠️ [LOCATION] Reverse geocoding failed:', geocodeError);
        // Continue to manual selection - geocoding is optional
      }

      // If we get here, geocoding failed or returned no results
      // Show manual selection but keep the coordinates
      console.log('ℹ️ [LOCATION] Geocoding unavailable, showing manual selection with coordinates');
      setShowManualSelection(true);
      
    } catch (error: any) {
      console.error('❌ [LOCATION] Detection error:', error);
      setDetecting(false);
      setShowManualSelection(true);
    } finally {
      setDetecting(false);
    }
  };

  const autoSaveAndContinue = (state: string, district: string, coordinates: any) => {
    console.log('💾 [LOCATION] Auto-saving location:', state, district);
    
    // Save location to store
    const locationData = {
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    };
    
    setFarmProfile({
      id: Date.now().toString(),
      location: {
        state: state,
        district: district,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      },
      lastUpdated: new Date().toISOString(),
    });
    
    // Cache location for future use
    useAppStore.getState().setCachedLocation(locationData);
    console.log('✅ [LOCATION] Location cached for future use');

    console.log('✅ [LOCATION] Navigating to dashboard');
    router.push('/(tabs)');
  };

  const handleContinue = () => {
    if (!selectedState || !selectedDistrict) {
      Alert.alert('Incomplete', 'Please select both state and district');
      return;
    }

    setFarmProfile({
      id: Date.now().toString(),
      location: {
        state: selectedState,
        district: selectedDistrict,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      },
      lastUpdated: new Date().toISOString(),
    });
    
    // Cache location if we have coordinates
    if (coords) {
      useAppStore.getState().setCachedLocation(coords);
      console.log('✅ [LOCATION] Location cached for future use');
    }

    router.push('/(tabs)');
  };

  // Filter locations based on search
  const getFilteredLocations = () => {
    if (!searchQuery) return [];

    const query = searchQuery.toLowerCase();
    const results: Array<{ state: string; district: string; displayText: string }> = [];

    indianStates.forEach((state) => {
      if (state.name.toLowerCase().includes(query)) {
        state.districts.slice(0, 3).forEach((district) => {
          results.push({
            state: state.name,
            district,
            displayText: `${district} · ${state.name}`,
          });
        });
      } else {
        state.districts.forEach((district) => {
          if (district.toLowerCase().includes(query)) {
            results.push({
              state: state.name,
              district,
              displayText: `${district} · ${state.name}`,
            });
          }
        });
      }
    });

    return results.slice(0, 10);
  };

  const filteredLocations = getFilteredLocations();

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      {/* Background gradient area */}
      <View style={styles.topBackground} />

      {/* Main content sheet */}
      <Animated.View entering={FadeInUp.duration(600)} style={styles.sheet}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{t.title}</Text>
            <Text style={styles.subtitle}>{t.subtitle}</Text>

            {/* GPS Status Chip */}
            <View style={[styles.statusChip, gpsEnabled && styles.statusChipActive]}>
              <Text style={[styles.statusText, gpsEnabled && styles.statusTextActive]}>
                {gpsEnabled ? t.gpsEnabled : t.gpsOff}
              </Text>
            </View>
            
            {/* Coordinates detected but geocoding failed */}
            {gpsEnabled && coords && !selectedState && showManualSelection && (
              <View style={styles.infoChip}>
                <Text style={styles.infoText}>
                  📍 GPS coordinates obtained. Please select your location manually.
                </Text>
              </View>
            )}
          </View>

          {/* Loading State - Show while detecting */}
          {detecting && !showManualSelection && (
            <Animated.View entering={FadeInDown.duration(400)} style={styles.detectingCard}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.detectingText}>{t.detecting}</Text>
              <Text style={styles.detectingSubtext}>This will only take a moment...</Text>
            </Animated.View>
          )}

          {/* Action Cards - Only show if auto-detect failed and manual not shown */}
          {!detecting && !showManualSelection && autoDetectAttempted && (
            <View style={styles.cardsContainer}>
              {/* Auto Detect Card */}
              <LocationCard
                icon="📍"
                title={t.autoDetect}
                subtitle={t.autoDetectSub}
                onPress={detectLocation}
                loading={false}
              />

              {/* Manual Select Card */}
              <LocationCard
                icon="🔍"
                title={t.manualSelect}
                subtitle={t.manualSelectSub}
                onPress={() => setShowManualSelection(true)}
              />
            </View>
          )}

          {/* Manual Selection UI */}
          {showManualSelection && (
            <Animated.View entering={FadeInDown.duration(400)} style={styles.manualSection}>
              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                  style={styles.searchInput}
                  placeholder={t.searchPlaceholder}
                  placeholderTextColor={theme.colors.textSecondary}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Text style={styles.clearIcon}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Location List */}
              {filteredLocations.length > 0 && (
                <View style={styles.locationList}>
                  {filteredLocations.map((location, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.locationItem}
                      onPress={() => {
                        setSelectedState(location.state);
                        setSelectedDistrict(location.district);
                        setSearchQuery('');
                      }}
                    >
                      <Text style={styles.locationName}>{location.district}</Text>
                      <Text style={styles.locationDetails}>{location.state}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </Animated.View>
          )}

          {/* Selected Location Summary */}
          {(selectedState && selectedDistrict) && (
            <Animated.View entering={FadeInDown.duration(400)} style={styles.summaryCard}>
              <View style={styles.summaryHeader}>
                <Text style={styles.summaryLabel}>{t.selected}:</Text>
                <TouchableOpacity onPress={() => setShowManualSelection(true)}>
                  <Text style={styles.editIcon}>✏️</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.summaryText}>
                {selectedDistrict}, {selectedState}
              </Text>
              {coords && (
                <Text style={styles.summarySubtext}>
                  📍 {coords.latitude.toFixed(4)}, {coords.longitude.toFixed(4)}
                </Text>
              )}
            </Animated.View>
          )}

          {/* Continue Button */}
          {(selectedState && selectedDistrict) && (
            <Animated.View entering={FadeInUp.delay(200).duration(400)}>
              <TouchableOpacity
                style={styles.continueButton}
                onPress={handleContinue}
                activeOpacity={0.8}
              >
                <Text style={styles.continueButtonText}>{t.useLocation}</Text>
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Helper Text */}
          <Text style={styles.helperText}>{t.helperText}</Text>
        </ScrollView>
      </Animated.View>


    </LinearGradient>
  );
}

// Location Card Component
function LocationCard({
  icon,
  title,
  subtitle,
  onPress,
  loading = false,
  loadingText,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  loading?: boolean;
  loadingText?: string;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <Animated.View style={[styles.card, animatedStyle]}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        disabled={loading}
      >
        <View style={styles.cardLeft}>
          <Text style={styles.cardIcon}>{icon}</Text>
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          </View>
        </View>
        <View style={styles.cardRight}>
          {loading ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Text style={styles.cardArrow}>→</Text>
          )}
        </View>
      </TouchableOpacity>
      {loading && loadingText && (
        <Text style={styles.loadingText}>{loadingText}</Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBackground: {
    height: '30%',
    backgroundColor: theme.colors.primary,
  },
  sheet: {
    flex: 1,
    backgroundColor: theme.colors.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  scrollContent: {
    padding: theme.spacing.xl,
    paddingBottom: 40,
  },
  header: {
    marginBottom: theme.spacing.xl,
  },
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    lineHeight: 22,
    marginBottom: theme.spacing.md,
  },
  statusChip: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: 16,
    marginTop: theme.spacing.sm,
  },
  statusChipActive: {
    backgroundColor: '#C8E6C9',
  },
  statusText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  statusTextActive: {
    color: theme.colors.primary,
  },
  infoChip: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: 12,
    marginTop: theme.spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.info,
  },
  infoText: {
    fontSize: theme.fontSize.sm,
    color: '#1565C0',
    lineHeight: 18,
  },
  cardsContainer: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardIcon: {
    fontSize: 32,
    marginRight: theme.spacing.md,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  cardRight: {
    marginLeft: theme.spacing.sm,
  },
  cardArrow: {
    fontSize: 24,
    color: theme.colors.primary,
  },
  loadingText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    textAlign: 'center',
    paddingBottom: theme.spacing.md,
    fontWeight: '500',
  },
  manualSection: {
    marginBottom: theme.spacing.xl,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchIcon: {
    fontSize: 20,
    marginRight: theme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    paddingVertical: theme.spacing.xs,
  },
  clearIcon: {
    fontSize: 20,
    color: theme.colors.textSecondary,
    paddingHorizontal: theme.spacing.xs,
  },
  locationList: {
    backgroundColor: theme.colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    maxHeight: 300,
  },
  locationItem: {
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  locationName: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  locationDetails: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  summaryLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  editIcon: {
    fontSize: 18,
  },
  summaryText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.primaryDark,
    marginBottom: theme.spacing.xs,
  },
  summarySubtext: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  continueButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md + 4,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: theme.spacing.md,
  },
  continueButtonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    color: theme.colors.white,
  },
  helperText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  detectingCard: {
    backgroundColor: theme.colors.white,
    borderRadius: 16,
    padding: theme.spacing.xl * 2,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  detectingText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.primary,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  detectingSubtext: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
});
