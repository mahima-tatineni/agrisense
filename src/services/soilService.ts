import Papa from 'papaparse';

export interface SoilData {
  state: string;
  district: string;
  month: string;
  latitude: number;
  longitude: number;
  soil_type: string;
  soil_pH: number;
  nitrogen_mgkg: number;
  phosphorus_mgkg: number;
  potassium_mgkg: number;
  organic_carbon_pct: number;
  electrical_conductivity_dSm: number;
  soil_texture: string;
  avg_temperature_C: number;
  rainfall_mm: number;
  humidity_pct: number;
  wind_speed_kmh: number;
}

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Get NPK level category based on mg/kg values
export function getNitrogenLevel(value: number): { level: string; color: string; percentage: number } {
  if (value < 200) return { level: 'Low', color: '#d03f3f', percentage: 30 };
  if (value < 280) return { level: 'Medium', color: '#ffec19', percentage: 50 };
  return { level: 'High', color: '#248143', percentage: 75 };
}

export function getPhosphorusLevel(value: number): { level: string; color: string; percentage: number } {
  if (value < 11) return { level: 'Low', color: '#d03f3f', percentage: 30 };
  if (value < 22) return { level: 'Medium', color: '#ffec19', percentage: 50 };
  return { level: 'High', color: '#248143', percentage: 75 };
}

export function getPotassiumLevel(value: number): { level: string; color: string; percentage: number } {
  if (value < 110) return { level: 'Low', color: '#d03f3f', percentage: 30 };
  if (value < 280) return { level: 'Medium', color: '#ffec19', percentage: 50 };
  return { level: 'High', color: '#248143', percentage: 75 };
}

// Get pH category
export function getPhCategory(pH: number): string {
  if (pH < 6.5) return 'Acidic';
  if (pH <= 7.5) return 'Neutral';
  return 'Alkaline';
}

// Estimate moisture level based on soil texture and rainfall
export function estimateMoisture(soilTexture: string, rainfall: number): number {
  let baselineMoisture = 50;
  
  // Adjust based on soil texture
  if (soilTexture.includes('Clay')) {
    baselineMoisture = 70;
  } else if (soilTexture.includes('Loam')) {
    baselineMoisture = 60;
  } else if (soilTexture.includes('Sandy')) {
    baselineMoisture = 40;
  }
  
  // Adjust based on rainfall
  if (rainfall > 100) {
    baselineMoisture = Math.min(baselineMoisture + 15, 90);
  } else if (rainfall > 50) {
    baselineMoisture = Math.min(baselineMoisture + 10, 85);
  } else if (rainfall < 20) {
    baselineMoisture = Math.max(baselineMoisture - 15, 30);
  }
  
  return Math.round(baselineMoisture);
}

// Fetch and parse CSV data
let cachedSoilData: SoilData[] | null = null;

async function loadSoilData(): Promise<SoilData[]> {
  if (cachedSoilData) {
    return cachedSoilData;
  }

  try {
    // For React Native/Expo, we'll fetch from the backend API
    // For now, use a hardcoded subset of data as fallback
    console.log('⚠️ [SOIL] Using embedded soil data');
    
    // This is a temporary solution - ideally the CSV should be served by your backend
    const csvText = `state,district,month,latitude,longitude,soil_type,soil_pH,nitrogen_mgkg,phosphorus_mgkg,potassium_mgkg,organic_carbon_pct,electrical_conductivity_dSm,soil_texture,avg_temperature_C,rainfall_mm,humidity_pct,wind_speed_kmh
Madhya Pradesh,Gwalior,July,26.2183,78.1828,Black,8.59,265,10,304,0.45,0.5,Clay Loam,25.9,40,60,6.7
Gujarat,Surat,October,21.1702,72.8311,Black,8.35,208,15,386,0.54,0.19,Clay,28.2,88,56,6.5
Bihar,Muzaffarpur,September,26.1225,85.3906,Alluvial,7.71,244,23,154,0.55,0.43,Loamy,23.1,131,63,4.9
Uttar Pradesh,Varanasi,July,25.3176,82.9739,Alluvial,7.66,307,15,240,0.52,0.31,Sandy Loam,25.3,116,86,7.2
Maharashtra,Pune,August,18.5204,73.8567,Black,7.8,220,18,280,0.6,0.35,Clay Loam,24.5,95,75,5.8
Karnataka,Bangalore,September,12.9716,77.5946,Red,6.8,180,12,200,0.48,0.28,Sandy Loam,22.8,78,68,4.2
Tamil Nadu,Chennai,October,13.0827,80.2707,Alluvial,7.2,195,20,225,0.52,0.32,Loamy,28.5,110,82,6.5
West Bengal,Kolkata,August,22.5726,88.3639,Alluvial,7.5,240,25,190,0.58,0.38,Clay,27.2,145,88,5.3
Rajasthan,Jaipur,July,26.9124,75.7873,Sandy,8.2,150,8,180,0.35,0.22,Sandy,29.5,55,52,7.8
Punjab,Ludhiana,June,30.9010,75.8573,Alluvial,7.9,290,22,260,0.62,0.42,Loamy,26.8,85,70,6.2
Haryana,Karnal,June,29.6857,76.9905,Alluvial,8.1,275,19,245,0.58,0.40,Clay Loam,27.5,75,65,6.8
Andhra Pradesh,Vijayawada,September,16.5062,80.6480,Black,7.6,210,16,270,0.55,0.33,Clay,26.8,105,78,5.5
Telangana,Hyderabad,August,17.3850,78.4867,Red,7.3,195,14,235,0.50,0.30,Sandy Loam,25.2,92,72,5.0
Kerala,Kochi,October,9.9312,76.2673,Laterite,6.2,165,10,195,0.45,0.25,Sandy,26.5,185,85,4.8
Odisha,Bhubaneswar,September,20.2961,85.8245,Laterite,6.8,205,18,210,0.52,0.35,Loamy,27.8,125,80,5.8`;
    
    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results: Papa.ParseResult<SoilData>) => {
          cachedSoilData = results.data;
          console.log(`✅ [SOIL] Loaded ${cachedSoilData.length} soil data records`);
          resolve(cachedSoilData);
        },
        error: (error: Error) => {
          console.error('❌ [SOIL] Error parsing CSV:', error);
          reject(error);
        },
      });
    });
  } catch (error) {
    console.error('❌ [SOIL] Error loading CSV file:', error);
    throw error;
  }
}

// Get all unique locations from the dataset
export async function getAllLocations(): Promise<Array<{ state: string; district: string; latitude: number; longitude: number }>> {
  try {
    const allData = await loadSoilData();
    const uniqueLocations = new Map<string, { state: string; district: string; latitude: number; longitude: number }>();
    
    allData.forEach(row => {
      const key = `${row.state}-${row.district}`;
      if (!uniqueLocations.has(key)) {
        uniqueLocations.set(key, {
          state: row.state,
          district: row.district,
          latitude: row.latitude,
          longitude: row.longitude
        });
      }
    });
    
    return Array.from(uniqueLocations.values()).sort((a, b) => 
      a.state.localeCompare(b.state) || a.district.localeCompare(b.district)
    );
  } catch (error) {
    console.error('❌ [SOIL] Error getting locations:', error);
    return [];
  }
}

// Find closest soil data based on location
export async function getClosestSoilData(
  latitude: number,
  longitude: number,
  currentMonth?: string
): Promise<SoilData | null> {
  try {
    console.log(`🔍 [SOIL] Finding closest soil data for lat: ${latitude}, lon: ${longitude}`);
    
    const allData = await loadSoilData();
    
    if (!allData || allData.length === 0) {
      console.warn('⚠️ [SOIL] No soil data available');
      return null;
    }

    // Filter by current month if provided
    let filteredData = allData;
    if (currentMonth) {
      const monthFiltered = allData.filter(
        (row) => row.month?.toLowerCase() === currentMonth.toLowerCase()
      );
      if (monthFiltered.length > 0) {
        filteredData = monthFiltered;
        console.log(`📅 [SOIL] Filtered to ${filteredData.length} records for month: ${currentMonth}`);
      }
    }

    // Find closest location
    let closestData: SoilData | null = null;
    let minDistance = Infinity;

    for (const row of filteredData) {
      if (row.latitude && row.longitude) {
        const distance = calculateDistance(
          latitude,
          longitude,
          row.latitude,
          row.longitude
        );

        if (distance < minDistance) {
          minDistance = distance;
          closestData = row;
        }
      }
    }

    if (closestData) {
      console.log(
        `✅ [SOIL] Found closest location: ${closestData.district}, ${closestData.state} (${minDistance.toFixed(2)} km away)`
      );
      console.log(`📊 [SOIL] NPK values - N: ${closestData.nitrogen_mgkg}, P: ${closestData.phosphorus_mgkg}, K: ${closestData.potassium_mgkg}`);
    } else {
      console.warn('⚠️ [SOIL] No valid soil data found');
    }

    return closestData;
  } catch (error) {
    console.error('❌ [SOIL] Error fetching soil data:', error);
    return null;
  }
}
