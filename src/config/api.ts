// API Configuration
// Replace this with your actual backend IP address when running on a physical device
// For Android Emulator: use 10.0.2.2:5000
// For iOS Simulator: use localhost:5000 or 127.0.0.1:5000
// For Physical Device: use your computer's local IP (e.g., 192.168.1.100:5000)
// For ngrok: use the ngrok URL WITHOUT port (e.g., https://abc123.ngrok-free.app)

export const API_CONFIG = {
  BASE_URL: __DEV__ 
    ? 'https://chantell-ironfisted-kieran.ngrok-free.dev'  // Remove :5000 from ngrok URL
    : 'https://your-production-api.com', // Production
};

// Helper function to get the full API URL
export const getApiUrl = (endpoint: string) => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};
