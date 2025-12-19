# Simulator What-If Analysis Update

## What Changed

The Simulator screen has been completely redesigned with interactive sliders for what-if analysis, integrated with the backend CSV dataset.

## New Features

### 1. Interactive Sliders

#### Temperature Slider
- **Range**: Base temperature ±5°C
- **Step**: 1°C increments
- **Icon**: 🔥 (hot), ❄️ (cold), 🌤️ (normal)
- **Shows delta**: Displays change from base temperature

#### Rainfall Slider
- **Range**: 0-200mm
- **Step**: 10mm increments
- **Icons**: ☀️ (dry), 🌤️ (light), 🌧️ (moderate), ⛈️ (heavy)
- **Shows delta**: Displays change from base rainfall

#### Water Availability Slider
- **Range**: 0-100 (Low/Medium-Low/Medium/High)
- **Step**: 25 (4 levels)
- **Icons**: 🏜️ (low), 💧 (medium-low), 💦 (medium), 🌊 (high)
- **Displays**: Text level (Low/Medium/High)

#### Humidity Slider
- **Range**: 30-100%
- **Step**: 5% increments
- **Icon**: 💨
- **Shows delta**: Displays change from base humidity

### 2. Smart Initialization

Sliders automatically initialize with:
- Current weather data from API
- Location-based defaults
- Fallback values if no data available

```typescript
useEffect(() => {
  if (weatherData) {
    setBaseTemperature(weatherData.temperature || 28);
    setTemperature(weatherData.temperature || 28);
    // ... other values
  }
}, [weatherData]);
```

### 3. Backend Integration

When "Run Simulation" is clicked:
1. Sends adjusted parameters to backend
2. Backend queries Agritech.csv with simulated conditions
3. LLM generates recommendations based on data
4. Returns crop suggestions and farming tips

### 4. Results Display

#### Conditions Summary
Shows the simulated conditions:
- 🌡️ Temperature
- 🌧️ Rainfall
- 💧 Water Availability
- 💨 Humidity

#### AI Recommendations
- Natural language explanation
- Specific crop suggestions
- Farming tips for the conditions

#### Dataset Crops
- Crops from Agritech.csv
- Suitability indicators (🌟 High, ⚖️ Medium, ℹ️ Low)
- Reasons based on soil/climate data
- Expected yields

## UI Design

### Sliders Card
```
┌─────────────────────────────────┐
│ Adjust Conditions      🔄 Reset │
├─────────────────────────────────┤
│ 🌤️ Temperature        28°C      │
│ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░          │
│ 23°C    Base: 28°C    33°C      │
│                                  │
│ 🌧️ Rainfall           100mm     │
│ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░          │
│ 0mm     100mm         200mm     │
│                                  │
│ 💧 Water Availability  Medium   │
│ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░          │
│ Low     Medium        High      │
│                                  │
│ 💨 Humidity            65%       │
│ ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░░          │
│ 30%     65%           100%      │
│                                  │
│      [🔬 Run Simulation]         │
└─────────────────────────────────┘
```

### Results Card
```
┌─────────────────────────────────┐
│ 📊 Simulation Results            │
├─────────────────────────────────┤
│ Simulated Conditions:            │
│ 🌡️ Temperature: 30°C            │
│ 🌧️ Rainfall: 120mm              │
│ 💧 Water: Medium                 │
│ 💨 Humidity: 70%                 │
├─────────────────────────────────┤
│ 🌾 Recommendations:              │
│                                  │
│ Based on your simulated          │
│ conditions, I recommend...       │
├─────────────────────────────────┤
│ Suitable Crops from Dataset:    │
│                                  │
│ ┌─────────────────────────────┐ │
│ │ Rice/Paddy           🌟     │ │
│ │ Ideal pH, high nitrogen     │ │
│ │ Expected: 4-5 tons/acre     │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

## User Flow

```
User opens Simulator
    ↓
Sliders initialize with current weather
    ↓
User adjusts sliders:
  - Temperature: 28°C → 32°C (+4°C)
  - Rainfall: 100mm → 150mm (+50mm)
  - Water: Medium → High
  - Humidity: 65% → 75% (+10%)
    ↓
User clicks "Run Simulation"
    ↓
Shows loading spinner
    ↓
Backend receives parameters
    ↓
Queries Agritech.csv with conditions
    ↓
LLM generates recommendations
    ↓
Returns results
    ↓
Display:
  - Simulated conditions
  - AI recommendations
  - Suitable crops with reasons
```

## API Integration

### Request
```json
{
  "query": "What crops should I plant with these conditions: temperature 32°C, rainfall 150mm, water availability High, humidity 75%? Give me specific crop recommendations and farming tips.",
  "farm_state": {
    "location": "Bangalore, Karnataka",
    "water": "High",
    "season": "Kharif",
    "simulated_temperature": 32,
    "simulated_rainfall": 150,
    "simulated_humidity": 75
  },
  "language": "en"
}
```

### Response
```json
{
  "intent": "CROP_RECOMMENDATION",
  "dataset_used": true,
  "explanation": "With high temperature (32°C) and good rainfall (150mm), I recommend...",
  "dataset_result": {
    "recommendations": [
      {
        "crop": "Rice/Paddy",
        "suitability": "High",
        "reason": "Ideal conditions with high water and good rainfall",
        "expected_yield": "4-5 tons/acre"
      }
    ]
  }
}
```

## Features

### Reset Button
- 🔄 Resets all sliders to base values
- Clears results
- Quick way to start over

### Delta Display
- Shows change from base value
- Example: "30°C (+2°C)"
- Helps understand impact of changes

### Visual Feedback
- Color-coded sliders
- Icons change based on values
- Active/inactive states

### Smart Defaults
- Uses current weather data
- Location-based initialization
- Sensible fallbacks

## Benefits

✅ **Interactive** - Visual, hands-on exploration
✅ **Data-Driven** - Uses real Agritech.csv data
✅ **Intelligent** - LLM provides context-aware advice
✅ **Educational** - Learn impact of conditions
✅ **Practical** - Get actionable recommendations
✅ **Flexible** - Test multiple scenarios quickly

## Use Cases

### Scenario 1: Climate Change Impact
"What if temperature increases by 3°C?"
- Adjust temperature slider
- See which crops remain suitable
- Get adaptation strategies

### Scenario 2: Drought Planning
"What if rainfall decreases to 50mm?"
- Reduce rainfall slider
- Lower water availability
- Get drought-resistant crop suggestions

### Scenario 3: Irrigation Planning
"What if I can increase water availability?"
- Increase water slider
- Keep other conditions same
- See yield improvements

### Scenario 4: Monsoon Preparation
"What if we get heavy rainfall?"
- Increase rainfall to 180mm
- Increase humidity
- Get waterlogging prevention tips

## Technical Details

### Custom Slider Component
Since `@react-native-community/slider` isn't installed, I created a custom `SimpleSlider`:
- Touch-based step selection
- Visual progress bar
- Color-coded tracks
- Lightweight and performant

### State Management
```typescript
// Base values (from weather data)
const [baseTemperature, setBaseTemperature] = useState(28);

// Current values (user-adjusted)
const [temperature, setTemperature] = useState(28);

// Delta calculation
const delta = temperature - baseTemperature;
```

### Condition Mapping
```typescript
const getWaterLevel = (value: number): string => {
  if (value < 25) return 'Low';
  if (value < 50) return 'Medium-Low';
  if (value < 75) return 'Medium';
  return 'High';
};
```

## Testing

### Test Scenarios

1. **Normal Conditions**
   - All sliders at base values
   - Should return current recommendations

2. **Extreme Heat**
   - Temperature +5°C
   - Should recommend heat-tolerant crops

3. **Heavy Rain**
   - Rainfall 200mm
   - High water availability
   - Should recommend water-loving crops

4. **Drought**
   - Rainfall 20mm
   - Low water availability
   - Should recommend drought-resistant crops

5. **High Humidity**
   - Humidity 95%
   - Should warn about pest/disease risks

## Future Enhancements

1. **Save Scenarios** - Save and compare multiple scenarios
2. **Historical Data** - Compare with past years
3. **Seasonal Presets** - Quick presets for seasons
4. **Cost Analysis** - Show economic impact
5. **Risk Scores** - Calculate risk for each scenario
6. **Share Results** - Export or share simulations
7. **Advanced Mode** - More parameters (pH, NPK, etc.)

## Summary

The Simulator now provides an interactive, visual way to explore "what-if" scenarios:
- **Adjust** conditions with intuitive sliders
- **Analyze** impact using real data
- **Get** AI-powered recommendations
- **Plan** for different scenarios

Perfect for climate adaptation planning and decision-making! 🔬🌾
