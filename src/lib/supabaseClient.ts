import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// Get Supabase credentials from environment variables or use defaults
// For production, use environment variables (see .env.example)
// Get them from: https://app.supabase.com/project/_/settings/api
const SUPABASE_URL = 
  Constants.expoConfig?.extra?.supabaseUrl || 
  process.env.EXPO_PUBLIC_SUPABASE_URL || 
  'https://YOUR_PROJECT_ID.supabase.co';

const SUPABASE_ANON_KEY = 
  Constants.expoConfig?.extra?.supabaseAnonKey || 
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 
  'YOUR_ANON_KEY';

// Validate credentials
if (SUPABASE_URL === 'https://YOUR_PROJECT_ID.supabase.co' || SUPABASE_ANON_KEY === 'YOUR_ANON_KEY') {
  console.warn(
    '⚠️ Supabase credentials not configured!\n' +
    'Please update src/lib/supabaseClient.ts or set environment variables.\n' +
    'See SUPABASE_AUTH_SETUP.md for instructions.'
  );
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false, // We'll handle session persistence manually
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
