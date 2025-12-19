#!/bin/bash

echo "🧪 Quick Backend Test Script"
echo "=============================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Health Check
echo "1️⃣  Testing health endpoint..."
HEALTH_RESPONSE=$(curl -s http://localhost:5000/health)
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Health check passed${NC}"
    echo "   Response: $HEALTH_RESPONSE"
else
    echo -e "${RED}❌ Health check failed${NC}"
    echo -e "${YELLOW}   Make sure backend is running: python app.py${NC}"
    exit 1
fi

echo ""

# Test 2: Query Agent
echo "2️⃣  Testing query-agent endpoint..."
QUERY_RESPONSE=$(curl -s -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What crop should I plant?",
    "farm_state": {
      "location": "Hyderabad, Telangana",
      "crop": "None",
      "water": "Medium",
      "riskTolerance": "Medium",
      "season": "Kharif"
    },
    "language": "en"
  }')

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Query agent test passed${NC}"
    echo "   Response preview: ${QUERY_RESPONSE:0:100}..."
else
    echo -e "${RED}❌ Query agent test failed${NC}"
    exit 1
fi

echo ""

# Test 3: File Upload Test
echo "3️⃣  Testing file upload..."

# Create a dummy audio file
echo "Creating test audio file..."
dd if=/dev/zero of=test_audio.m4a bs=1024 count=10 2>/dev/null

UPLOAD_RESPONSE=$(curl -s -X POST http://localhost:5000/test-upload \
  -F "audio=@test_audio.m4a" \
  -F 'farm_state={"location":"Test Location"}')

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ File upload test passed${NC}"
    echo "   Response: $UPLOAD_RESPONSE"
else
    echo -e "${RED}❌ File upload test failed${NC}"
    rm -f test_audio.m4a
    exit 1
fi

# Cleanup
rm -f test_audio.m4a

echo ""
echo "=============================="
echo -e "${GREEN}🎉 All tests passed!${NC}"
echo ""
echo "Next steps:"
echo "1. Update src/config/api.ts with your IP address"
echo "2. Make sure your phone is on the same WiFi"
echo "3. Try the voice recording feature in the app"
echo ""
echo "Your backend is ready! 🚀"
