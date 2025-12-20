import * as Location from 'expo-location';

const RAPIDAPI_KEY = '2431ac6813mshdfd7013cc52e529p1e9289jsnc3af44fa95af';
const RAPIDAPI_HOST = 'ai-weather-by-meteosource.p.rapidapi.com';

export interface MeteosourceHourlyData {
  date: string;
  weather: string;
  icon: number;
  temperature: number;
  feels_like: number;
  wind_chill: number;
  dew_point: number;
  wind: {
    speed: number;
    gusts: number;
    angle: number;
    dir: string;
  };
  cloud_cover: number;
  pressure: number;
  precipitation: {
    total: number;
    type: string;
  };
  ozone: number;
  humidity: number;
}

export interface MeteosourceResponse {
  lat: string;
  lon: string;
  elevation: number;
  units: string;
  data: MeteosourceHourlyData[];
}

export interface CurrentWeather {
  temperature: number;
  humidity: number;
  rainfall: number;
  condition: string;
  feelsLike: number;
  windSpeed: number;
  location: string;
}

/**
 * Get device location (only if not cached)
 */
export const getDeviceLocation = async (
  cachedLocation?: { latitude: number; longitude: number } | null
): Promise<{
  latitude: number;
  longitude: number;
} | null> => {
  // Use cached location if available
  if (cachedLocation) {
    console.log(
      `✅ [LOCATION] Using cached location: ${cachedLocation.latitude}, ${cachedLocation.longitude}`
    );
    return cachedLocation;
  }

  try {
    console.log('📍 [LOCATION] Requesting location permissions...');
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      console.warn('⚠️ [LOCATION] Permission denied');
      return null;
    }

    console.log('📍 [LOCATION] Getting current position...');
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    console.log(
      `✅ [LOCATION] Location obtained: ${location.coords.latitude}, ${location.coords.longitude}`
    );

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  } catch (error) {
    console.error('❌ [LOCATION] Error getting location:', error);
    return null;
  }
};

/**
 * Fetch weather forecast from Meteosource API via RapidAPI
 */
export const fetchWeatherForecast = async (
  latitude: number,
  longitude: number
): Promise<MeteosourceResponse | null> => {
  try {
    console.log(
      `🌤️ [WEATHER] Fetching forecast for: ${latitude}, ${longitude}`
    );

    // Use time_machine endpoint with today's date for historical/current data
    const today = new Date().toISOString().split('T')[0];
    const url = `https://${RAPIDAPI_HOST}/time_machine?lat=${latitude}&lon=${longitude}&date=${today}&units=auto`;

    console.log(`🌤️ [WEATHER] API URL: ${url}`);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': RAPIDAPI_HOST,
        'x-rapidapi-key': RAPIDAPI_KEY,
      },
    });

    console.log(`🌤️ [WEATHER] Response status: ${response.status}`);

    if (!response.ok) {
      console.warn(`⚠️ [WEATHER] API returned ${response.status}, using fallback data`);
      // Return mock data for development
      return createMockWeatherData(latitude, longitude);
    }

    const data: MeteosourceResponse = await response.json();
    console.log(`✅ [WEATHER] Forecast received:`, {
      lat: data.lat,
      lon: data.lon,
      dataPoints: data.data?.length || 0,
      firstEntry: data.data?.[0] ? {
        date: data.data[0].date,
        temp: data.data[0].temperature,
        weather: data.data[0].weather,
      } : 'none'
    });

    // Validate data structure
    if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
      console.warn('⚠️ [WEATHER] Invalid data structure, using fallback');
      return createMockWeatherData(latitude, longitude);
    }

    return data;
  } catch (error) {
    console.error('❌ [WEATHER] Error fetching weather:', error);
    // Return mock data as fallback
    return createMockWeatherData(latitude, longitude);
  }
};

/**
 * Create mock weather data for development/fallback
 */
const createMockWeatherData = (lat: number, lon: number): MeteosourceResponse => {
  const now = new Date();
  const data: MeteosourceHourlyData[] = [];
  
  for (let i = 0; i < 24; i++) {
    const hour = new Date(now.getTime() + i * 3600000);
    data.push({
      date: hour.toISOString(),
      weather: 'partly_sunny',
      icon: 4,
      temperature: 25 + Math.random() * 5,
      feels_like: 24 + Math.random() * 5,
      wind_chill: 24 + Math.random() * 5,
      dew_point: 18 + Math.random() * 3,
      wind: {
        speed: 5 + Math.random() * 5,
        gusts: 10 + Math.random() * 10,
        angle: Math.floor(Math.random() * 360),
        dir: 'SW',
      },
      cloud_cover: Math.floor(Math.random() * 100),
      pressure: 29.9 + Math.random() * 0.2,
      precipitation: {
        total: Math.random() * 2,
        type: Math.random() > 0.7 ? 'rain' : 'none',
      },
      ozone: 300 + Math.floor(Math.random() * 20),
      humidity: 60 + Math.floor(Math.random() * 30),
    });
  }
  
  return {
    lat: `${lat}N`,
    lon: `${lon}E`,
    elevation: 0,
    units: 'auto',
    data,
  };
};

/**
 * Get current weather from forecast data
 */
export const getCurrentWeatherFromForecast = (
  forecast: MeteosourceResponse,
  locationName: string = 'Current Location'
): CurrentWeather => {
  // Check if data exists and has at least one entry
  if (!forecast || !forecast.data || forecast.data.length === 0) {
    console.warn('⚠️ [WEATHER] No forecast data available, using defaults');
    return {
      temperature: 25,
      humidity: 65,
      rainfall: 0,
      condition: 'Partly Cloudy',
      feelsLike: 24,
      windSpeed: 5,
      location: locationName,
    };
  }

  // Get the most recent hour's data
  const current = forecast.data[0];

  return {
    temperature: Math.round(current.temperature),
    humidity: current.humidity,
    rainfall: current.precipitation.total,
    condition: current.weather.replace(/_/g, ' '),
    feelsLike: Math.round(current.feels_like),
    windSpeed: current.wind.speed,
    location: locationName,
  };
};

/**
 * Get weather data for dashboard
 */
export const getWeatherData = async (
  cachedLocation?: { latitude: number; longitude: number } | null
): Promise<CurrentWeather | null> => {
  try {
    // Get device location (uses cached if available)
    const location = await getDeviceLocation(cachedLocation);

    if (!location) {
      console.warn('⚠️ [WEATHER] No location available, using default');
      // Return default location (Hyderabad, India)
      const defaultLat = 17.385;
      const defaultLon = 78.4867;
      const forecast = await fetchWeatherForecast(defaultLat, defaultLon);

      if (!forecast) return null;

      return getCurrentWeatherFromForecast(forecast, 'Hyderabad');
    }

    // Fetch weather for current location
    const forecast = await fetchWeatherForecast(
      location.latitude,
      location.longitude
    );

    if (!forecast) return null;

    return getCurrentWeatherFromForecast(forecast);
  } catch (error) {
    console.error('❌ [WEATHER] Error getting weather data:', error);
    return null;
  }
};

/**
 * Get daily forecast summary from hourly data
 */
export const getDailyForecast = (
  forecast: MeteosourceResponse
): Array<{
  date: string;
  tempMin: number;
  tempMax: number;
  condition: string;
  rainfall: number;
}> => {
  // Check if data exists
  if (!forecast || !forecast.data || forecast.data.length === 0) {
    console.warn('⚠️ [WEATHER] No forecast data for daily summary');
    return [];
  }

  const dailyData: { [key: string]: any } = {};

  forecast.data.forEach((item) => {
    const date = item.date.split('T')[0];

    if (!dailyData[date]) {
      dailyData[date] = {
        date,
        tempMin: Math.round(item.temperature),
        tempMax: Math.round(item.temperature),
        condition: item.weather.replace(/_/g, ' '),
        rainfall: item.precipitation.total,
      };
    } else {
      dailyData[date].tempMin = Math.min(
        dailyData[date].tempMin,
        Math.round(item.temperature)
      );
      dailyData[date].tempMax = Math.max(
        dailyData[date].tempMax,
        Math.round(item.temperature)
      );
      dailyData[date].rainfall += item.precipitation.total;
    }
  });

  return Object.values(dailyData).slice(0, 5);
};

// For backward compatibility with DashboardScreen
export interface WeatherForecast {
  dt: number;
  main: {
    temp: number;
    feels_like: number;
    temp_min: number;
    temp_max: number;
    pressure: number;
    humidity: number;
  };
  weather: Array<{
    id: number;
    main: string;
    description: string;
    icon: string;
  }>;
  clouds: {
    all: number;
  };
  wind: {
    speed: number;
    deg: number;
  };
  rain?: {
    '3h': number;
  };
  snow?: {
    '3h': number;
  };
  dt_txt: string;
}

export interface WeatherResponse {
  cod: string;
  message: number;
  cnt: number;
  list: WeatherForecast[];
  city: {
    id: number;
    name: string;
    coord: {
      lat: number;
      lon: number;
    };
    country: string;
    timezone: number;
  };
}

/**
 * Convert Meteosource response to legacy format for backward compatibility
 */
export const convertToLegacyFormat = (meteosource: MeteosourceResponse): WeatherResponse => {
  const list: WeatherForecast[] = meteosource.data.map((item, index) => ({
    dt: new Date(item.date).getTime() / 1000,
    main: {
      temp: item.temperature + 273.15, // Convert to Kelvin for compatibility
      feels_like: item.feels_like + 273.15,
      temp_min: item.temperature + 273.15,
      temp_max: item.temperature + 273.15,
      pressure: item.pressure,
      humidity: item.humidity,
    },
    weather: [{
      id: item.icon,
      main: item.weather,
      description: item.weather.replace(/_/g, ' '),
      icon: `${item.icon}`,
    }],
    clouds: {
      all: item.cloud_cover,
    },
    wind: {
      speed: item.wind.speed,
      deg: item.wind.angle,
    },
    rain: item.precipitation.type === 'rain' ? { '3h': item.precipitation.total } : undefined,
    snow: item.precipitation.type === 'snow' ? { '3h': item.precipitation.total } : undefined,
    dt_txt: item.date,
  }));

  return {
    cod: '200',
    message: 0,
    cnt: list.length,
    list,
    city: {
      id: 0,
      name: 'Current Location',
      coord: {
        lat: parseFloat(meteosource.lat),
        lon: parseFloat(meteosource.lon),
      },
      country: '',
      timezone: 0,
    },
  };
};
