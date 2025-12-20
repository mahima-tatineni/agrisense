"""
KrishiMitra - Agricultural AI with CSV Dataset Integration (No LangChain Required)
"""
import json
import logging
import os
import requests
import pandas as pd
from typing import Dict, Any, List, Optional

logger = logging.getLogger(__name__)

# ============================================================================
# CSV DATA LOADER
# ============================================================================

class AgritechDataLoader:
    """Load and query Agritech.csv dataset"""
    
    def __init__(self, csv_path: str = "Agritech.csv"):
        self.csv_path = csv_path
        self.df = None
        self.load_data()
    
    def load_data(self):
        """Load CSV data into pandas DataFrame"""
        try:
            self.df = pd.read_csv(self.csv_path)
            logger.info(f"✅ Loaded Agritech dataset: {len(self.df)} rows")
            logger.info(f"📊 Columns: {list(self.df.columns)}")
        except Exception as e:
            logger.error(f"❌ Failed to load CSV: {str(e)}")
            self.df = pd.DataFrame()
    
    def get_location_data(self, state: str = None, district: str = None) -> List[Dict]:
        """Get data for specific location"""
        if self.df.empty:
            return []
        
        filtered = self.df.copy()
        
        if state:
            filtered = filtered[filtered['state'].str.contains(state, case=False, na=False)]
        
        if district:
            filtered = filtered[filtered['district'].str.contains(district, case=False, na=False)]
        
        return filtered.to_dict('records')
    
    def get_suitable_crops_for_location(self, state: str, district: str = None, month: str = None) -> Dict[str, Any]:
        """Get suitable crops based on location and soil data"""
        location_data = self.get_location_data(state, district)
        
        if not location_data:
            return {
                "found": False,
                "message": f"No data found for {district}, {state}" if district else f"No data found for {state}"
            }
        
        # Aggregate soil and climate data
        df_filtered = pd.DataFrame(location_data)
        
        # Get average soil properties
        soil_summary = {
            "soil_types": df_filtered['soil_type'].value_counts().to_dict(),
            "avg_pH": round(df_filtered['soil_pH'].mean(), 2),
            "avg_nitrogen": round(df_filtered['nitrogen_mgkg'].mean(), 2),
            "avg_phosphorus": round(df_filtered['phosphorus_mgkg'].mean(), 2),
            "avg_potassium": round(df_filtered['potassium_mgkg'].mean(), 2),
            "avg_temperature": round(df_filtered['avg_temperature_C'].mean(), 2),
            "avg_rainfall": round(df_filtered['rainfall_mm'].mean(), 2),
            "avg_humidity": round(df_filtered['humidity_pct'].mean(), 2),
        }
        
        # Recommend crops based on soil and climate
        recommendations = self._recommend_crops_from_data(soil_summary, month)
        
        return {
            "found": True,
            "location": f"{district}, {state}" if district else state,
            "soil_summary": soil_summary,
            "recommendations": recommendations,
            "data_points": len(location_data)
        }
    
    def _recommend_crops_from_data(self, soil_summary: Dict, month: str = None) -> List[Dict]:
        """Recommend crops based on soil and climate data"""
        recommendations = []
        
        soil_pH = soil_summary.get('avg_pH', 7.0)
        nitrogen = soil_summary.get('avg_nitrogen', 200)
        rainfall = soil_summary.get('avg_rainfall', 100)
        temperature = soil_summary.get('avg_temperature', 25)
        
        # Crop recommendation logic based on soil properties
        
        # Rice - needs high water, neutral pH
        if 6.0 <= soil_pH <= 7.5 and rainfall > 100 and nitrogen > 200:
            recommendations.append({
                "crop": "Rice/Paddy",
                "suitability": "High",
                "reason": f"Ideal pH ({soil_pH}), high nitrogen ({nitrogen} mg/kg), good rainfall ({rainfall} mm)",
                "expected_yield": "4-5 tons/acre"
            })
        
        # Wheat - needs moderate water, slightly alkaline
        if 6.5 <= soil_pH <= 8.0 and nitrogen > 250 and 15 <= temperature <= 25:
            recommendations.append({
                "crop": "Wheat",
                "suitability": "High",
                "reason": f"Good pH ({soil_pH}), high nitrogen ({nitrogen} mg/kg), suitable temperature ({temperature}°C)",
                "expected_yield": "3-4 tons/acre"
            })
        
        # Cotton - needs black soil, warm climate
        if soil_pH > 7.0 and temperature > 25 and rainfall > 50:
            recommendations.append({
                "crop": "Cotton",
                "suitability": "Medium",
                "reason": f"Alkaline soil (pH {soil_pH}), warm climate ({temperature}°C)",
                "expected_yield": "8-10 quintals/acre"
            })
        
        # Pulses - needs less water, moderate nitrogen
        if 6.0 <= soil_pH <= 7.5 and nitrogen < 300:
            recommendations.append({
                "crop": "Pulses (Chickpea/Lentils)",
                "suitability": "Medium",
                "reason": f"Suitable pH ({soil_pH}), moderate nitrogen requirement",
                "expected_yield": "1-1.5 tons/acre"
            })
        
        # Maize - versatile crop
        if 5.5 <= soil_pH <= 7.5 and nitrogen > 150:
            recommendations.append({
                "crop": "Maize",
                "suitability": "High",
                "reason": f"Wide pH tolerance, adequate nitrogen ({nitrogen} mg/kg)",
                "expected_yield": "3-4 tons/acre"
            })
        
        # Sorghum - drought resistant
        if soil_pH > 6.0 and rainfall < 100:
            recommendations.append({
                "crop": "Sorghum/Jowar",
                "suitability": "High",
                "reason": f"Drought resistant, suitable for low rainfall ({rainfall} mm)",
                "expected_yield": "2-3 tons/acre"
            })
        
        # If no specific recommendations, provide general ones
        if not recommendations:
            recommendations.append({
                "crop": "Millets",
                "suitability": "Medium",
                "reason": "Versatile crop suitable for various soil conditions",
                "expected_yield": "1.5-2 tons/acre"
            })
        
        return recommendations[:5]  # Return top 5

# ============================================================================
# AGENT WITHOUT LANGCHAIN
# ============================================================================

class KrishiMitraLangChain:
    """Agricultural advisor with CSV dataset (No LangChain required)"""
    
    def __init__(self, github_token: str, rapidapi_key: str = None, csv_path: str = "Agritech.csv"):
        self.github_token = github_token
        self.rapidapi_key = rapidapi_key
        self.data_loader = AgritechDataLoader(csv_path)
        
        # Initialize LLM endpoints
        self.github_endpoint = "https://models.github.ai/inference/chat/completions"
        self.github_model = "deepseek/DeepSeek-V3-0324"
        self.gemini_endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
        
        # Get Gemini and Groq API keys from environment
        self.gemini_api_key = os.getenv('GEMINI_API_KEY')
        self.groq_api_key = os.getenv('GROQ_API_KEY')
        
        logger.info("✅ KrishiMitra CSV agent initialized")
        if self.gemini_api_key and self.gemini_api_key != 'your_gemini_api_key_here':
            logger.info("✅ Gemini API fallback enabled")
        if self.groq_api_key and self.groq_api_key != 'your_groq_api_key_here':
            logger.info("✅ Groq API fallback enabled")
        if not (self.gemini_api_key or self.groq_api_key):
            logger.warning("⚠️ No fallback APIs configured")
    
    def _call_llm(self, prompt: str, max_tokens: int = 500) -> str:
        """Call LLM API with fallback: GitHub Models -> Google Gemini"""
        errors = []
        
        # Try GitHub Models first
        if self.github_token:
            try:
                logger.info("🤖 [LLM] Attempting GitHub Models API...")
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {self.github_token}"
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
                logger.info("✅ [LLM] GitHub Models API successful")
                return result
                
            except Exception as e:
                error_msg = f"GitHub Models failed: {str(e)}"
                logger.warning(f"⚠️ [LLM] {error_msg}")
                errors.append(error_msg)
        
        # Fallback to Google Gemini
        if self.gemini_api_key and self.gemini_api_key != 'your_gemini_api_key_here':
            try:
                logger.info("🤖 [LLM] Falling back to Google Gemini API...")
                
                # Use official Google GenAI SDK
                from google import genai
                
                os.environ['GOOGLE_API_KEY'] = self.gemini_api_key
                client = genai.Client()
                
                response = client.models.generate_content(
                    model="gemini-2.0-flash-exp",
                    contents=prompt
                )
                
                result = response.text
                logger.info("✅ [LLM] Google Gemini API successful")
                return result
                
            except Exception as e:
                error_msg = f"Google Gemini failed: {str(e)}"
                logger.error(f"❌ [LLM] {error_msg}")
                errors.append(error_msg)
        
        # Third fallback to Groq
        if self.groq_api_key and self.groq_api_key != 'your_groq_api_key_here':
            try:
                logger.info("🤖 [LLM] Falling back to Groq API...")
                
                from groq import Groq
                
                client = Groq(api_key=self.groq_api_key)
                
                chat_completion = client.chat.completions.create(
                    messages=[{"role": "user", "content": prompt}],
                    model="llama-3.3-70b-versatile",
                    max_tokens=max_tokens,
                )
                
                result = chat_completion.choices[0].message.content
                logger.info("✅ [LLM] Groq API successful")
                return result
                
            except Exception as e:
                error_msg = f"Groq failed: {str(e)}"
                logger.error(f"❌ [LLM] {error_msg}")
                errors.append(error_msg)
        
        # If all failed
        error_summary = " | ".join(errors) if errors else "No LLM API configured"
        logger.error(f"❌ [LLM] All APIs failed: {error_summary}")
        return "I'm having trouble processing your request. Please try again."
    
    def _format_dataset_info(self, dataset_result: Dict) -> str:
        """Format dataset information for LLM prompt"""
        if not dataset_result.get('found'):
            return dataset_result.get('message', 'No data available')
        
        soil = dataset_result['soil_summary']
        info = f"Location: {dataset_result['location']}\n\n"
        info += f"Soil Analysis (based on {dataset_result['data_points']} data points):\n"
        info += f"- Average pH: {soil['avg_pH']}\n"
        info += f"- Nitrogen: {soil['avg_nitrogen']} mg/kg\n"
        info += f"- Phosphorus: {soil['avg_phosphorus']} mg/kg\n"
        info += f"- Potassium: {soil['avg_potassium']} mg/kg\n"
        info += f"- Temperature: {soil['avg_temperature']}°C\n"
        info += f"- Rainfall: {soil['avg_rainfall']} mm\n"
        info += f"- Humidity: {soil['avg_humidity']}%\n\n"
        
        info += "Recommended Crops from Dataset:\n"
        for i, rec in enumerate(dataset_result['recommendations'], 1):
            info += f"{i}. {rec['crop']} (Suitability: {rec['suitability']})\n"
            info += f"   Reason: {rec['reason']}\n"
            info += f"   Expected Yield: {rec['expected_yield']}\n\n"
        
        return info
    
    def process_query(self, user_query: str, farm_state: Dict[str, Any], language: str = "en") -> Dict[str, Any]:
        """Process user query with CSV dataset"""
        try:
            logger.info(f"🤖 Processing query: {user_query}")
            logger.info(f"📍 Location: {farm_state.get('location')}")
            
            # Determine if query needs dataset lookup
            query_lower = user_query.lower()
            needs_dataset = any(word in query_lower for word in [
                'crop', 'plant', 'recommend', 'suggest', 'soil', 'suitable', 'grow', 'best', 'which'
            ])
            
            if needs_dataset:
                # Parse location
                location = farm_state.get('location', 'Telangana')
                parts = [p.strip() for p in location.split(',')]
                state = parts[-1] if parts else location
                district = parts[0] if len(parts) > 1 else None
                
                logger.info(f"🔍 Querying dataset for: {district}, {state}")
                
                # Get crop recommendations from dataset
                dataset_result = self.data_loader.get_suitable_crops_for_location(state, district)
                dataset_info = self._format_dataset_info(dataset_result)
                
                logger.info(f"📊 Dataset query result: {dataset_result.get('found', False)}")
                
                # Generate response using LLM with dataset context
                prompt = f"""You are KrishiMitra, an expert agricultural advisor for Indian farmers.

FARMER'S QUESTION: {user_query}

DATASET ANALYSIS:
{dataset_info}

FARM CONTEXT:
- Current Crop: {farm_state.get('crop', 'None')}
- Water Availability: {farm_state.get('water', 'Medium')}
- Season: {farm_state.get('season', 'Current')}

INSTRUCTIONS:
1. Answer the farmer's question using the dataset analysis above
2. Provide practical, actionable advice based on the soil and climate data
3. Keep response concise (2-4 sentences for voice)
4. Use simple language that a rural farmer can understand
5. Respond in {language} language

Answer:"""
                
                explanation = self._call_llm(prompt, max_tokens=500)
                
                return {
                    "intent": "CROP_RECOMMENDATION",
                    "dataset_used": True,
                    "location": location,
                    "dataset_result": dataset_result,
                    "explanation": explanation,
                    "farm_state": farm_state
                }
            else:
                # General query without dataset
                prompt = f"""You are KrishiMitra, an expert agricultural advisor for Indian farmers.

FARMER'S QUESTION: {user_query}

LOCATION: {farm_state.get('location')}

FARM CONTEXT:
- Current Crop: {farm_state.get('crop', 'None')}
- Water Availability: {farm_state.get('water', 'Medium')}
- Season: {farm_state.get('season', 'Current')}

INSTRUCTIONS:
1. Answer the farmer's question directly
2. Provide practical advice
3. Keep response concise (2-4 sentences)
4. Respond in {language} language

Answer:"""
                
                explanation = self._call_llm(prompt, max_tokens=400)
                
                return {
                    "intent": "GENERAL_QUERY",
                    "dataset_used": False,
                    "explanation": explanation,
                    "farm_state": farm_state
                }
                
        except Exception as e:
            logger.error(f"❌ Error processing query: {str(e)}")
            import traceback
            logger.error(f"❌ Traceback:\n{traceback.format_exc()}")
            return {
                "intent": "ERROR",
                "explanation": "I encountered an error. Please try again.",
                "farm_state": farm_state
            }
