#!/bin/bash

echo "🚀 Starting AgriSense Backend Server..."
echo "=================================="

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🔧 Activating virtual environment..."
source venv/bin/activate

# Install/update dependencies
echo "📚 Installing dependencies..."
pip install -q -r requirements_langchain.txt

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "⚠️  Warning: .env file not found!"
    echo "📝 Please create .env file with required API keys"
    exit 1
fi

# Start the Flask server
echo "🌟 Starting Flask server on port 5000..."
echo "=================================="
python app.py
