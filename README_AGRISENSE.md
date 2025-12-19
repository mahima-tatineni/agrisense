# AgriSense Mobile App

AI-powered farming assistant for Indian farmers with offline-first architecture.

## Features

✅ **Multilingual Support**: English, Hindi, Telugu
✅ **Location Detection**: Automatic GPS with manual fallback for all Indian states
✅ **Offline-First**: Works without internet connection
✅ **Dashboard**: Real-time weather, soil status, risk alerts
✅ **Crop Recommendations**: AI-powered suggestions based on location and soil
✅ **AI Chat Assistant**: Voice and text support with location-aware responses
✅ **What-If Simulator**: Test different crop scenarios
✅ **Water & Fertilizer Plans**: Stage-wise schedules
✅ **Farm Calendar**: Activity tracking and reminders
✅ **Smooth Animations**: React Native Reanimated throughout

## Tech Stack

- **Framework**: React Native with Expo
- **Routing**: Expo Router
- **State Management**: Zustand
- **Animations**: React Native Reanimated
- **Location**: Expo Location
- **Voice**: Expo Speech & Expo AV
- **Storage**: AsyncStorage & SQLite (ready for implementation)
- **UI**: Custom theme with pale green (#E8F5E9) and lime green (#76FF03)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm start
```

3. Run on Android:
```bash
npm run android
```

4. Run on iOS:
```bash
npm run ios
```

## Project Structure

```
src/
├── constants/
│   └── theme.ts              # App theme colors and styles
├── data/
│   ├── cropCatalog.ts        # Offline crop database
│   └── indianStates.ts       # All Indian states and districts
├── i18n/
│   └── translations.ts       # English, Hindi, Telugu translations
├── screens/
│   ├── WelcomeScreen.tsx     # Onboarding welcome
│   ├── LanguageScreen.tsx    # Language selection
│   ├── LocationScreen.tsx    # GPS + manual location
│   ├── DashboardScreen.tsx   # Main dashboard
│   ├── CropsScreen.tsx       # Crop recommendations
│   ├── ChatScreen.tsx        # AI chat assistant
│   ├── SimulatorScreen.tsx   # What-if simulator
│   ├── PlanScreen.tsx        # Water & fertilizer plans
│   └── CalendarScreen.tsx    # Farm calendar
├── store/
│   └── appStore.ts           # Zustand global state
└── types/
    └── index.ts              # TypeScript definitions

app/
├── _layout.tsx               # Root navigation
├── index.tsx                 # Welcome screen route
├── language.tsx              # Language screen route
├── location.tsx              # Location screen route
├── dashboard.tsx             # Dashboard route
├── crops.tsx                 # Crops route
├── chat.tsx                  # Chat route
├── simulator.tsx             # Simulator route
├── plan.tsx                  # Plan route
└── calendar.tsx              # Calendar route
```

## Key Features Implementation

### 1. Location Detection
- Automatic GPS detection using Expo Location
- Manual fallback with all Indian states and districts
- Handles GPS errors gracefully
- Stores location in global state

### 2. Multilingual Support
- Complete translations for English, Hindi, Telugu
- Language selection persisted in state
- All screens use translation function `t(key, language)`

### 3. Offline-First Architecture
- Crop catalog stored locally
- Chat responses use keyword-based fallback
- All features work without internet
- Ready for API integration when online

### 4. AI Chat Assistant
- WhatsApp-like interface
- Location-aware responses
- Quick suggestion chips
- Text-to-speech for responses
- Voice recording support (ready for implementation)

### 5. Crop Recommendations
- Risk tolerance slider
- Three categories: Safe, Balanced, High Profit
- Based on location and soil data
- Confidence scores and reasoning

### 6. What-If Simulator
- Test different crop scenarios
- Sowing month selection
- Water availability options
- Yield estimate, risk percentage, health score
- Detailed analysis

### 7. Water & Fertilizer Plans
- Stage-wise schedules
- Tabbed interface
- Amount, frequency, timing details
- Total water requirement summary

### 8. Farm Calendar
- Upcoming activities
- Mark as complete functionality
- Date formatting (Today, Tomorrow, In X days)
- Activity descriptions

## Design System

### Colors
- Background: `#E8F5E9` (Pale green)
- Primary CTA: `#76FF03` (Lime green)
- Text: `#1B5E20` (Dark green)
- Cards: `#FFFFFF` (White)
- Border: `#C8E6C9` (Light green)

### Spacing
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px

### Border Radius
- sm: 8px
- md: 12px
- lg: 16px
- xl: 24px

## Next Steps for Production

1. **Backend Integration**
   - Connect to LangChain-based AI backend
   - Implement real-time weather API
   - Add soil testing data sync
   - Market price integration

2. **Enhanced Offline Storage**
   - Implement SQLite database fully
   - Add sync queue for offline requests
   - Cache management

3. **Voice Features**
   - Complete voice recording implementation
   - Speech-to-text for voice messages
   - Voice commands

4. **Push Notifications**
   - Weather alerts
   - Activity reminders
   - Market price updates

5. **Analytics**
   - Track user interactions
   - Crop success rates
   - Feature usage

## Testing

The app is ready for testing on:
- Android devices (API 21+)
- iOS devices (iOS 13+)
- Expo Go app for quick testing

## License

Proprietary - AgriSense 2025
