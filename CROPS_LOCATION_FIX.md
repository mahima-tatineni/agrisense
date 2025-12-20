# Crops Screen Location Fix

## Issue
The CropsScreen was showing "Could not fetch location, using default" even though the weather service was successfully fetching and logging location coordinates (lat/lon). The reverse geocoding was failing with a 403 error from OpenStreetMap Nominatim API.

## Root Causes
1. **Not using cached location**: CropsScreen wasn't accessing the cached location from the app store that DashboardScreen had already fetched
2. **Wrong geocoding API**: Using OpenStreetMap Nominatim directly via fetch was being blocked (403 error) due to rate limiting or missing user agent headers

## Solution

### 1. Updated CropsScreen to use cached location
- Added `cachedLocation` to the destructured variables from `useAppStore()`
- Modified `fetchRecommendations()` to check for cached location first before fetching new location
- Added better logging to track the location flow

### 2. Improved location flow
```typescript
// Check cached location first
let location = cachedLocation;

// Only fetch if no cached location
if (!location) {
  location = await getDeviceLocation();
  if (location) {
    // Cache for future use
    useAppStore.getState().setCachedLocation(location);
  }
}
```

### 3. Fixed reverse geocoding
- **Changed from**: OpenStreetMap Nominatim API via fetch (was getting 403 errors)
- **Changed to**: Expo Location's `reverseGeocodeAsync()` (same as LocationScreen uses)
- This is more reliable and doesn't have rate limiting issues
- Matches the pattern used successfully in LocationScreen.tsx

```typescript
// Import Location from expo-location
const Location = await import('expo-location');

const reverseGeocode = await Location.reverseGeocodeAsync({
  latitude: location.latitude,
  longitude: location.longitude,
});

if (reverseGeocode.length > 0) {
  const place = reverseGeocode[0];
  const state = place.region || 'Unknown State';
  const district = place.subregion || place.city || place.district || 'Unknown District';
  // Use the geocoded location...
}
```

## Benefits
- Faster location resolution (uses cached data when available)
- Consistent location across all screens
- Reduced API calls to location services
- Better error tracking with enhanced logging
- **No more 403 errors** - using proper Expo Location API instead of direct HTTP calls
- Consistent geocoding approach across LocationScreen and CropsScreen

## Testing
The fix ensures that:
1. If DashboardScreen has already fetched location, CropsScreen reuses it
2. If no cached location exists, CropsScreen fetches and caches it
3. Reverse geocoding uses Expo Location API (same as LocationScreen)
4. Fallback to default recommendations only when all location methods fail
5. No more 403 errors from OpenStreetMap API
