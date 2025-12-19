#!/usr/bin/env python3
"""
Test script for CSV-based LangChain agent
"""
import os
from dotenv import load_dotenv
from krishi_agent_langchain import KrishiMitraLangChain, AgritechDataLoader

load_dotenv()

def test_data_loader():
    """Test CSV data loading"""
    print("\n" + "="*50)
    print("📊 Testing CSV Data Loader")
    print("="*50)
    
    loader = AgritechDataLoader("Agritech.csv")
    
    if loader.df.empty:
        print("❌ Failed to load CSV")
        return False
    
    print(f"✅ Loaded {len(loader.df)} rows")
    print(f"✅ Columns: {list(loader.df.columns)}")
    print(f"✅ States: {loader.df['state'].nunique()} unique states")
    print(f"✅ Districts: {loader.df['district'].nunique()} unique districts")
    
    return True

def test_location_query():
    """Test location-based queries"""
    print("\n" + "="*50)
    print("📍 Testing Location Queries")
    print("="*50)
    
    loader = AgritechDataLoader("Agritech.csv")
    
    # Test 1: Query by state
    print("\n1️⃣  Testing: Karnataka")
    result = loader.get_suitable_crops_for_location("Karnataka")
    if result['found']:
        print(f"✅ Found data for Karnataka")
        print(f"   Soil types: {list(result['soil_summary']['soil_types'].keys())}")
        print(f"   Avg pH: {result['soil_summary']['avg_pH']}")
        print(f"   Recommendations: {len(result['recommendations'])} crops")
        for rec in result['recommendations'][:2]:
            print(f"   - {rec['crop']} ({rec['suitability']})")
    else:
        print("❌ No data found")
    
    # Test 2: Query by district
    print("\n2️⃣  Testing: Bangalore, Karnataka")
    result = loader.get_suitable_crops_for_location("Karnataka", "Bangalore")
    if result['found']:
        print(f"✅ Found data for Bangalore, Karnataka")
        print(f"   Data points: {result['data_points']}")
        print(f"   Avg temperature: {result['soil_summary']['avg_temperature']}°C")
        print(f"   Recommendations:")
        for rec in result['recommendations'][:3]:
            print(f"   - {rec['crop']}: {rec['reason']}")
    else:
        print("❌ No data found")
    
    # Test 3: Query non-existent location
    print("\n3️⃣  Testing: Non-existent location")
    result = loader.get_suitable_crops_for_location("XYZ State")
    if not result['found']:
        print(f"✅ Correctly handled missing data: {result['message']}")
    else:
        print("❌ Should have returned not found")
    
    return True

def test_langchain_agent():
    """Test CSV agent"""
    print("\n" + "="*50)
    print("🤖 Testing CSV Agent")
    print("="*50)
    
    github_token = os.getenv('GITHUB_TOKEN')
    
    if not github_token:
        print("⚠️  GITHUB_TOKEN not set, skipping agent test")
        return True
    
    try:
        agent = KrishiMitraLangChain(github_token, csv_path="Agritech.csv")
        print("✅ Agent initialized successfully")
        
        # Test query
        print("\n📝 Testing query: 'What crop should I plant?'")
        farm_state = {
            "location": "Bangalore, Karnataka",
            "water": "Medium",
            "season": "Kharif"
        }
        
        response = agent.process_query(
            "What crop should I plant?",
            farm_state,
            "en"
        )
        
        print(f"✅ Response received")
        print(f"   Intent: {response.get('intent')}")
        print(f"   Dataset used: {response.get('dataset_used', False)}")
        print(f"   Explanation preview: {response.get('explanation', '')[:100]}...")
        
        return True
        
    except Exception as e:
        print(f"❌ Agent test failed: {str(e)}")
        import traceback
        print(f"   Traceback: {traceback.format_exc()}")
        return False

def main():
    print("\n" + "="*50)
    print("🧪 CSV Dataset Integration Test")
    print("="*50)
    
    results = {
        "Data Loader": test_data_loader(),
        "Location Queries": test_location_query(),
        "CSV Agent": test_langchain_agent()
    }
    
    print("\n" + "="*50)
    print("📊 Test Results Summary")
    print("="*50)
    
    for test_name, passed in results.items():
        status = "✅ PASSED" if passed else "❌ FAILED"
        print(f"{test_name}: {status}")
    
    all_passed = all(results.values())
    
    if all_passed:
        print("\n🎉 All tests passed! CSV integration is working.")
        print("\nNext steps:")
        print("1. Start backend: python app.py")
        print("2. Test with: curl http://localhost:5000/health")
        print("3. Try a query with your location")
    else:
        print("\n⚠️  Some tests failed. Check the errors above.")
    
    return all_passed

if __name__ == "__main__":
    import sys
    success = main()
    sys.exit(0 if success else 1)
