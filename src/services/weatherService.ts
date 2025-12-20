import * as Location from 'expo-location';

const RAPIDAPI_KEY = '2431ac6813mshdfd7013cc52e529p1e9289jsnc3af44fa95af';
const RAPIDAPI_HOST = 'open-weather13.p.rapidapi.com';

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
 * Fetch weather forecast from RapidAPI
 */
export const fetchWeatherForecast = async (
  latitude: number,
  longitude: number
): Promise<WeatherResponse | null> => {
  try {
    console.log(
      `🌤️ [WEATHER] Fetching forecast for: ${latitude}, ${longitude}`
    );

    const url = `https://${RAPIDAPI_HOST}/fivedaysforcast?latitude=${latitude}&longitude=${longitude}&lang=EN`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': RAPIDAPI_HOST,
        'x-rapidapi-key': RAPIDAPI_KEY,
      },
    });

    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data: WeatherResponse = await response.json();
    console.log(`✅ [WEATHER] Forecast received: ${data.list.length} entries`);

    return data;
  } catch (error) {
    console.error('❌ [WEATHER] Error fetching weather:', error);
    return null;
  }
};

/**
 * Convert Kelvin to Celsius
 */
const kelvinToCelsius = (kelvin: number): number => {
  return Math.round(kelvin - 273.15);
};

/**
 * Get current weather from forecast data
 */
export const getCurrentWeatherFromForecast = (
  forecast: WeatherResponse
): CurrentWeather => {
  const current = forecast.list[0];

  return {
    temperature: kelvinToCelsius(current.main.temp),
    humidity: current.main.humidity,
    rainfall: current.rain?.['3h'] || current.snow?.['3h'] || 0,
    condition: current.weather[0].description,
    feelsLike: kelvinToCelsius(current.main.feels_like),
    windSpeed: current.wind.speed,
    location: forecast.city.name,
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

      return getCurrentWeatherFromForecast(forecast);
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
 * Get daily forecast summary
 */
export const getDailyForecast = (
  forecast: WeatherResponse
): Array<{
  date: string;
  tempMin: number;
  tempMax: number;
  condition: string;
  rainfall: number;
}> => {
  const dailyData: { [key: string]: any } = {};

  forecast.list.forEach((item) => {
    const date = item.dt_txt.split(' ')[0];

    if (!dailyData[date]) {
      dailyData[date] = {
        date,
        tempMin: kelvinToCelsius(item.main.temp_min),
        tempMax: kelvinToCelsius(item.main.temp_max),
        condition: item.weather[0].description,
        rainfall: item.rain?.['3h'] || item.snow?.['3h'] || 0,
      };
    } else {
      dailyData[date].tempMin = Math.min(
        dailyData[date].tempMin,
        kelvinToCelsius(item.main.temp_min)
      );
      dailyData[date].tempMax = Math.max(
        dailyData[date].tempMax,
        kelvinToCelsius(item.main.temp_max)
      );
      dailyData[date].rainfall += item.rain?.['3h'] || item.snow?.['3h'] || 0;
    }
  });

  return Object.values(dailyData).slice(0, 5);
};
