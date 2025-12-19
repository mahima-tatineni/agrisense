# 🌾 AgriSense - AI-Powered Farming Assistant

[![React Native](https://img.shields.io/badge/React%20Native-0.81-blue.svg)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54.0-black.svg)](https://expo.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)

AgriSense is a comprehensive mobile application designed to empower Indian farmers with AI-driven insights, crop recommendations, and farming assistance. Built with React Native and Expo, it works offline-first to ensure accessibility even in areas with limited connectivity.

## ✨ Key Features

- 🌍 **Multilingual**: English, Hindi, Telugu
- 📍 **Smart Location**: GPS + Manual (700+ districts)
- 📊 **Dashboard**: Weather, Soil, Risk Alerts
- 🌾 **Crop Recommendations**: AI-powered suggestions
- 💬 **AI Chat**: Location-aware farming assistant
- 🔬 **Simulator**: Test crop scenarios
- 💧 **Plans**: Water & fertilizer schedules
- 📅 **Calendar**: Activity tracking
- 🔌 **Offline-First**: Works without internet

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm start

# Run on Android
npm run android

# Run on iOS (Mac only)
npm run ios
```

## 📱 App Flow

1. **Welcome** → Select language
2. **Location** → GPS or manual selection
3. **Dashboard** → Main hub
4. **Features** → Crops, Chat, Simulator, Plans, Calendar

## 🎨 Design

- **Background**: Pale green (#E8F5E9)
- **Primary**: Lime green (#76FF03)
- **Animations**: React Native Reanimated
- **Theme**: Consistent across all screens

## 🛠️ Tech Stack

- React Native 0.81.5
- Expo 54.0.30
- TypeScript 5.9.2
- Zustand (State)
- Expo Router (Navigation)
- React Native Reanimated (Animations)

## 📚 Documentation

- [Quick Start Guide](QUICKSTART.md) - Get up and running
- [Implementation Summary](IMPLEMENTATION_SUMMARY.md) - Complete feature list
- [Command Reference](COMMANDS.md) - All commands
- [Deployment Checklist](DEPLOYMENT_CHECKLIST.md) - Launch preparation
- [Full Documentation](README_AGRISENSE.md) - Detailed docs

## 📁 Project Structure

```
src/
├── screens/       # All app screens
├── constants/     # Theme and config
├── data/          # Offline data (crops, states)
├── i18n/          # Translations (en, hi, te)
├── store/         # Zustand state management
└── types/         # TypeScript definitions

app/
├── _layout.tsx    # Root navigation
└── *.tsx          # Route files
```

## 🌐 Supported Languages

- English (en)
- Hindi (hi) - हिंदी
- Telugu (te) - తెలుగు

## 📦 Key Dependencies

```json
{
  "zustand": "^5.0.9",
  "expo-location": "^19.0.8",
  "expo-speech": "^14.0.8",
  "react-native-reanimated": "~4.1.1",
  "react-native-picker-select": "^9.3.1"
}
```

## 🧪 Testing

```bash
# Type check
npx tsc --noEmit

# Lint
npm run lint

# Clear cache
npm start -- --clear
```

## 📦 Building

```bash
# Development
eas build --platform android --profile development

# Production
eas build --platform android --profile production
```

## 🗺️ Roadmap

- ✅ v1.0.0: Core features (Current)
- 🔄 v1.1.0: Backend integration
- 📋 v1.2.0: Voice features
- 🚀 v2.0.0: Advanced AI

## 📄 License

Proprietary - AgriSense 2025

## 🙏 Acknowledgments

Built for Indian farmers with ❤️

---

**🌾 Empowering Agriculture Through Technology 🌾**

For detailed documentation, see [README_AGRISENSE.md](README_AGRISENSE.md)
