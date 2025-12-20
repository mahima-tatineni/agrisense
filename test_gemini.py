#!/usr/bin/env python3
"""
Test script for Google Gemini API integration
"""
import os
import requests
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"

def test_gemini_api():
    """Test Google Gemini API"""
    
    if not GEMINI_API_KEY or GEMINI_API_KEY == 'your_gemini_api_key_here':
        print("❌ GEMINI_API_KEY not set in .env file")
        print("📝 Get your API key from: https://aistudio.google.com/app/apikey")
        return False
    
    print("🧪 Testing Google Gemini API...")
    print(f"🔑 API Key: {GEMINI_API_KEY[:10]}...{GEMINI_API_KEY[-5:]}")
    
    try:
        # Use official Google GenAI SDK
        from google import genai
        
        os.environ['GOOGLE_API_KEY'] = GEMINI_API_KEY
        client = genai.Client()
        
        print("📤 Sending test request...")
        response = client.models.generate_content(
            model="gemini-2.0-flash-exp",
            contents="Hello! Can you help me with farming advice? Just say yes or no."
        )
        
        response_text = response.text
        print(f"✅ Success! Response: {response_text}")
        return True
            
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        import traceback
        print(f"Traceback: {traceback.format_exc()}")
        return False

def test_github_models():
    """Test GitHub Models API"""
    
    GITHUB_TOKEN = os.getenv('GITHUB_TOKEN')
    
    if not GITHUB_TOKEN:
        print("⚠️ GITHUB_TOKEN not set in .env file")
        return False
    
    print("\n🧪 Testing GitHub Models API...")
    print(f"🔑 Token: {GITHUB_TOKEN[:15]}...{GITHUB_TOKEN[-5:]}")
    
    try:
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {GITHUB_TOKEN}"
        }
        
        payload = {
            "messages": [
                {"role": "system", "content": "You are a helpful assistant."},
                {"role": "user", "content": "Say hello in one word."}
            ],
            "temperature": 0.7,
            "max_tokens": 50,
            "model": "ai21-labs/AI21-Jamba-1.5-Large"
        }
        
        print("📤 Sending test request...")
        response = requests.post(
            "https://models.github.ai/inference/chat/completions",
            headers=headers,
            json=payload,
            timeout=30
        )
        
        print(f"📊 Status Code: {response.status_code}")
        
        if response.status_code == 200:
            response_data = response.json()
            response_text = response_data['choices'][0]['message']['content']
            print(f"✅ Success! Response: {response_text}")
            return True
        else:
            print(f"❌ Error: {response.status_code}")
            print(f"📄 Response: {response.text}")
            return False
            
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        return False

if __name__ == '__main__':
    print("=" * 60)
    print("🧪 AI API Integration Test")
    print("=" * 60)
    
    github_ok = test_github_models()
    gemini_ok = test_gemini_api()
    
    print("\n" + "=" * 60)
    print("📊 Test Results:")
    print("=" * 60)
    print(f"GitHub Models: {'✅ Working' if github_ok else '❌ Failed'}")
    print(f"Google Gemini: {'✅ Working' if gemini_ok else '❌ Failed'}")
    
    if github_ok or gemini_ok:
        print("\n✅ At least one API is working - app will function correctly!")
    else:
        print("\n❌ Both APIs failed - please check your API keys")
        print("📝 GitHub: https://github.com/marketplace/models")
        print("📝 Gemini: https://aistudio.google.com/app/apikey")
    
    print("=" * 60)
