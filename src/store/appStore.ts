import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { FarmProfile, Language, RiskAlert, SoilData, WeatherData } from '../types';

interface AppState {
  // Language
  language: Language;
  setLanguage: (language: Language) => void;
  
  // Farm Profile
  farmProfile: FarmProfile | null;
  setFarmProfile: (profile: FarmProfile) => void;
  
  // Location (cached from onboarding)
  cachedLocation: { latitude: number; longitude: number } | null;
  setCachedLocation: (location: { latitude: number; longitude: number } | null) => void;
  
  // Data
  soilData: SoilData | null;
  setSoilData: (data: SoilData) => void;
  
  weatherData: WeatherData | null;
  setWeatherData: (data: WeatherData) => void;
  
  riskAlerts: RiskAlert[];
  setRiskAlerts: (alerts: RiskAlert[]) => void;
  
  // UI State
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  
  lastSync: string | null;
  setLastSync: (timestamp: string) => void;
  
  // Initialization
  initializeLanguage: () => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  language: 'en',
  setLanguage: async (language) => {
    set({ language });
    try {
      await AsyncStorage.setItem('app_language', language);
    } catch (error) {
      console.error('Failed to save language:', error);
    }
  },
  
  farmProfile: null,
  setFarmProfile: (profile) => set({ farmProfile: profile }),
  
  cachedLocation: null,
  setCachedLocation: (location) => set({ cachedLocation: location }),
  
  soilData: null,
  setSoilData: (data) => set({ soilData: data }),
  
  weatherData: null,
  setWeatherData: (data) => set({ weatherData: data }),
  
  riskAlerts: [],
  setRiskAlerts: (alerts) => set({ riskAlerts: alerts }),
  
  isOnline: true,
  setIsOnline: (online) => set({ isOnline: online }),
  
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  
  lastSync: null,
  setLastSync: (timestamp) => set({ lastSync: timestamp }),
  
  initializeLanguage: async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('app_language');
      if (savedLanguage && (savedLanguage === 'en' || savedLanguage === 'hi' || savedLanguage === 'te')) {
        set({ language: savedLanguage as Language });
      }
    } catch (error) {
      console.error('Failed to load language:', error);
    }
  },
}));
