#!/usr/bin/env python3
"""
Test script to verify backend is working correctly
"""
import requests
import json
import os

# Configuration
BASE_URL = "http://localhost:5000"  # Change if needed

def test_health():
    """Test health endpoint"""
    print("\n" + "="*50)
    print("🏥 Testing /health endpoint...")
    print("="*50)
    
    try:
        response = requests.get(f"{BASE_URL}/health", timeout=5)
        print(f"✅ Status Code: {response.status_code}")
        print(f"✅ Response: {json.dumps(response.json(), indent=2)}")
        return True
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

def test_query_agent():
    """Test text query endpoint"""
    print("\n" + "="*50)
    print("💬 Testing /query-agent endpoint...")
    print("="*50)
    
    try:
        data = {
            "query": "What crop should I plant?",
            "farm_state": {
                "location": "Hyderabad, Telangana",
                "crop": "None",
                "water": "Medium",
                "riskTolerance": "Medium",
                "season": "Kharif"
            },
            "language": "en"
        }
        
        print(f"📤 Sending request...")
        response = requests.post(
            f"{BASE_URL}/query-agent",
            json=data,
            timeout=30
        )
        
        print(f"✅ Status Code: {response.status_code}")
        result = response.json()
        print(f"✅ Intent: {result.get('intent')}")
        print(f"✅ Explanation: {result.get('explanation', '')[:100]}...")
        return True
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

def test_upload():
    """Test file upload with test endpoint"""
    print("\n" + "="*50)
    print("📤 Testing /test-upload endpoint...")
    print("="*50)
    
    try:
        # Create a dummy audio file
        test_file_path = "test_audio.m4a"
        with open(test_file_path, 'wb') as f:
            f.write(b'dummy audio content for testing')
        
        files = {
            'audio': ('test_audio.m4a', open(test_file_path, 'rb'), 'audio/m4a')
        }
        
        data = {
            'farm_state': json.dumps({
                "location": "Hyderabad, Telangana",
                "crop": "None",
                "water": "Medium"
            })
        }
        
        print(f"📤 Uploading test file...")
        response = requests.post(
            f"{BASE_URL}/test-upload",
            files=files,
            data=data,
            timeout=10
        )
        
        print(f"✅ Status Code: {response.status_code}")
        print(f"✅ Response: {json.dumps(response.json(), indent=2)}")
        
        # Cleanup
        os.remove(test_file_path)
        return True
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        if os.path.exists(test_file_path):
            os.remove(test_file_path)
        return False

def main():
    print("\n" + "="*50)
    print("🧪 Backend Testing Script")
    print("="*50)
    print(f"Testing backend at: {BASE_URL}")
    
    results = {
        "Health Check": test_health(),
        "Query Agent": test_query_agent(),
        "File Upload": test_upload()
    }
    
    print("\n" + "="*50)
    print("📊 Test Results Summary")
    print("="*50)
    
    for test_name, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{test_name}: {status}")
    
    all_passed = all(results.values())
    
    if all_passed:
        print("\n🎉 All tests passed! Backend is working correctly.")
    else:
        print("\n⚠️  Some tests failed. Check the logs above for details.")
        print("\nTroubleshooting:")
        print("1. Make sure the backend is running: python app.py")
        print("2. Check the backend logs for errors")
        print("3. Verify GITHUB_TOKEN is set in .env")
        print("4. Ensure all dependencies are installed")
    
    return all_passed

if __name__ == "__main__":
    import sys
    success = main()
    sys.exit(0 if success else 1)
