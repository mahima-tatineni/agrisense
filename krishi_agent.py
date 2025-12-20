"""
KrishiMitra - Agentic Agricultural Decision-Making AI
"""
import json
import logging
import os
import requests
from typing import Dict, Any, List, Optional
from groq import Groq

logger = logging.getLogger(__name__)

# ============================================================================
# AGRICULTURAL TOOLS
# ============================================================================

def get_soil(location: str) -> Dict[str, Any]:
    """Get soil information for a location"""
    # Simplified soil database - expand with real data
    soil_db = {
        "telangana": {"type": "Black Cotton Soil", "ph": 7.5, "nitrogen": "medium", "phosphorus": "low"},
        "andhra pradesh": {"type": "Red Sandy Loam", "ph": 6.8, "nitrogen": "medium", "phosphorus": "medium"},
        "karnataka": {"type": "Red Laterite", "ph": 6.5, "nitrogen": "low", "phosphorus": "medium"},
        "maharashtra": {"type": "Black Soil", "ph": 7.8, "nitrogen": "high", "phosphorus": "medium"},
        "punjab": {"type": "Alluvial Soil", "ph": 7.2, "nitrogen": "high", "phosphorus": "high"},
    }
    location_lower = location.lower()
    for key in soil_db:
        if key in location_lower:
            return soil_db[key]
    return {"type": "Mixed Soil", "ph": 7.0, "nitrogen": "medium", "phosphorus": "medium"}

def get_season(month: str, location: str) -> str:
    """Determine agricultural season based on month and location"""
    month_num = {
        "january": 1, "february": 2, "march": 3, "april": 4,
        "may": 5, "june": 6, "july": 7, "august": 8,
        "september": 9, "october": 10, "november": 11, "december": 12
    }.get(month.lower(), 6)
    
    if 6 <= month_num <= 10:
        return "Kharif"
    elif 11 <= month_num or month_num <= 2:
        return "Rabi"
    else:
        return "Zaid"

def recommend_crop(state: Dict[str, Any]) -> Dict[str, Any]:
    """Recommend crops based on farm state"""
    soil = state.get("soil", "").lower()
    season = state.get("season", "").lower()
    water = state.get("water", "Medium").lower()
    risk_tolerance = state.get("riskTolerance", "Medium").lower()
    
    # Crop recommendation logic
    recommendations = []
    
    # Kharif season crops
    if "kharif" in season:
        if water in ["high", "medium"]:
            recommendations.append({"crop": "Paddy", "yield": "4-5 tons/acre", "risk": "Low", "water_need": "High"})
            recommendations.append({"crop": "Cotton", "yield": "8-10 quintals/acre", "risk": "Medium", "water_need": "Medium"})
        recommendations.append({"crop": "Maize", "yield": "3-4 tons/acre", "risk": "Low", "water_need": "Medium"})
        recommendations.append({"crop": "Sorghum", "yield": "2-3 tons/acre", "risk": "Low", "water_need": "Low"})
    
    # Rabi season crops
    elif "rabi" in season:
        recommendations.append({"crop": "Wheat", "yield": "3-4 tons/acre", "risk": "Low", "water_need": "Medium"})
        recommendations.append({"crop": "Chickpea", "yield": "1-1.5 tons/acre", "risk": "Low", "water_need": "Low"})
        if water in ["high", "medium"]:
            recommendations.append({"crop": "Mustard", "yield": "1-1.5 tons/acre", "risk": "Low", "water_need": "Medium"})
    
    # Zaid season crops
    else:
        recommendations.append({"crop": "Watermelon", "yield": "15-20 tons/acre", "risk": "Medium", "water_need": "High"})
        recommendations.append({"crop": "Cucumber", "yield": "8-10 tons/acre", "risk": "Medium", "water_need": "Medium"})
    
    # Filter by water availability
    if water == "low":
        recommendations = [r for r in recommendations if r["water_need"] != "High"]
    
    # Sort by risk tolerance
    if risk_tolerance == "low":
        recommendations = sorted(recommendations, key=lambda x: 0 if x["risk"] == "Low" else 1)
    
    return {"recommendations": recommendations[:3], "total_options": len(recommendations)}

def calculate_yield(state: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate expected yield for current crop"""
    crop = state.get("crop", "").lower()
    water = state.get("water", "Medium")
    soil = state.get("soil", "").lower()
    
    # Base yields (tons/acre)
    base_yields = {
        "paddy": 4.5, "rice": 4.5,
        "wheat": 3.5,
        "maize": 3.5, "corn": 3.5,
        "cotton": 0.9,
        "sorghum": 2.5, "jowar": 2.5,
        "chickpea": 1.2, "chana": 1.2,
        "mustard": 1.3,
        "watermelon": 18,
        "cucumber": 9
    }
    
    base_yield = base_yields.get(crop, 2.0)
    
    # Water multiplier
    water_multiplier = {"Low": 0.7, "Medium": 1.0, "High": 1.2}.get(water, 1.0)
    
    # Soil multiplier
    soil_multiplier = 1.0
    if "black" in soil and crop in ["cotton", "sorghum"]:
        soil_multiplier = 1.15
    elif "alluvial" in soil and crop in ["wheat", "paddy"]:
        soil_multiplier = 1.1
    
    final_yield = base_yield * water_multiplier * soil_multiplier
    
    return {
        "crop": crop,
        "expected_yield": round(final_yield, 2),
        "unit": "tons/acre" if crop not in ["cotton"] else "quintals/acre",
        "confidence": "Medium"
    }

def calculate_risk(state: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate risk factors for current farm state"""
    crop = state.get("crop", "").lower()
    water = state.get("water", "Medium")
    season = state.get("season", "").lower()
    
    risk_score = 50  # Base risk
    risk_factors = []
    
    # Water risk
    if water == "Low":
        risk_score += 20
        risk_factors.append("Low water availability increases drought risk")
    elif water == "High":
        risk_score -= 10
    
    # Crop-specific risks
    high_risk_crops = ["cotton", "watermelon", "cucumber"]
    if crop in high_risk_crops:
        risk_score += 15
        risk_factors.append(f"{crop.title()} has moderate pest and disease risk")
    
    # Season mismatch
    if "kharif" in season and crop in ["wheat", "chickpea", "mustard"]:
        risk_score += 25
        risk_factors.append("Crop not suitable for current season")
    
    risk_level = "Low" if risk_score < 40 else "Medium" if risk_score < 70 else "High"
    
    return {
        "risk_score": min(risk_score, 100),
        "risk_level": risk_level,
        "factors": risk_factors
    }

def calculate_farm_health(state: Dict[str, Any]) -> Dict[str, Any]:
    """Calculate overall farm health score"""
    water = state.get("water", "Medium")
    soil = state.get("soil", "")
    crop = state.get("crop")
    
    health_score = 70  # Base score
    
    # Water contribution
    water_scores = {"Low": -15, "Medium": 0, "High": 10}
    health_score += water_scores.get(water, 0)
    
    # Soil contribution
    if soil:
        health_score += 10
    
    # Crop selection
    if crop:
        health_score += 5
    
    health_level = "Poor" if health_score < 50 else "Good" if health_score < 75 else "Excellent"
    
    return {
        "health_score": min(health_score, 100),
        "health_level": health_level,
        "water_status": water,
        "soil_status": "Available" if soil else "Unknown"
    }

def compare_states(before: Dict[str, Any], after: Dict[str, Any]) -> Dict[str, Any]:
    """Compare two farm states for What-If analysis"""
    changes = {}
    
    # Identify what changed
    for key in ["crop", "water", "riskTolerance", "season"]:
        if before.get(key) != after.get(key):
            changes[key] = {"before": before.get(key), "after": after.get(key)}
    
    # Calculate metrics for both states
    before_yield = calculate_yield(before)
    after_yield = calculate_yield(after)
    
    before_risk = calculate_risk(before)
    after_risk = calculate_risk(after)
    
    before_health = calculate_farm_health(before)
    after_health = calculate_farm_health(after)
    
    return {
        "changes": changes,
        "yield_change": {
            "before": before_yield["expected_yield"],
            "after": after_yield["expected_yield"],
            "difference": round(after_yield["expected_yield"] - before_yield["expected_yield"], 2)
        },
        "risk_change": {
            "before": before_risk["risk_level"],
            "after": after_risk["risk_level"],
            "score_diff": after_risk["risk_score"] - before_risk["risk_score"]
        },
        "health_change": {
            "before": before_health["health_score"],
            "after": after_health["health_score"],
            "difference": after_health["health_score"] - before_health["health_score"]
        }
    }

def get_weather_forecast(location: str, rapidapi_key: str) -> Dict[str, Any]:
    """Get 5-day weather forecast for a location"""
    # Location coordinates mapping (expand as needed)
    location_coords = {
        "telangana": {"lat": 17.3850, "lon": 78.4867},
        "hyderabad": {"lat": 17.3850, "lon": 78.4867},
        "andhra pradesh": {"lat": 15.9129, "lon": 79.7400},
        "karnataka": {"lat": 15.3173, "lon": 75.7139},
        "maharashtra": {"lat": 19.7515, "lon": 75.7139},
        "punjab": {"lat": 31.1471, "lon": 75.3412},
    }
    
    # Get coordinates for location
    location_lower = location.lower()
    coords = None
    for key, value in location_coords.items():
        if key in location_lower:
            coords = value
            break
    
    if not coords:
        coords = {"lat": 17.3850, "lon": 78.4867}  # Default to Telangana
    
    try:
        url = "https://open-weather13.p.rapidapi.com/fivedaysforcast"
        headers = {
            "x-rapidapi-host": "open-weather13.p.rapidapi.com",
            "x-rapidapi-key": rapidapi_key
        }
        params = {
            "latitude": coords["lat"],
            "longitude": coords["lon"],
            "lang": "EN"
        }
        
        response = requests.get(url, headers=headers, params=params, timeout=10)
        response.raise_for_status()
        
        data = response.json()
        
        # Parse and simplify the forecast
        forecast_summary = {
            "location": location,
            "forecast": []
        }
        
        # Get daily summaries
        if "list" in data:
            daily_data = {}
            for item in data["list"]:
                date = item.get("dt_txt", "").split()[0]
                if date not in daily_data:
                    # Convert Kelvin to Celsius
                    temp_min_c = round(item["main"]["temp_min"] - 273.15, 1)
                    temp_max_c = round(item["main"]["temp_max"] - 273.15, 1)
                    
                    daily_data[date] = {
                        "date": date,
                        "temp_min_c": temp_min_c,
                        "temp_max_c": temp_max_c,
                        "humidity": item["main"]["humidity"],
                        "weather": item["weather"][0]["description"],
                        "rain_probability": round(item.get("pop", 0) * 100),
                        "has_rain": "rain" in item,
                        "rain_mm": item.get("rain", {}).get("3h", 0) if "rain" in item else 0
                    }
                else:
                    # Update min/max temps
                    temp_min_c = round(item["main"]["temp_min"] - 273.15, 1)
                    temp_max_c = round(item["main"]["temp_max"] - 273.15, 1)
                    daily_data[date]["temp_min_c"] = min(daily_data[date]["temp_min_c"], temp_min_c)
                    daily_data[date]["temp_max_c"] = max(daily_data[date]["temp_max_c"], temp_max_c)
                    
                    # Accumulate rain
                    if "rain" in item:
                        daily_data[date]["has_rain"] = True
                        daily_data[date]["rain_mm"] += item.get("rain", {}).get("3h", 0)
            
            forecast_summary["forecast"] = list(daily_data.values())[:5]
        
        return forecast_summary
        
    except Exception as e:
        logger.error(f"Weather API error: {str(e)}")
        return {
            "location": location,
            "error": "Unable to fetch weather data",
            "forecast": []
        }



# ============================================================================
# SIMPLIFIED AGENT FOR DIRECT TOOL USE
# ============================================================================

class KrishiMitraSimple:
    """Simplified version that directly uses tools with GitHub Models API"""
    
    def __init__(self, api_key: str, rapidapi_key: str = None):
        self.api_key = api_key
        self.rapidapi_key = rapidapi_key
        self.github_endpoint = "https://models.github.ai/inference/chat/completions"
        self.github_model = "deepseek/DeepSeek-V3-0324"
        self.gemini_endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
        
        # Get Gemini and Groq API keys from environment
        self.gemini_api_key = os.getenv('GEMINI_API_KEY')
        self.groq_api_key = os.getenv('GROQ_API_KEY')
        
        logger.info("✅ KrishiMitra simple agent initialized")
        if self.gemini_api_key and self.gemini_api_key != 'your_gemini_api_key_here':
            logger.info("✅ Gemini API fallback enabled")
        if self.groq_api_key and self.groq_api_key != 'your_groq_api_key_here':
            logger.info("✅ Groq API fallback enabled")
    
    def _call_api(self, prompt: str, max_tokens: int = 300) -> str:
        """Call LLM API with fallback: GitHub Models -> Google Gemini"""
        errors = []
        
        # Try GitHub Models first
        if self.api_key:
            try:
                logger.info("🤖 [API] Attempting GitHub Models API...")
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {self.api_key}"
                }
                
                payload = {
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7,
                    "max_tokens": max_tokens,
                    "model": self.github_model
                }
                
                response = requests.post(self.github_endpoint, headers=headers, json=payload, timeout=30)
                response.raise_for_status()
                
                result = response.json()['choices'][0]['message']['content']
                logger.info("✅ [API] GitHub Models API successful")
                return result
                
            except Exception as e:
                error_msg = f"GitHub Models failed: {str(e)}"
                logger.warning(f"⚠️ [API] {error_msg}")
                errors.append(error_msg)
        
        # Fallback to Google Gemini
        if self.gemini_api_key and self.gemini_api_key != 'your_gemini_api_key_here':
            try:
                logger.info("🤖 [API] Falling back to Google Gemini API...")
                
                # Use official Google GenAI SDK
                from google import genai
                
                os.environ['GOOGLE_API_KEY'] = self.gemini_api_key
                client = genai.Client()
                
                response = client.models.generate_content(
                    model="gemini-2.0-flash-exp",
                    contents=prompt
                )
                
                result = response.text
                logger.info("✅ [API] Google Gemini API successful")
                return result
                
            except Exception as e:
                error_msg = f"Google Gemini failed: {str(e)}"
                logger.error(f"❌ [API] {error_msg}")
                errors.append(error_msg)
        
        # Third fallback to Groq
        if self.groq_api_key and self.groq_api_key != 'your_groq_api_key_here':
            try:
                logger.info("🤖 [API] Falling back to Groq API...")
                
                from groq import Groq
                
                client = Groq(api_key=self.groq_api_key)
                
                chat_completion = client.chat.completions.create(
                    messages=[{"role": "user", "content": prompt}],
                    model="llama-3.3-70b-versatile",
                    max_tokens=max_tokens,
                )
                
                result = chat_completion.choices[0].message.content
                logger.info("✅ [API] Groq API successful")
                return result
                
            except Exception as e:
                error_msg = f"Groq failed: {str(e)}"
                logger.error(f"❌ [API] {error_msg}")
                errors.append(error_msg)
        
        # If all failed
        error_summary = " | ".join(errors) if errors else "No API configured"
        logger.error(f"❌ [API] All APIs failed: {error_summary}")
        raise Exception(f"All AI APIs failed: {error_summary}")
    
    def process_query(self, user_query: str, farm_state: Dict[str, Any], language: str = "en") -> Dict[str, Any]:
        """Process query with direct tool usage"""
        try:
            # Classify intent
            intent = self._classify_intent(user_query, farm_state)
            
            # Execute based on intent
            if intent == "WEATHER_CHECK":
                return self._handle_weather_query(user_query, farm_state, language)
            elif intent == "INITIAL_ANALYSIS":
                return self._handle_initial_analysis(user_query, farm_state, language)
            elif intent == "WHAT_IF_CHANGE":
                return self._handle_what_if(user_query, farm_state, language)
            elif intent == "RISK_CHECK":
                return self._handle_risk_check(user_query, farm_state, language)
            else:
                return self._handle_general_query(user_query, farm_state, language)
                
        except Exception as e:
            logger.error(f"Error processing query: {str(e)}")
            return {
                "intent": "ERROR",
                "explanation": "I encountered an error. Please try again.",
                "farm_state": farm_state
            }
    
    def _classify_intent(self, query: str, state: Dict[str, Any]) -> str:
        """Classify user intent"""
        query_lower = query.lower()
        
        # Weather query
        if any(word in query_lower for word in ["weather", "rain", "temperature", "forecast", "climate", "sunny", "cloudy"]):
            return "WEATHER_CHECK"
        
        # What-If analysis
        elif any(word in query_lower for word in ["what if", "instead", "change", "different", "compare"]):
            return "WHAT_IF_CHANGE"
        
        # Risk check
        elif any(word in query_lower for word in ["risk", "pest", "disease", "fail", "problem", "issue", "damage"]):
            return "RISK_CHECK"
        
        # Crop recommendation (only if explicitly asking)
        elif any(word in query_lower for word in ["which crop", "what crop", "recommend", "suggest", "should i grow", "best crop"]):
            return "INITIAL_ANALYSIS"
        
        # Everything else is a general query - let AI handle it
        else:
            return "GENERAL_QUERY"
    
    def _handle_initial_analysis(self, query: str, state: Dict[str, Any], language: str) -> Dict[str, Any]:
        """Handle initial crop recommendation"""
        # Get recommendations
        recommendations = recommend_crop(state)
        
        # Calculate metrics for top recommendation
        if recommendations["recommendations"]:
            top_crop = recommendations["recommendations"][0]
            state_with_crop = {**state, "crop": top_crop["crop"]}
            
            yield_data = calculate_yield(state_with_crop)
            risk_data = calculate_risk(state_with_crop)
            health_data = calculate_farm_health(state_with_crop)
            
            # Generate explanation
            explanation = self._generate_explanation(
                recommendations, yield_data, risk_data, health_data, language
            )
            
            return {
                "intent": "INITIAL_ANALYSIS",
                "recommendations": recommendations["recommendations"],
                "analysis": {
                    "yield": yield_data,
                    "risk": risk_data,
                    "health": health_data
                },
                "explanation": explanation,
                "farm_state": state
            }
        
        return {
            "intent": "INITIAL_ANALYSIS",
            "explanation": "Unable to provide recommendations. Please provide more details.",
            "farm_state": state
        }
    
    def _handle_what_if(self, query: str, state: Dict[str, Any], language: str) -> Dict[str, Any]:
        """Handle What-If analysis"""
        # Extract what's being changed (simplified - enhance with better NLP)
        new_state = state.copy()
        
        query_lower = query.lower()
        
        # Detect crop change
        crops = ["paddy", "wheat", "maize", "cotton", "sorghum", "chickpea"]
        for crop in crops:
            if crop in query_lower:
                new_state["crop"] = crop
                break
        
        # Detect water change
        if "more water" in query_lower or "high water" in query_lower:
            new_state["water"] = "High"
        elif "less water" in query_lower or "low water" in query_lower:
            new_state["water"] = "Low"
        
        # Compare states
        comparison = compare_states(state, new_state)
        
        # Generate explanation
        explanation = self._generate_whatif_explanation(comparison, language)
        
        return {
            "intent": "WHAT_IF_CHANGE",
            "comparison": comparison,
            "new_state": new_state,
            "explanation": explanation,
            "farm_state": state
        }
    
    def _handle_risk_check(self, query: str, state: Dict[str, Any], language: str) -> Dict[str, Any]:
        """Handle risk assessment queries"""
        risk_data = calculate_risk(state)
        
        explanation = self._generate_risk_explanation(risk_data, language)
        
        return {
            "intent": "RISK_CHECK",
            "risk_analysis": risk_data,
            "explanation": explanation,
            "farm_state": state
        }
    
    def _handle_weather_query(self, query: str, state: Dict[str, Any], language: str) -> Dict[str, Any]:
        """Handle weather-related queries"""
        if not self.rapidapi_key:
            return {
                "intent": "WEATHER_CHECK",
                "explanation": "Weather service is not configured. Please contact support.",
                "farm_state": state
            }
        
        # Get weather forecast
        location = state.get('location', 'Telangana')
        weather_data = get_weather_forecast(location, self.rapidapi_key)
        
        # Generate explanation using AI with weather context
        prompt = f"""You are KrishiMitra, an expert agricultural advisor helping farmers in India.

FARMER'S QUESTION: {query}

FARM CONTEXT:
- Location: {location}
- Season: {state.get('season', 'Not specified')}
- Current Crop: {state.get('crop', 'None')}

WEATHER FORECAST (Next 5 days):
{json.dumps(weather_data['forecast'], indent=2)}

INSTRUCTIONS:
1. Answer the farmer's weather question using the forecast data
2. Provide farming advice based on the weather (e.g., irrigation, pest control, harvesting timing)
3. Warn about any weather risks (heavy rain, extreme heat, etc.)
4. Use simple language that a rural farmer can understand
5. Keep response concise (2-4 sentences maximum for voice)
6. Respond in {language} language

Answer the farmer's question now:"""

        explanation = self._call_api(prompt, max_tokens=500)
        
        return {
            "intent": "WEATHER_CHECK",
            "weather_data": weather_data,
            "explanation": explanation,
            "farm_state": state
        }
    
    def _handle_general_query(self, query: str, state: Dict[str, Any], language: str) -> Dict[str, Any]:
        """Handle general farming queries"""
        # Use LLM for general advice with full context
        prompt = f"""You are KrishiMitra, an expert agricultural advisor helping farmers in India.

FARMER'S QUESTION: {query}

FARM CONTEXT:
- Location: {state.get('location', 'Not specified')}
- Season: {state.get('season', 'Not specified')}
- Soil: {state.get('soil', 'Not specified')}
- Water Availability: {state.get('water', 'Medium')}
- Current Crop: {state.get('crop', 'None')}

INSTRUCTIONS:
1. Answer the farmer's SPECIFIC question directly
2. Provide practical, actionable advice
3. Use simple language that a rural farmer can understand
4. Keep response concise (2-4 sentences maximum for voice)
5. Respond in {language} language
6. If the question is about crop recommendations, suggest 2-3 suitable crops
7. If the question is about problems, provide solutions
8. If the question is about timing, give specific months/seasons

Answer the farmer's question now:"""

        explanation = self._call_api(prompt, max_tokens=500)
        
        return {
            "intent": "GENERAL_QUERY",
            "explanation": explanation,
            "farm_state": state
        }
    
    def _generate_explanation(self, recommendations, yield_data, risk_data, health_data, language: str) -> str:
        """Generate farmer-friendly explanation"""
        top_crop = recommendations["recommendations"][0]
        
        prompt = f"""Generate a simple explanation in {language} language for a farmer.

Recommended Crop: {top_crop['crop']}
Expected Yield: {yield_data['expected_yield']} {yield_data['unit']}
Risk Level: {risk_data['risk_level']}
Farm Health: {health_data['health_level']}

Explain why this crop is recommended. Use simple words. Maximum 3 sentences."""

        return self._call_api(prompt, max_tokens=300)
    
    def _generate_whatif_explanation(self, comparison: Dict, language: str) -> str:
        """Generate What-If comparison explanation"""
        prompt = f"""Explain this What-If analysis in {language} language simply.

Changes: {json.dumps(comparison['changes'])}
Yield Change: {comparison['yield_change']['difference']} tons/acre
Risk Change: {comparison['risk_change']['before']} → {comparison['risk_change']['after']}

Explain the impact in simple terms. Maximum 3 sentences."""

        return self._call_api(prompt, max_tokens=300)
    
    def _generate_risk_explanation(self, risk_data: Dict, language: str) -> str:
        """Generate risk explanation"""
        prompt = f"""Explain these risks in {language} language simply.

Risk Level: {risk_data['risk_level']}
Risk Score: {risk_data['risk_score']}/100
Factors: {', '.join(risk_data['factors'])}

Explain the risks and what farmer should watch for. Maximum 3 sentences."""

        return self._call_api(prompt, max_tokens=300)
