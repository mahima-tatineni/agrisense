# AgriSense - Quick Start Guide

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ installed
- npm or yarn
- Expo Go app on your phone (for testing)
- Android Studio (for Android) or Xcode (for iOS)

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Start the development server**
```bash
npm start
```

This will open the Expo Dev Tools in your browser.

### Running the App

#### Option 1: Expo Go (Quickest)
1. Install Expo Go on your phone from App Store or Play Store
2. Scan the QR code from the terminal or browser
3. App will load on your phone

#### Option 2: Android Emulator
```bash
npm run android
```

#### Option 3: iOS Simulator (Mac only)
```bash
npm run ios
```

## 📱 App Flow

1. **Welcome Screen** → Tap "Get Started"
2. **Language Selection** → Choose English, Hindi, or Telugu
3. **Location Setup** → Use GPS or select manually
4. **Dashboard** → Main hub with weather, soil, alerts
5. **Features**:
   - 🌾 Crop Recommendations
   - 💧 Water & Fertilizer Plans
   - 💬 AI Chat Assistant
   - 🔬 What-If Simulator
   - 📅 Farm Calendar

## 🎨 Key Features

### 1. Multilingual Support
- Switch between English, Hindi, Telugu
- All screens fully translated
- Voice support in local languages

### 2. Location Detection
- Automatic GPS detection
- Manual selection with all Indian states
- 700+ districts available

### 3. Offline-First
- Works without internet
- Local crop database
- Smart fallback responses

### 4. AI Chat
- Ask farming questions
- Location-aware responses
- Voice input/output ready

### 5. Crop Recommendations
- Risk-based suggestions
- Expected yield estimates
- Water requirements

### 6. What-If Simulator
- Test crop scenarios
- Sowing month planning
- Water availability analysis

## 🛠️ Development

### Project Structure
```
src/
├── screens/       # All app screens
├── constants/     # Theme and config
├── data/          # Offline data
├── i18n/          # Translations
├── store/         # State management
└── types/         # TypeScript types

app/
├── _layout.tsx    # Navigation setup
└── *.tsx          # Route files
```

### Adding New Features

1. **New Screen**: Create in `src/screens/`
2. **New Route**: Add to `app/`
3. **Translations**: Update `src/i18n/translations.ts`
4. **State**: Modify `src/store/appStore.ts`

### Theme Customization

Edit `src/constants/theme.ts`:
```typescript
colors: {
  background: '#E8F5E9',  // Pale green
  primary: '#76FF03',      // Lime green
  // ... more colors
}
```

## 🐛 Troubleshooting

### Metro bundler issues
```bash
npm start -- --clear
```

### Dependencies issues
```bash
rm -rf node_modules
npm install
```

### iOS build issues
```bash
cd ios && pod install && cd ..
```

### Android build issues
```bash
cd android && ./gradlew clean && cd ..
```

## 📦 Building for Production

### Android APK
```bash
eas build --platform android --profile preview
```

### iOS IPA
```bash
eas build --platform ios --profile preview
```

## 🔧 Configuration

### Environment Variables
Create `.env` file:
```
API_URL=https://your-backend-api.com
WEATHER_API_KEY=your_key
```

### App Config
Edit `app.json` for:
- App name
- Bundle identifier
- Permissions
- Splash screen
- Icons

## 📚 Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native](https://reactnative.dev/)
- [Expo Router](https://expo.github.io/router/)
- [Zustand](https://github.com/pmndrs/zustand)

## 🤝 Support

For issues or questions:
1. Check existing documentation
2. Review error logs
3. Test on different devices
4. Check network connectivity

## 🎯 Next Steps

1. Test all features thoroughly
2. Add backend API integration
3. Implement voice recording
4. Add push notifications
5. Set up analytics
6. Prepare for app store submission

---

**Happy Farming! 🌾**
