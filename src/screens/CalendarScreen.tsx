import { Figtree_400Regular, Figtree_600SemiBold, Figtree_700Bold, useFonts } from '@expo-google-fonts/figtree';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { API_CONFIG } from '../config/api';
import { useAppStore } from '../store/appStore';

interface CropOption {
  name: string;
  icon: string;
  season: string;
  duration: string;
}

interface TimelineEvent {
  date: string;
  activity: string;
  description: string;
  type: 'sowing' | 'watering' | 'fertilizer' | 'pest' | 'harvest' | 'other';
  completed: boolean;
}

interface SeasonalPlan {
  crop: string;
  sowingMonth: string;
  timeline: TimelineEvent[];
}

export default function CalendarScreen() {
  const [fontsLoaded] = useFonts({
    Figtree_400Regular,
    Figtree_600SemiBold,
    Figtree_700Bold,
  });

  const { farmProfile, cachedLocation } = useAppStore();
  const [showCropModal, setShowCropModal] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState<string | null>(null);
  const [seasonalPlan, setSeasonalPlan] = useState<SeasonalPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<CropOption[]>([]);

  const cropOptions: CropOption[] = [
    { name: 'Rice', icon: '🌾', season: 'Kharif', duration: '120-150 days' },
    { name: 'Wheat', icon: '🌾', season: 'Rabi', duration: '120-130 days' },
    { name: 'Cotton', icon: '🌱', season: 'Kharif', duration: '150-180 days' },
    { name: 'Maize', icon: '🌽', season: 'Kharif/Rabi', duration: '80-110 days' },
    { name: 'Sugarcane', icon: '🌿', season: 'Year-round', duration: '12-18 months' },
    { name: 'Soybean', icon: '🫘', season: 'Kharif', duration: '90-120 days' },
    { name: 'Groundnut', icon: '🥜', season: 'Kharif/Rabi', duration: '100-150 days' },
    { name: 'Chickpea', icon: '🫘', season: 'Rabi', duration: '100-120 days' },
    { name: 'Tomato', icon: '🍅', season: 'Year-round', duration: '60-80 days' },
    { name: 'Potato', icon: '🥔', season: 'Rabi', duration: '90-120 days' },
  ];

  useEffect(() => {
    fetchAISuggestions();
  }, []);

  const fetchAISuggestions = async () => {
    try {
      const location = farmProfile?.location 
        ? `${farmProfile.location.district}, ${farmProfile.location.state}`
        : 'India';

      const response = await fetch(`${API_CONFIG.BASE_URL}/query-agent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'What crops should I plant this season? Give me top 3 recommendations.',
          farm_state: { location },
          language: 'en',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.dataset_result?.recommendations) {
          const suggestions = data.dataset_result.recommendations.slice(0, 3).map((rec: any) => {
            const matchedCrop = cropOptions.find(c => 
              c.name.toLowerCase() === rec.crop.toLowerCase()
            );
            return matchedCrop || {
              name: rec.crop,
              icon: '🌱',
              season: 'Current',
              duration: 'Varies'
            };
          });
          setAiSuggestions(suggestions);
        }
      }
    } catch (error) {
      console.error('Error fetching AI suggestions:', error);
    }
  };

  const generateSeasonalPlan = async (crop: string) => {
    setLoading(true);
    try {
      const location = farmProfile?.location 
        ? `${farmProfile.location.district}, ${farmProfile.location.state}`
        : 'India';
      
      const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });

      const response = await fetch(`${API_CONFIG.BASE_URL}/query-agent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `Create a detailed farming calendar for ${crop} starting from ${currentMonth}. Include: sowing dates, watering schedule, fertilizer application dates, pest monitoring periods, and harvest window. Format as a timeline with specific dates.`,
          farm_state: { 
            location,
            crop: crop,
            sowing_month: currentMonth
          },
          language: 'en',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const timeline = parseTimelineFromResponse(data.response, crop);
        setSeasonalPlan({
          crop,
          sowingMonth: currentMonth,
          timeline
        });
      } else {
        // Fallback to generated timeline
        const timeline = generateFallbackTimeline(crop);
        setSeasonalPlan({
          crop,
          sowingMonth: currentMonth,
          timeline
        });
      }
    } catch (error) {
      console.error('Error generating seasonal plan:', error);
      const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
      const timeline = generateFallbackTimeline(crop);
      setSeasonalPlan({
        crop,
        sowingMonth: currentMonth,
        timeline
      });
    } finally {
      setLoading(false);
      setShowCropModal(false);
    }
  };

  const parseTimelineFromResponse = (response: string, crop: string): TimelineEvent[] => {
    // Try to extract timeline events from AI response
    const events: TimelineEvent[] = [];
    const today = new Date();
    
    // Look for date patterns and activities
    const lines = response.split('\n');
    lines.forEach(line => {
      if (line.includes('sowing') || line.includes('Sowing')) {
        events.push({
          date: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          activity: 'Sowing',
          description: line.trim(),
          type: 'sowing',
          completed: false
        });
      }
      if (line.includes('water') || line.includes('irrigation')) {
        events.push({
          date: new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          activity: 'Watering',
          description: line.trim(),
          type: 'watering',
          completed: false
        });
      }
      if (line.includes('fertilizer') || line.includes('Fertilizer')) {
        events.push({
          date: new Date(today.getTime() + 21 * 24 * 60 * 60 * 1000).toISOString(),
          activity: 'Apply Fertilizer',
          description: line.trim(),
          type: 'fertilizer',
          completed: false
        });
      }
    });

    return events.length > 0 ? events : generateFallbackTimeline(crop);
  };

  const generateFallbackTimeline = (crop: string): TimelineEvent[] => {
    const today = new Date();
    const addDays = (days: number) => new Date(today.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

    const cropTimelines: { [key: string]: TimelineEvent[] } = {
      'Rice': [
        { date: addDays(5), activity: 'Land Preparation', description: 'Plow and level the field, prepare nursery beds', type: 'sowing', completed: false },
        { date: addDays(10), activity: 'Sowing', description: 'Sow seeds in nursery or direct seeding', type: 'sowing', completed: false },
        { date: addDays(25), activity: 'Transplanting', description: 'Transplant 25-30 day old seedlings', type: 'sowing', completed: false },
        { date: addDays(30), activity: 'First Irrigation', description: 'Maintain 2-3 inches water level', type: 'watering', completed: false },
        { date: addDays(35), activity: 'First Fertilizer', description: 'Apply Nitrogen (Urea) - 50 kg/ha', type: 'fertilizer', completed: false },
        { date: addDays(50), activity: 'Weeding', description: 'Manual or chemical weeding', type: 'other', completed: false },
        { date: addDays(55), activity: 'Second Fertilizer', description: 'Apply NPK - 40 kg/ha', type: 'fertilizer', completed: false },
        { date: addDays(70), activity: 'Pest Monitoring', description: 'Check for stem borers, leaf folders', type: 'pest', completed: false },
        { date: addDays(85), activity: 'Third Fertilizer', description: 'Apply Potash - 30 kg/ha', type: 'fertilizer', completed: false },
        { date: addDays(100), activity: 'Pest Check', description: 'Monitor for brown plant hopper', type: 'pest', completed: false },
        { date: addDays(115), activity: 'Stop Irrigation', description: 'Drain field 10-15 days before harvest', type: 'watering', completed: false },
        { date: addDays(130), activity: 'Harvest', description: 'Harvest when 80% grains turn golden', type: 'harvest', completed: false },
      ],
      'Wheat': [
        { date: addDays(3), activity: 'Land Preparation', description: 'Deep plowing and leveling', type: 'sowing', completed: false },
        { date: addDays(7), activity: 'Sowing', description: 'Sow seeds at 100 kg/ha', type: 'sowing', completed: false },
        { date: addDays(20), activity: 'First Irrigation', description: 'Crown root initiation stage', type: 'watering', completed: false },
        { date: addDays(25), activity: 'First Fertilizer', description: 'Apply Nitrogen - 60 kg/ha', type: 'fertilizer', completed: false },
        { date: addDays(40), activity: 'Second Irrigation', description: 'Tillering stage', type: 'watering', completed: false },
        { date: addDays(50), activity: 'Weeding', description: 'Remove weeds manually or chemically', type: 'other', completed: false },
        { date: addDays(60), activity: 'Third Irrigation', description: 'Jointing stage', type: 'watering', completed: false },
        { date: addDays(65), activity: 'Second Fertilizer', description: 'Apply Nitrogen - 40 kg/ha', type: 'fertilizer', completed: false },
        { date: addDays(75), activity: 'Pest Monitoring', description: 'Check for aphids and termites', type: 'pest', completed: false },
        { date: addDays(85), activity: 'Fourth Irrigation', description: 'Flowering stage', type: 'watering', completed: false },
        { date: addDays(100), activity: 'Fifth Irrigation', description: 'Milk stage', type: 'watering', completed: false },
        { date: addDays(120), activity: 'Harvest', description: 'Harvest when moisture is 20-25%', type: 'harvest', completed: false },
      ],
    };

    return cropTimelines[crop] || [
      { date: addDays(7), activity: 'Sowing', description: `Sow ${crop} seeds`, type: 'sowing', completed: false },
      { date: addDays(14), activity: 'First Watering', description: 'Initial irrigation', type: 'watering', completed: false },
      { date: addDays(21), activity: 'Fertilizer Application', description: 'Apply base fertilizer', type: 'fertilizer', completed: false },
      { date: addDays(35), activity: 'Pest Monitoring', description: 'Check for pests and diseases', type: 'pest', completed: false },
      { date: addDays(50), activity: 'Second Fertilizer', description: 'Apply top dressing', type: 'fertilizer', completed: false },
      { date: addDays(90), activity: 'Harvest', description: `Harvest ${crop}`, type: 'harvest', completed: false },
    ];
  };

  const toggleComplete = (index: number) => {
    if (!seasonalPlan) return;
    const updatedTimeline = [...seasonalPlan.timeline];
    updatedTimeline[index].completed = !updatedTimeline[index].completed;
    setSeasonalPlan({ ...seasonalPlan, timeline: updatedTimeline });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDaysUntil = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return 'Past';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'sowing': return '🌱';
      case 'watering': return '💧';
      case 'fertilizer': return '🧪';
      case 'pest': return '🐛';
      case 'harvest': return '🌾';
      default: return '📋';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'sowing': return '#8bae66';
      case 'watering': return '#4A90E2';
      case 'fertilizer': return '#F5A623';
      case 'pest': return '#D0021B';
      case 'harvest': return '#7ED321';
      default: return '#8bae66';
    }
  };

  if (!fontsLoaded) {
    return (
      <LinearGradient colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']} style={styles.container}>
        <ActivityIndicator size="large" color="#ebd5ab" />
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.header}>Seasonal Calendar</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location?.district || 'Your'}, {farmProfile?.location?.state || 'Location'}
        </Text>

        {/* Add Crop Button */}
        {!seasonalPlan && (
          <Animated.View entering={FadeInDown.duration(400)}>
            <Pressable style={styles.addCropButton} onPress={() => setShowCropModal(true)}>
              <MaterialCommunityIcons name="plus-circle" size={24} color="#1b211a" />
              <Text style={styles.addCropButtonText}>Create Farming Calendar</Text>
            </Pressable>
            <Text style={styles.helperText}>
              Select a crop to generate an AI-powered farming timeline with watering, fertilizer, and harvest schedules
            </Text>
          </Animated.View>
        )}

        {/* Current Plan Header */}
        {seasonalPlan && (
          <Animated.View entering={FadeInDown.duration(400)} style={styles.planHeader}>
            <View style={styles.planHeaderContent}>
              <Text style={styles.planCropName}>{seasonalPlan.crop}</Text>
              <Text style={styles.planMonth}>Started: {seasonalPlan.sowingMonth}</Text>
            </View>
            <Pressable onPress={() => setShowCropModal(true)} style={styles.changeCropButton}>
              <Feather name="edit-2" size={20} color="#ebd5ab" />
            </Pressable>
          </Animated.View>
        )}

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#ebd5ab" />
            <Text style={styles.loadingText}>Generating your farming calendar...</Text>
          </View>
        )}

        {/* Timeline */}
        {seasonalPlan && !loading && (
          <View style={styles.timelineContainer}>
            <Text style={styles.sectionTitle}>Farming Timeline</Text>
            {seasonalPlan.timeline.map((event, index) => (
              <Animated.View
                key={index}
                entering={FadeInDown.delay(index * 50).duration(400)}
                style={styles.timelineItem}
              >
                <View style={styles.timelineLine}>
                  <View style={[styles.timelineDot, { backgroundColor: getActivityColor(event.type) }]}>
                    <Text style={styles.timelineIcon}>{getActivityIcon(event.type)}</Text>
                  </View>
                  {index < seasonalPlan.timeline.length - 1 && <View style={styles.timelineConnector} />}
                </View>

                <Pressable
                  style={[styles.eventCard, event.completed && styles.eventCardCompleted]}
                  onPress={() => toggleComplete(index)}
                >
                  <View style={styles.eventHeader}>
                    <View>
                      <Text style={styles.eventDate}>{formatDate(event.date)}</Text>
                      <Text style={styles.eventDaysUntil}>{getDaysUntil(event.date)}</Text>
                    </View>
                    <View style={[styles.checkbox, event.completed && styles.checkboxChecked]}>
                      {event.completed && <Feather name="check" size={16} color="#1b211a" />}
                    </View>
                  </View>

                  <Text style={[styles.eventActivity, event.completed && styles.eventActivityCompleted]}>
                    {event.activity}
                  </Text>
                  <Text style={styles.eventDescription}>{event.description}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Crop Selection Modal */}
      <Modal visible={showCropModal} transparent animationType="slide" onRequestClose={() => setShowCropModal(false)}>
        <View style={styles.modalOverlay}>
          <Animated.View entering={FadeInDown.duration(300)} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Your Crop</Text>
              <Pressable onPress={() => setShowCropModal(false)}>
                <Feather name="x" size={24} color="#ebd5ab" />
              </Pressable>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* AI Suggestions */}
              {aiSuggestions.length > 0 && (
                <View style={styles.suggestionsSection}>
                  <Text style={styles.suggestionsTitle}>🤖 AI Recommendations for Your Location</Text>
                  {aiSuggestions.map((crop, index) => (
                    <Pressable
                      key={`ai-${index}`}
                      style={styles.cropOptionHighlight}
                      onPress={() => {
                        setSelectedCrop(crop.name);
                        generateSeasonalPlan(crop.name);
                      }}
                    >
                      <Text style={styles.cropIcon}>{crop.icon}</Text>
                      <View style={styles.cropInfo}>
                        <Text style={styles.cropName}>{crop.name}</Text>
                        <Text style={styles.cropDetails}>{crop.season} • {crop.duration}</Text>
                      </View>
                      <View style={styles.recommendedBadge}>
                        <Text style={styles.recommendedText}>⭐ Recommended</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              )}

              {/* All Crops */}
              <Text style={styles.allCropsTitle}>All Crops</Text>
              {cropOptions.map((crop, index) => (
                <Pressable
                  key={index}
                  style={styles.cropOption}
                  onPress={() => {
                    setSelectedCrop(crop.name);
                    generateSeasonalPlan(crop.name);
                  }}
                >
                  <Text style={styles.cropIcon}>{crop.icon}</Text>
                  <View style={styles.cropInfo}>
                    <Text style={styles.cropName}>{crop.name}</Text>
                    <Text style={styles.cropDetails}>{crop.season} • {crop.duration}</Text>
                  </View>
                  <Feather name="chevron-right" size={20} color="#8bae66" />
                </Pressable>
              ))}
            </ScrollView>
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
    marginBottom: 24,
  },
  addCropButton: {
    backgroundColor: '#ebd5ab',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  addCropButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#1b211a',
  },
  helperText: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#1b211a',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
  planHeader: {
    backgroundColor: '#1b211a',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  planHeaderContent: {
    flex: 1,
  },
  planCropName: {
    fontSize: 24,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 4,
  },
  planMonth: {
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  changeCropButton: {
    padding: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    fontFamily: 'Figtree_400Regular',
    color: '#1b211a',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
    marginBottom: 16,
  },
  timelineContainer: {
    marginBottom: 20,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineLine: {
    alignItems: 'center',
    marginRight: 16,
  },
  timelineDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  timelineIcon: {
    fontSize: 20,
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    backgroundColor: '#8bae66',
    marginTop: 4,
  },
  eventCard: {
    flex: 1,
    backgroundColor: '#1b211a',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  eventCardCompleted: {
    opacity: 0.6,
    backgroundColor: '#2a3129',
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  eventDate: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
    marginBottom: 2,
  },
  eventDaysUntil: {
    fontSize: 12,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#8bae66',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#ebd5ab',
    borderColor: '#ebd5ab',
  },
  eventActivity: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 6,
  },
  eventActivityCompleted: {
    textDecorationLine: 'line-through',
    color: '#8bae66',
  },
  eventDescription: {
    fontSize: 13,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1b211a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#8bae66',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
  },
  modalScroll: {
    padding: 20,
  },
  suggestionsSection: {
    marginBottom: 24,
  },
  suggestionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#ebd5ab',
    marginBottom: 12,
  },
  cropOptionHighlight: {
    backgroundColor: '#2a3129',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#8bae66',
  },
  allCropsTitle: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#8bae66',
    marginBottom: 12,
  },
  cropOption: {
    backgroundColor: '#2a3129',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cropIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  cropInfo: {
    flex: 1,
  },
  cropName: {
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'Figtree_700Bold',
    color: '#ebd5ab',
    marginBottom: 4,
  },
  cropDetails: {
    fontSize: 12,
    fontFamily: 'Figtree_400Regular',
    color: '#8bae66',
  },
  recommendedBadge: {
    backgroundColor: '#ebd5ab',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  recommendedText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold',
    color: '#1b211a',
  },
});
