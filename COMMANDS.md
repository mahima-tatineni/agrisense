# AgriSense - Command Reference

## 🚀 Quick Start Commands

### Install Dependencies
```bash
npm install
```

### Start Development Server
```bash
npm start
```

### Run on Specific Platform
```bash
# Android
npm run android

# iOS (Mac only)
npm run ios

# Web
npm run web
```

## 📱 Testing Commands

### Clear Cache and Restart
```bash
npm start -- --clear
```

### Reset Project (if needed)
```bash
npm run reset-project
```

### Lint Code
```bash
npm run lint
```

## 🔧 Development Workflow

### 1. First Time Setup
```bash
# Clone/download the project
cd AgriSense

# Install dependencies
npm install

# Start the dev server
npm start
```

### 2. Daily Development
```bash
# Start dev server
npm start

# In another terminal, run on device
npm run android
# or
npm run ios
```

### 3. Testing on Physical Device
```bash
# Start server
npm start

# Scan QR code with Expo Go app
# App will load on your phone
```

## 🐛 Troubleshooting Commands

### Clear Metro Bundler Cache
```bash
npm start -- --clear
```

### Clear Node Modules and Reinstall
```bash
rm -rf node_modules
npm install
```

### Clear Watchman (Mac/Linux)
```bash
watchman watch-del-all
```

### Reset Expo Cache
```bash
expo start -c
```

### Android Specific
```bash
# Clean Android build
cd android
./gradlew clean
cd ..

# Rebuild
npm run android
```

### iOS Specific (Mac only)
```bash
# Clean iOS build
cd ios
rm -rf Pods
pod install
cd ..

# Rebuild
npm run ios
```

## 📦 Build Commands (Production)

### Install EAS CLI (if not installed)
```bash
npm install -g eas-cli
```

### Login to Expo
```bash
eas login
```

### Configure EAS Build
```bash
eas build:configure
```

### Build for Android
```bash
# Development build
eas build --platform android --profile development

# Preview build (APK)
eas build --platform android --profile preview

# Production build
eas build --platform android --profile production
```

### Build for iOS
```bash
# Development build
eas build --platform ios --profile development

# Preview build
eas build --platform ios --profile preview

# Production build
eas build --platform ios --profile production
```

### Build for Both Platforms
```bash
eas build --platform all --profile production
```

## 🔍 Debugging Commands

### View Logs
```bash
# Android logs
npx react-native log-android

# iOS logs
npx react-native log-ios
```

### Inspect Element
```bash
# Press 'd' in terminal to open dev menu
# Or shake device
# Select "Toggle Inspector"
```

### Performance Monitor
```bash
# Press 'd' in terminal
# Select "Show Perf Monitor"
```

## 📊 Project Information

### Check Expo Doctor
```bash
npx expo-doctor
```

### List Installed Packages
```bash
npm list --depth=0
```

### Check for Updates
```bash
npm outdated
```

### Update Expo SDK
```bash
npx expo install --fix
```

## 🎯 Useful Development Commands

### TypeScript Type Check
```bash
npx tsc --noEmit
```

### Format Code (if prettier installed)
```bash
npx prettier --write "**/*.{ts,tsx,js,jsx,json}"
```

### Check Bundle Size
```bash
npx expo export --platform android
# Check .expo/dist folder
```

## 🌐 Environment Setup

### Set Environment Variables
```bash
# Create .env file
echo "API_URL=https://your-api.com" > .env
```

### Use Different Environments
```bash
# Development
npm start

# Staging
EXPO_PUBLIC_ENV=staging npm start

# Production
EXPO_PUBLIC_ENV=production npm start
```

## 📱 Device Testing

### Android Emulator
```bash
# List available emulators
emulator -list-avds

# Start specific emulator
emulator -avd Pixel_5_API_31

# Run app
npm run android
```

### iOS Simulator (Mac only)
```bash
# List available simulators
xcrun simctl list devices

# Boot simulator
xcrun simctl boot "iPhone 14"

# Run app
npm run ios
```

## 🔐 Permissions Testing

### Test Location Permission
```bash
# Android: Grant location permission
adb shell pm grant com.agrisense.app android.permission.ACCESS_FINE_LOCATION

# iOS: Reset permissions
xcrun simctl privacy booted reset all
```

## 📈 Performance Testing

### Measure App Size
```bash
# Android
eas build --platform android --profile preview
# Download APK and check size

# iOS
eas build --platform ios --profile preview
# Download IPA and check size
```

### Profile Performance
```bash
# Enable Hermes profiler
npm start
# Press 'd' → Enable Performance Monitor
```

## 🎨 Asset Management

### Optimize Images
```bash
# Install image optimizer
npm install -g sharp-cli

# Optimize images
sharp -i ./assets/images/*.png -o ./assets/images/optimized/
```

### Generate App Icons
```bash
# Use Expo's icon generator
npx expo-icon-generator
```

## 🚢 Deployment Commands

### Submit to Google Play
```bash
eas submit --platform android
```

### Submit to App Store
```bash
eas submit --platform ios
```

### Update OTA (Over-The-Air)
```bash
eas update --branch production --message "Bug fixes"
```

## 📝 Git Commands (Version Control)

```bash
# Initialize git (if not done)
git init

# Add all files
git add .

# Commit changes
git commit -m "Initial AgriSense implementation"

# Add remote
git remote add origin <your-repo-url>

# Push to remote
git push -u origin main
```

## 🎯 Quick Reference

### Most Used Commands
```bash
npm start              # Start dev server
npm run android        # Run on Android
npm run ios            # Run on iOS
npm start -- --clear   # Clear cache
npm install            # Install dependencies
```

### Emergency Commands
```bash
# Complete reset
rm -rf node_modules package-lock.json
npm install
npm start -- --clear

# Kill all node processes
killall node

# Kill Metro bundler
lsof -ti:8081 | xargs kill
```

---

**Pro Tip**: Keep this file handy for quick reference during development!
