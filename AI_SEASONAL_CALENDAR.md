# AI Seasonal Calendar Feature

## Overview
The AI Seasonal Calendar is a star feature that provides farmers with an intelligent, automated farming timeline based on their selected crop and location. It generates a complete schedule from sowing to harvest with specific dates for all farming activities.

## Features

### 1. Crop Selection Modal
- **AI Recommendations**: Shows top 3 crops recommended for the farmer's location based on dataset analysis
- **Complete Crop Library**: 10+ crops including Rice, Wheat, Cotton, Maize, Sugarcane, Soybean, Groundnut, Chickpea, Tomato, and Potato
- **Crop Details**: Each crop shows season (Kharif/Rabi/Year-round) and duration

### 2. AI-Powered Timeline Generation
When a crop is selected, the system:
- Queries the Groq LLM via the backend agent
- Generates a detailed farming calendar with specific dates
- Falls back to pre-configured timelines if AI is unavailable

### 3. Timeline Activities
The calendar includes:
- **Sowing**: Land preparation, sowing dates, transplanting
- **Watering**: Irrigation schedule with specific dates
- **Fertilizer**: NPK application dates with quantities
- **Pest Monitoring**: Pest check windows and treatments
- **Harvest**: Harvest window with indicators

### 4. Visual Timeline
- **Color-coded activities**: Each activity type has a unique color
- **Icon indicators**: Visual icons for quick identification (🌱 sowing, 💧 water, 🧪 fertilizer, 🐛 pest, 🌾 harvest)
- **Progress tracking**: Checkbox to mark activities as completed
- **Date countdown**: Shows "Today", "Tomorrow", "In X days", or "Past"

### 5. Interactive Features
- **Tap to complete**: Mark activities as done
- **Edit plan**: Change crop selection anytime
- **Persistent state**: Timeline stays visible until changed

## Example Timeline (Rice)

```
Day 5:  🌱 Land Preparation - Plow and level the field
Day 10: 🌱 Sowing - Sow seeds in nursery
Day 25: 🌱 Transplanting - Transplant 25-30 day old seedlings
Day 30: 💧 First Irrigation - Maintain 2-3 inches water level
Day 35: 🧪 First Fertilizer - Apply Nitrogen (Urea) - 50 kg/ha
Day 50: 📋 Weeding - Manual or chemical weeding
Day 55: 🧪 Second Fertilizer - Apply NPK - 40 kg/ha
Day 70: 🐛 Pest Monitoring - Check for stem borers
Day 85: 🧪 Third Fertilizer - Apply Potash - 30 kg/ha
Day 100: 🐛 Pest Check - Monitor for brown plant hopper
Day 115: 💧 Stop Irrigation - Drain field before harvest
Day 130: 🌾 Harvest - Harvest when 80% grains turn golden
```

## Technical Implementation

### Data Flow
1. User selects crop from modal
2. Frontend calls `/query-agent` endpoint with crop and location
3. Backend uses Groq LLM to generate farming calendar
4. Response is parsed into timeline events
5. Timeline is displayed with visual indicators

### Fallback System
If AI generation fails:
- Pre-configured timelines for major crops (Rice, Wheat)
- Generic timeline for other crops
- Ensures feature always works even without backend

### State Management
- Uses React hooks for local state
- Integrates with app store for location data
- Persists selected crop and timeline

## Benefits for Farmers

1. **No guesswork**: Specific dates for every activity
2. **Location-aware**: Recommendations based on their region
3. **Complete planning**: From sowing to harvest in one view
4. **Easy tracking**: Check off completed tasks
5. **Professional guidance**: AI-powered recommendations

## Future Enhancements

- Push notifications for upcoming activities
- Weather-based timeline adjustments
- Integration with actual planting dates
- Multi-crop planning
- Export calendar to phone calendar app
- Historical tracking of completed seasons
