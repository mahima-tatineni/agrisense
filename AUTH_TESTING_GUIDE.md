# Authentication Testing Guide

## Quick Test Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
Edit `src/lib/supabaseClient.ts` and add your credentials:
```typescript
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY';
```

### 3. Start the App
```bash
npm start
```

### 4. Test Authentication Flow

#### Test Case 1: Phone Number Entry
1. App should open to phone number screen (not welcome screen)
2. Enter a 10-digit phone number (e.g., 9876543210)
3. Click "Send OTP"
4. Should navigate to OTP screen

**Expected Behavior:**
- ✅ Only accepts 10 digits
- ✅ Shows loading indicator while sending
- ✅ Shows error if phone is invalid
- ✅ Navigates to OTP screen on success

#### Test Case 2: OTP Verification
1. Enter the 6-digit OTP received via SMS
2. Click "Verify OTP"
3. Should navigate to language selection screen

**Expected Behavior:**
- ✅ Only accepts 6 digits
- ✅ Shows loading indicator while verifying
- ✅ Shows error if OTP is invalid/expired
- ✅ Navigates to app on success
- ✅ User data saved to AsyncStorage

#### Test Case 3: Resend OTP
1. On OTP screen, click "Resend OTP"
2. Should show success message
3. New OTP should be sent

**Expected Behavior:**
- ✅ Shows loading indicator
- ✅ Shows success alert
- ✅ New OTP is sent to phone

#### Test Case 4: Auto-Login
1. Close the app completely
2. Reopen the app
3. Should skip login and go directly to welcome/language screen

**Expected Behavior:**
- ✅ Shows splash screen briefly
- ✅ Loads user from AsyncStorage
- ✅ Navigates to app without login

#### Test Case 5: Logout
1. Navigate to Profile screen (add a button in dashboard if needed)
2. Click "Logout"
3. Confirm logout
4. Should navigate back to phone number screen

**Expected Behavior:**
- ✅ Shows confirmation dialog
- ✅ Clears user from AsyncStorage
- ✅ Navigates to login screen
- ✅ Cannot go back to app screens

### 5. Test Error Scenarios

#### Invalid Phone Number
- Enter less than 10 digits → Should show error
- Enter letters → Should be filtered out
- Leave empty → Should show error

#### Invalid OTP
- Enter wrong OTP → Should show "Invalid or expired OTP"
- Enter less than 6 digits → Should show error
- Wait too long → OTP expires, should show error

#### Network Issues
- Turn off internet → Should show network error
- Turn on airplane mode → Should show error

### 6. Test on Different Devices

- [ ] Android Emulator
- [ ] Android Physical Device
- [ ] iOS Simulator
- [ ] iOS Physical Device

### 7. Performance Checks

- [ ] App loads quickly (< 2 seconds)
- [ ] No lag when typing phone/OTP
- [ ] Smooth navigation transitions
- [ ] No memory leaks

## Development Testing (Without SMS)

If you want to test without sending real SMS:

### Option 1: Supabase Test Mode
1. In Supabase dashboard → Authentication → Phone
2. Enable test mode
3. Add test phone numbers with fixed OTPs
4. Use these in your app

### Option 2: Mock the Supabase Client
Create a mock file for testing:

```typescript
// src/lib/supabaseClient.mock.ts
export const supabase = {
  auth: {
    signInWithOtp: async ({ phone }: any) => {
      console.log('Mock: Sending OTP to', phone);
      return { data: {}, error: null };
    },
    verifyOtp: async ({ phone, token }: any) => {
      console.log('Mock: Verifying OTP', token, 'for', phone);
      if (token === '123456') {
        return {
          data: {
            user: {
              id: 'test-user-id',
              phone: phone,
            },
            session: {},
          },
          error: null,
        };
      }
      return { data: null, error: { message: 'Invalid OTP' } };
    },
  },
};
```

Then import the mock in development:
```typescript
// src/lib/supabaseClient.ts
const isDevelopment = __DEV__;
export const supabase = isDevelopment 
  ? require('./supabaseClient.mock').supabase 
  : createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {...});
```

## Automated Testing (Future)

Consider adding:
- Unit tests for auth store
- Integration tests for auth flow
- E2E tests with Detox or Appium

## Checklist Before Pushing to Main

- [ ] All test cases pass
- [ ] No console errors
- [ ] Tested on both platforms
- [ ] Code is clean and documented
- [ ] Supabase credentials are not hardcoded (use env variables)
- [ ] AsyncStorage is working correctly
- [ ] Navigation flow is smooth
- [ ] Error messages are user-friendly
- [ ] Loading states are visible
- [ ] App doesn't crash on edge cases

## Known Issues / Limitations

1. **Phone Format**: Currently only supports Indian phone numbers (+91)
   - Future: Add country code selector

2. **Session Expiry**: Sessions expire after 1 hour
   - Future: Implement refresh token logic

3. **Offline Mode**: Auth requires internet connection
   - Future: Add offline mode with cached credentials

4. **Rate Limiting**: Max 3 OTP requests per hour
   - This is a Supabase limitation for security

## Next Steps After Testing

1. Add environment variables for Supabase credentials
2. Implement proper error tracking (Sentry)
3. Add analytics for auth events
4. Implement session refresh logic
5. Add biometric authentication (fingerprint/face)
6. Add "Remember Me" option
7. Implement account deletion flow

---

**Testing Status**: ⏳ Ready for Testing

**Last Updated**: December 20, 2024
