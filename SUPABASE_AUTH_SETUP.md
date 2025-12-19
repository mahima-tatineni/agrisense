# Supabase Phone + OTP Authentication Setup Guide

## Overview
This guide will help you set up Supabase Phone Authentication with OTP for the AgriSense app.

## Prerequisites
- A Supabase account (sign up at https://supabase.com)
- Node.js and npm installed
- Expo development environment set up

## Step 1: Create Supabase Project

1. Go to https://app.supabase.com
2. Click "New Project"
3. Fill in the details:
   - **Name**: AgriSense (or your preferred name)
   - **Database Password**: Choose a strong password
   - **Region**: Select the closest region to your users
4. Click "Create new project" and wait for it to initialize (takes ~2 minutes)

## Step 2: Enable Phone Authentication

1. In your Supabase project dashboard, go to **Authentication** → **Providers**
2. Find **Phone** in the list and click to expand
3. Toggle **Enable Phone Sign-Up** to ON
4. Choose your SMS provider:

### Option A: Test Mode (For Development)
- Select **Enable Phone Signup**
- For testing, you can use Supabase's built-in test mode
- Test phone numbers will work without actual SMS

### Option B: Production with Twilio (Recommended for Production)
1. Sign up for Twilio at https://www.twilio.com
2. Get your Twilio credentials:
   - Account SID
   - Auth Token
   - Phone Number
3. In Supabase Phone settings:
   - Select **Twilio** as provider
   - Enter your Twilio Account SID
   - Enter your Twilio Auth Token
   - Enter your Twilio Phone Number
4. Click **Save**

### Option C: Other Providers
Supabase also supports:
- MessageBird
- Vonage
- TextLocal

## Step 3: Configure Your App

1. Open `src/lib/supabaseClient.ts`
2. Get your project credentials from Supabase:
   - Go to **Settings** → **API**
   - Copy the **Project URL**
   - Copy the **anon public** key

3. Replace the placeholders in `supabaseClient.ts`:

```typescript
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co'; // Replace with your URL
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY'; // Replace with your anon key
```

Example:
```typescript
const SUPABASE_URL = 'https://abcdefghijklmnop.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...';
```

## Step 4: (Optional) Create User Profiles Table

This is optional but recommended for storing additional user data:

1. In Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Paste this SQL:

```sql
-- Create profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create policy: Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Create policy: Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- Create policy: Users can insert their own profile
CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Create function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, phone)
  VALUES (NEW.id, NEW.phone);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
```

4. Click **Run** to execute the SQL

## Step 5: Test the Authentication Flow

### Testing with Real Phone Numbers (Production Mode)
1. Run your app: `npm start`
2. Open the app on your device/emulator
3. Enter a real phone number (with country code +91)
4. You should receive an SMS with a 6-digit OTP
5. Enter the OTP to verify and login

### Testing with Test Phone Numbers (Development Mode)
If you're using Supabase test mode:
1. In Supabase dashboard, go to **Authentication** → **Phone**
2. Add test phone numbers (e.g., +919999999999)
3. Set a test OTP code (e.g., 123456)
4. Use these credentials in your app for testing

## Step 6: Understanding the Auth Flow

### User Journey:
1. **Phone Entry** (`/auth/phone`):
   - User enters 10-digit phone number
   - App validates format
   - Calls `supabase.auth.signInWithOtp({ phone })`
   - Navigates to OTP screen

2. **OTP Verification** (`/auth/verify-otp`):
   - User enters 6-digit OTP received via SMS
   - App calls `supabase.auth.verifyOtp({ phone, token, type: 'sms' })`
   - On success, user data is saved to AsyncStorage
   - User is redirected to the main app

3. **Auto-Login**:
   - On app restart, user data is loaded from AsyncStorage
   - User stays logged in without re-entering credentials

4. **Logout**:
   - User can logout from Profile screen
   - Clears AsyncStorage and redirects to login

## Step 7: Security Best Practices

### Rate Limiting
Supabase automatically rate limits OTP requests to prevent abuse:
- Max 3 OTP requests per hour per phone number
- Configurable in Supabase dashboard

### Session Management
- Sessions are stored in AsyncStorage
- Sessions expire after 1 hour by default
- Auto-refresh is enabled in the Supabase client

### Phone Number Validation
- App validates 10-digit Indian phone numbers
- Converts to E.164 format (+91XXXXXXXXXX)
- Server-side validation by Supabase

## Step 8: Troubleshooting

### Common Issues:

#### 1. "Failed to send OTP"
- **Check**: Supabase project is active
- **Check**: Phone provider is configured correctly
- **Check**: Phone number is in correct format (+91XXXXXXXXXX)
- **Check**: Not rate limited (max 3 requests/hour)

#### 2. "Invalid or expired OTP"
- **Check**: OTP is 6 digits
- **Check**: OTP hasn't expired (valid for 60 seconds)
- **Check**: Using the most recent OTP (old ones are invalidated)

#### 3. "Network Error"
- **Check**: Internet connection
- **Check**: Supabase URL and anon key are correct
- **Check**: Supabase project is not paused

#### 4. App crashes on login
- **Check**: AsyncStorage is properly installed
- **Check**: All dependencies are installed (`npm install`)
- **Check**: Clear app cache and rebuild

### Debug Mode:
Enable console logs to see detailed error messages:
```typescript
// In supabaseClient.ts, add:
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    debug: true, // Add this for detailed logs
  },
});
```

## Step 9: Production Checklist

Before deploying to production:

- [ ] Replace test Supabase credentials with production credentials
- [ ] Configure production SMS provider (Twilio recommended)
- [ ] Test with real phone numbers
- [ ] Enable rate limiting in Supabase
- [ ] Set up monitoring and error tracking
- [ ] Test logout and session expiry
- [ ] Test on both iOS and Android
- [ ] Add error tracking (Sentry, etc.)
- [ ] Review Supabase security policies
- [ ] Set up backup authentication method (optional)

## Step 10: Next Steps

### Enhance Authentication:
1. **Add Email Backup**: Allow users to add email for account recovery
2. **Profile Completion**: Prompt users to complete profile after first login
3. **Multi-Factor Auth**: Add additional security layer
4. **Social Login**: Add Google/Facebook login as alternatives

### Integrate with Existing Features:
1. **Link Farm Data**: Associate farm profiles with authenticated users
2. **Cloud Sync**: Sync user data across devices using Supabase
3. **User Analytics**: Track user behavior and engagement
4. **Push Notifications**: Send personalized alerts to users

## Support

### Resources:
- Supabase Docs: https://supabase.com/docs/guides/auth/phone-login
- Supabase Discord: https://discord.supabase.com
- AgriSense Issues: [Your GitHub repo]

### Need Help?
If you encounter issues:
1. Check the troubleshooting section above
2. Review Supabase logs in dashboard
3. Check browser/app console for errors
4. Reach out on Supabase Discord or GitHub issues

---

## Quick Reference

### Key Files:
- `src/lib/supabaseClient.ts` - Supabase configuration
- `src/store/authStore.ts` - Auth state management
- `src/screens/Auth/PhoneNumberScreen.tsx` - Phone input screen
- `src/screens/Auth/OtpVerifyScreen.tsx` - OTP verification screen
- `app/_layout.tsx` - Root navigation with auth flow
- `src/screens/ProfileScreen.tsx` - Profile and logout

### Key Functions:
- `supabase.auth.signInWithOtp({ phone })` - Send OTP
- `supabase.auth.verifyOtp({ phone, token, type: 'sms' })` - Verify OTP
- `loadUserFromStorage()` - Auto-login on app start
- `clearUser()` - Logout user

### Storage Keys:
- `AGRISENSE_SUPABASE_USER` - Stores authenticated user data

---

**Happy Coding! 🌾**
