# AgriSense - Setup and Testing Guide 🚀

## Quick Start

### 1. Install Dependencies (Already Done ✅)
```bash
npm install
```

All required packages are already installed:
- ✅ react-native-reanimated
- ✅ expo-location
- ✅ @react-native-community/blur
- ✅ react-native-modal

### 2. Start the Development Server
```bash
npm start
```

### 3. Run on Device/Emulator

**For Android:**
```bash
npm run android
```

**For iOS:**
```bash
npm run ios
```

**For Web:**
```bash
npm run web
```

## 📱 Testing the New Features

### Test 1: Landing Page with Background Image
1. Launch the app
2. **Expected:** You should see:
   - `landing.jpg` as full-screen background
   - Dark overlay for readability
   - Floating title animation (moves up and down)
   - "Get Started" button with darker green color
   - Smooth fade-in animations

### Test 2: GPS Location Detection
1. Navigate to the location screen
2. Click "Use GPS to Detect Location" button
3. **Expected:**
   - Permission dialog appears
   - Button shows pulse animation while detecting
   - "Detecting Location..." text appears
   - After detection: Green success box shows detected location
   - State and district are auto-filled

**If GPS fails:**
- Alert message appears
- Manual selection section opens automatically

### Test 3: Manual Location Selection
1. On location screen, click "Select Manually" button
2. **Expected:**
   - Button has accent green color (#8BC34A)
   - Manual selection section slides in
   - Search bar for state appears

3. Type in state search (e.g., "Maha")
4. **Expected:**
   - Dropdown appears with filtered results
   - Shows only matching states (Maharashtra)
   - Smooth fade-in animation

5. Select a state
6. **Expected:**
   - District search bar appears
   - State dropdown closes
   - Smooth animation

7. Type in district search
8. **Expected:**
   - Dropdown shows filtered districts
   - Real-time filtering as you type

9. Select a district
10. **Expected:**
    - "Continue" button becomes active (darker green)
    - Can proceed to dashboard

### Test 4: Dashboard Animations
1. Navigate to dashboard
2. **Expected:**
   - Weather card fades in first
   - Soil card fades in second
   - Alert card fades in third
   - Action cards fade in with stagger effect

3. Press any action card
4. **Expected:**
   - Card scales down slightly (0.95)
   - Springs back when released
   - Smooth animation

### Test 5: Color Scheme
Check all screens for the new darker green color scheme:

**Colors to verify:**
- Primary buttons: `#43A047` (darker green)
- Headers: `#2E7D32` (even darker green)
- Accent buttons: `#8BC34A` (light green)
- Background: `#F1F8E9` (very light green)
- Button text: White for better contrast

**Screens to check:**
- ✅ Welcome screen
- ✅ Language screen
- ✅ Location screen
- ✅ Dashboard
- ✅ Crops screen
- ✅ Chat screen

### Test 6: Search Functionality
1. Go to location screen
2. Click "Select Manually"
3. Test state search:
   - Type "kar" → Should show Karnataka, Jharkhand
   - Type "maha" → Should show Maharashtra
   - Type "tamil" → Should show Tamil Nadu
   - Case insensitive

4. Select a state, test district search:
   - Type partial district name
   - Should filter in real-time
   - Case insensitive

### Test 7: Animations Throughout App
Navigate through the app and verify:
- ✅ Welcome screen: Floating title
- ✅ Language screen: Cards slide in from right
- ✅ Location screen: Pulse on GPS button
- ✅ Location screen: Slide-in for manual selection
- ✅ Dashboard: Staggered card entrance
- ✅ Dashboard: Press animations on action cards
- ✅ All screens: Smooth transitions

## 🐛 Troubleshooting

### GPS Not Working
**Issue:** GPS detection fails or times out

**Solutions:**
1. Check device location settings are enabled
2. Grant location permissions in app settings
3. Try on a real device (emulators may have issues)
4. Use manual selection as fallback

### Background Image Not Showing
**Issue:** `landing.jpg` not visible

**Solutions:**
1. Verify `landing.jpg` is in project root
2. Clear cache: `npm start -- --clear`
3. Restart the development server

### Animations Laggy
**Issue:** Animations are not smooth

**Solutions:**
1. Enable Hermes engine (should be enabled by default)
2. Run in release mode for better performance
3. Check device performance

### Dropdown Not Showing
**Issue:** State/district dropdown doesn't appear

**Solutions:**
1. Make sure you clicked the search input
2. Try typing to trigger the dropdown
3. Check if there are matching results

## 📊 Performance Tips

### For Best Performance:
1. **Use Release Build:**
   ```bash
   npm run android -- --variant=release
   ```

2. **Enable Hermes:** (Already enabled in app.json)
   - Faster startup
   - Better animation performance

3. **Test on Real Device:**
   - Better GPS accuracy
   - Smoother animations
   - Real-world performance

## 🎯 Feature Checklist

Before considering implementation complete, verify:

- [ ] Landing page shows background image
- [ ] Landing page has floating animation
- [ ] GPS button has pulse animation
- [ ] GPS detection works (or shows proper error)
- [ ] Manual selection button is styled correctly
- [ ] State search works with filtering
- [ ] District search works with filtering
- [ ] Dropdowns have smooth animations
- [ ] Dashboard action cards have press animations
- [ ] All screens use new darker green colors
- [ ] All buttons have white text
- [ ] All animations are smooth (60fps)

## 📝 Known Limitations

1. **GPS Accuracy:** May vary based on device and location
2. **Reverse Geocoding:** May not always match Indian states perfectly
3. **Emulator GPS:** May not work well on emulators, test on real device

## 🎨 Design Specifications

### Color Palette
```
Primary: #43A047 (Darker Green)
Primary Dark: #2E7D32 (Even Darker)
Primary Light: #66BB6A (Light Green)
Accent: #8BC34A (Accent Green)
Background: #F1F8E9 (Very Light Green)
Text: #1B5E20 (Dark Green)
White: #FFFFFF (For button text)
```

### Animation Timings
```
Fast: 300ms (dropdowns, quick transitions)
Medium: 400-600ms (card entrances)
Slow: 800-1000ms (page transitions)
Stagger Delay: 100ms between items
```

### Button Styles
```
Primary Button:
- Background: #43A047
- Text: White
- Border Radius: 16px
- Shadow: elevation 5

Accent Button:
- Background: #8BC34A
- Text: White
- Border Radius: 12px
- Shadow: elevation 3
```

## 🚀 Next Steps

After testing, you can:

1. **Build for Production:**
   ```bash
   eas build --platform android
   eas build --platform ios
   ```

2. **Test on Multiple Devices:**
   - Different Android versions
   - Different screen sizes
   - Different GPS capabilities

3. **Gather User Feedback:**
   - Test with actual farmers
   - Collect feedback on GPS accuracy
   - Verify color scheme is accessible

## 📞 Support

If you encounter any issues:
1. Check this guide first
2. Review `IMPLEMENTATION_COMPLETE.md`
3. Check `FEATURE_CHECKLIST.md`
4. Clear cache and restart: `npm start -- --clear`

## ✅ Success Criteria

The implementation is successful when:
- ✅ All animations are smooth
- ✅ GPS works or provides good fallback
- ✅ Search is responsive and accurate
- ✅ Colors match the inspiration images
- ✅ App feels interactive and polished
- ✅ No crashes or major bugs

Happy testing! 🎉
