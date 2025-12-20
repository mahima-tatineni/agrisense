export type Language = 'en' | 'hi' | 'te';

export interface FarmProfile {
  id: string;
  location: {
    state: string;
    district: string;
    latitude?: number;
    longitude?: number;
  };
  soilType?: string;
  landSize?: number;
  currentCrop?: string;
  crops?: string[];
  waterAvailability?: string;
  riskTolerance?: string;
  lastUpdated: string;
}

export interface SoilData {
  type: string;
  ph: number;
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  organicCarbon: number;
  moisture: number;
  lastTested: string;
}

export interface CropRecommendation {
  name: string;
  category: 'safe' | 'balanced' | 'high-profit';
  expectedYield: number;
  waterRequirement: string;
  confidence: number;
  reasoning: string;
  riskLevel: number;
}

export interface WaterPlan {
  totalRequired: number;
  schedule: Array<{
    stage: string;
    amount: number;
    frequency: string;
    timing: string;
  }>;
}

export interface FertilizerPlan {
  schedule: Array<{
    stage: string;
    type: string;
    amount: number;
    timing: string;
  }>;
}

export interface RiskAlert {
  id: string;
  type: 'weather' | 'pest' | 'disease' | 'market';
  severity: 'low' | 'medium' | 'high';
  message: string;
  action: string;
  timestamp: string;
}

export interface CalendarEvent {
  id: string;
  date: string;
  activity: string;
  description: string;
  completed: boolean;
}

export interface ChatMessage {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
  audioUrl?: string;
}

export interface SimulationResult {
  crop: string;
  sowingMonth: string;
  waterAvailability: string;
  yieldEstimate: number;
  riskPercentage: number;
  healthScore: number;
  analysis: string;
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  condition: string;
  windSpeed?: number;
}
