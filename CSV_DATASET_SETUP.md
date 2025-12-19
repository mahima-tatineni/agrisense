# CSV Dataset Integration Guide

## Overview

The KrishiMitra agent now uses the **Agritech.csv** dataset to provide data-driven crop recommendations based on:
- Soil properties (pH, NPK, organic carbon)
- Climate data (temperature, rainfall, humidity)
- Location-specific information (state, district)

## What's New

### 1. LangChain Agent with CSV Dataset
- **File**: `krishi_agent_langchain.py`
- Loads and queries Agritech.csv
- Provides location-based crop recommendations
- Uses actual soil and climate data

### 2. Dataset Features

The Agritech.csv contains:
- **16 columns** of agricultural data
- **States**: Madhya Pradesh, Gujarat, Bihar, Uttar Pradesh, Karnataka, Andhra Pradesh, West Bengal, Haryana, Odisha, Maharashtra
- **Soil types**: Black, Alluvial, Laterite, Red, Peaty, Desert
- **Nutrients**: Nitrogen, Phosphorus, Potassium levels
- **Climate**: Temperature, Rainfall, Humidity, Wind speed

### 3. How It Works

```
User Query: "What crop should I plant in Hyderabad, Telangana?"
    ↓
1. Agent identifies location (Hyderabad, Telangana)
    ↓
2. Queries Agritech.csv for matching data
    ↓
3. Analyzes soil properties:
   - pH: 7.5
   - Nitrogen: 265 mg/kg
   - Rainfall: 100 mm
    ↓
4. Recommends crops based on data:
   - Rice (High suitability)
   - Maize (High suitability)
   - Cotton (Medium suitability)
    ↓
5. Generates natural language response
```

## Installation

### Step 1: Install Dependencies

```bash
# Install pandas for CSV processing
pip install pandas numpy

# Optional: Install LangChain (not required for basic functionality)
pip install langchain langchain-community

# Or install all at once
pip install -r requirements_langchain.txt
```

### Step 2: Verify CSV File

Make sure `Agritech.csv` is in the root directory:

```bash
ls -la Agritech.csv
# Should show the file
```

### Step 3: Test the Setup

```bash
# Start the backend
python app.py

# You should see:
# ✅ Loaded Agritech dataset: XXX rows
# ✅ KrishiMitra LangChain agent initialized successfully
```

### Step 4: Test Health Endpoint

```bash
curl http://localhost:5000/health

# Expected response:
{
  "status": "healthy",
  "whisper_model": "base",
  "krishi_agent": "enabled",
  "krishi_agent_langchain": "enabled",
  "dataset": "Agritech.csv loaded"
}
```

## Usage Examples

### Example 1: Crop Recommendation

**Query**: "What crop should I plant in Bangalore, Karnataka?"

**Response**:
```
Location: Bangalore, Karnataka

Soil Analysis (based on 2 data points):
- Average pH: 5.97
- Nitrogen: 158.5 mg/kg
- Phosphorus: 12.0 mg/kg
- Potassium: 127.0 mg/kg
- Temperature: 31.6°C
- Rainfall: 104.5 mm

Recommended Crops:
1. Maize (Suitability: High)
   Reason: Wide pH tolerance, adequate nitrogen (158.5 mg/kg)
   Expected Yield: 3-4 tons/acre

2. Pulses (Chickpea/Lentils) (Suitability: Medium)
   Reason: Suitable pH (5.97), moderate nitrogen requirement
   Expected Yield: 1-1.5 tons/acre
```

### Example 2: Soil Information

**Query**: "Tell me about the soil in Hyderabad"

**Response**: Provides detailed soil analysis from the dataset

### Example 3: Climate Information

**Query**: "What's the climate like in Mumbai?"

**Response**: Provides temperature, rainfall, humidity data

## API Endpoints

### 1. Text Query with Dataset

```bash
curl -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What crop should I plant?",
    "farm_state": {
      "location": "Hyderabad, Telangana",
      "water": "Medium",
      "season": "Kharif"
    },
    "language": "en"
  }'
```

### 2. Voice Query with Dataset

The `/process-audio-agent` endpoint now uses the CSV dataset automatically.

## Dataset Structure

### Columns in Agritech.csv:

1. **Location**
   - state
   - district
   - latitude
   - longitude

2. **Soil Properties**
   - soil_type (Black, Alluvial, Red, etc.)
   - soil_pH
   - nitrogen_mgkg
   - phosphorus_mgkg
   - potassium_mgkg
   - organic_carbon_pct
   - electrical_conductivity_dSm
   - soil_texture

3. **Climate Data**
   - month
   - avg_temperature_C
   - rainfall_mm
   - humidity_pct
   - wind_speed_kmh

## Crop Recommendation Logic

The agent recommends crops based on:

### Rice/Paddy
- pH: 6.0-7.5
- High nitrogen (>200 mg/kg)
- High rainfall (>100 mm)
- Expected yield: 4-5 tons/acre

### Wheat
- pH: 6.5-8.0
- High nitrogen (>250 mg/kg)
- Temperature: 15-25°C
- Expected yield: 3-4 tons/acre

### Cotton
- pH: >7.0 (alkaline)
- Warm climate (>25°C)
- Moderate rainfall (>50 mm)
- Expected yield: 8-10 quintals/acre

### Maize
- pH: 5.5-7.5 (versatile)
- Moderate nitrogen (>150 mg/kg)
- Expected yield: 3-4 tons/acre

### Pulses
- pH: 6.0-7.5
- Low nitrogen requirement (<300 mg/kg)
- Expected yield: 1-1.5 tons/acre

### Sorghum/Jowar
- pH: >6.0
- Drought resistant (low rainfall <100 mm)
- Expected yield: 2-3 tons/acre

## Customization

### Add More Crops

Edit `krishi_agent_langchain.py`, function `_recommend_crops_from_data()`:

```python
# Add your crop logic
if condition:
    recommendations.append({
        "crop": "Your Crop",
        "suitability": "High/Medium/Low",
        "reason": "Why this crop is suitable",
        "expected_yield": "X tons/acre"
    })
```

### Add More Locations

Add rows to `Agritech.csv` with your location data.

### Change Recommendation Logic

Modify the conditions in `_recommend_crops_from_data()` based on your requirements.

## Troubleshooting

### Issue: "No data found for location"

**Solution**: 
- Check if location exists in CSV
- Try just state name: "Telangana" instead of "Hyderabad, Telangana"
- Add your location data to CSV

### Issue: "Dataset not loaded"

**Solution**:
```bash
# Check CSV file exists
ls Agritech.csv

# Check pandas is installed
pip install pandas

# Check backend logs for errors
python app.py
# Look for: ✅ Loaded Agritech dataset
```

### Issue: Agent not using dataset

**Solution**:
- Check health endpoint shows: `"krishi_agent_langchain": "enabled"`
- Ensure query contains keywords: crop, plant, recommend, soil, suitable
- Check backend logs for: `🤖 [QUERY] Using agent: LangChain (with CSV)`

## Performance

- **CSV Loading**: ~0.1 seconds (on startup)
- **Query Processing**: 2-5 seconds
- **Dataset Size**: ~1000 rows (expandable)

## Future Enhancements

1. **Add more locations** - Expand CSV with more districts
2. **Seasonal data** - Add month-specific recommendations
3. **Market prices** - Integrate crop price data
4. **Pest information** - Add pest/disease data by location
5. **Weather integration** - Combine with real-time weather API

## Testing

```bash
# Test with Python script
python test_backend.py

# Test specific location
curl -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Recommend crops for Bangalore",
    "farm_state": {"location": "Bangalore, Karnataka"},
    "language": "en"
  }'
```

## Benefits

✅ **Data-driven recommendations** - Based on actual soil and climate data
✅ **Location-specific** - Tailored to user's district/state
✅ **Scientific basis** - Uses NPK levels, pH, rainfall data
✅ **Expandable** - Easy to add more locations and crops
✅ **Offline capable** - Works without external APIs (except LLM)

## Next Steps

1. ✅ CSV dataset integrated
2. ✅ LangChain agent created
3. ✅ API endpoints updated
4. 🔄 Test with your locations
5. 🔄 Add more data to CSV
6. 🔄 Customize crop recommendations

Your agent now provides intelligent, data-driven crop recommendations! 🌾
