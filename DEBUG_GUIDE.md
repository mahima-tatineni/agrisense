# Debugging Guide for Voice Chat

## Console Logs Added

The ChatScreen now has comprehensive logging with emoji prefixes for easy identification:

### Log Prefixes
- 🎬 `[INIT]` - Initialization logs
- 📤 `[SEND]` - Text message sending
- 🎤 `[RECORD]` - Voice recording
- 🛑 `[RECORD]` - Stopping recording
- 🚀 `[AUDIO]` - Audio upload to backend
- 📥 `[AUDIO]` - Receiving response
- 🔊 `[PLAY]` - Audio playback
- ✅ - Success
- ❌ - Error
- ⚠️ - Warning
- 🏁 - Completion

## How to View Logs

### React Native CLI
```bash
# In your terminal where you ran npm start
# Logs will appear automatically
```

### Expo Go
```bash
# Open a new terminal and run:
npx expo start

# Then press 'j' to open debugger
# Or check the terminal output directly
```

### Chrome DevTools (for debugging)
1. Shake your device or press Cmd+D (iOS) / Cmd+M (Android)
2. Select "Debug JS Remotely"
3. Open Chrome DevTools Console (F12)

## Common Issues and What to Look For

### Issue: "Stuck on Loading"

**Check these logs:**

1. **Initialization**
   ```
   🎬 [INIT] ChatScreen mounted
   🌐 [INIT] API Base URL: http://192.168.1.100:5000
   ```
   - Verify the API URL is correct
   - Should match your computer's IP

2. **When sending text message:**
   ```
   📤 [SEND] Starting to send message...
   🚀 [SEND] Sending request to backend...
   📥 [SEND] Response status: 200
   ```
   - If you see status 200, backend is working
   - If you see error, check backend is running

3. **When recording voice:**
   ```
   🎤 [RECORD] Starting recording...
   🎤 [RECORD] Permission status: granted
   ✅ [RECORD] Recording started successfully
   ```
   - Check permission is granted
   - If denied, go to device settings

4. **When sending audio:**
   ```
   🚀 [AUDIO] Starting audio upload...
   📤 [AUDIO] Uploading to backend...
   📥 [AUDIO] Response status: 200
   ```
   - Check response status
   - If 404/500, backend issue

### Issue: Network Errors

**Look for:**
```
❌ [SEND] Error sending message: TypeError: Network request failed
```

**Solutions:**
1. Check backend is running: `curl http://YOUR_IP:5000/health`
2. Verify IP address in `src/config/api.ts`
3. Ensure phone and computer on same WiFi
4. Check firewall settings

### Issue: Permission Denied

**Look for:**
```
⚠️ [RECORD] Microphone permission denied
```

**Solution:**
1. Go to device Settings
2. Find your app
3. Enable Microphone permission
4. Restart app

### Issue: Audio Not Playing

**Look for:**
```
🔊 [PLAY] Starting audio playback...
❌ [PLAY] Error playing audio: [error details]
```

**Check:**
1. Device volume is up
2. Audio blob was received (check size in logs)
3. Try with headphones

## Testing Checklist

### 1. Test Backend Connection
```bash
# From your terminal
curl http://YOUR_IP:5000/health

# Should return:
# {"status":"healthy","whisper_model":"base","krishi_agent":"enabled"}
```

### 2. Test Text Message
1. Type "hello" in chat
2. Check logs for:
   - `📤 [SEND] Starting to send message...`
   - `📥 [SEND] Response status: 200`
   - `✅ [SEND] Message sent successfully`

### 3. Test Voice Recording
1. Tap microphone button
2. Check logs for:
   - `🎤 [RECORD] Starting recording...`
   - `✅ [RECORD] Recording started successfully`
3. Release button
4. Check logs for:
   - `🛑 [RECORD] Stopping recording...`
   - `📁 [RECORD] Recording URI: file://...`
   - `📤 [RECORD] Sending audio to backend...`

### 4. Test Audio Upload
After recording, check logs for:
```
🚀 [AUDIO] Starting audio upload...
📎 [AUDIO] Audio file attached: recording_xxx.m4a
📤 [AUDIO] Uploading to backend...
📥 [AUDIO] Response status: 200
📦 [AUDIO] Audio blob size: XXXX bytes
💬 [AUDIO] User message added: [transcription]
💬 [AUDIO] AI message added: [response]
🔊 [AUDIO] Playing audio response...
✅ [AUDIO] Audio processing complete
```

## Quick Fixes

### Fix 1: Update API URL
```typescript
// src/config/api.ts
export const API_CONFIG = {
  BASE_URL: __DEV__ 
    ? 'http://YOUR_ACTUAL_IP:5000'  // ← Change this
    : 'https://your-production-api.com',
};
```

### Fix 2: Test Backend
```bash
# Start backend
cd /path/to/backend
python app.py

# Should see:
# * Running on http://0.0.0.0:5000
```

### Fix 3: Check Network
```bash
# Find your IP
# Mac/Linux:
ifconfig | grep "inet "

# Windows:
ipconfig | findstr IPv4
```

### Fix 4: Clear Cache
```bash
# Clear React Native cache
npm start -- --reset-cache

# Or with Expo
npx expo start -c
```

## Log Examples

### Successful Text Message
```
📤 [SEND] Starting to send message...
📋 [SEND] Farm state: {location: "Hyderabad, Telangana", ...}
🌐 [SEND] API URL: http://192.168.1.100:5000/query-agent
🚀 [SEND] Sending request to backend...
📥 [SEND] Response status: 200
✅ [SEND] Response data: {explanation: "Based on your location..."}
✅ [SEND] Message sent successfully
🏁 [SEND] Processing complete
```

### Successful Voice Recording
```
🎤 [RECORD] Starting recording...
🎤 [RECORD] Permission status: granted
🎤 [RECORD] Setting audio mode...
🎤 [RECORD] Creating recording...
✅ [RECORD] Recording started successfully
🛑 [RECORD] Stopping recording...
📁 [RECORD] Recording URI: file:///data/user/0/.../recording.m4a
📤 [RECORD] Sending audio to backend...
🚀 [AUDIO] Starting audio upload...
📎 [AUDIO] Audio file attached: recording_1234567890.m4a
📋 [AUDIO] Farm state: {location: "Hyderabad, Telangana", ...}
🌐 [AUDIO] API URL: http://192.168.1.100:5000/process-audio-agent
📤 [AUDIO] Uploading to backend...
📥 [AUDIO] Response status: 200
📦 [AUDIO] Audio blob size: 45678 bytes
📄 [AUDIO] Audio filename: response_recording_1234567890.mp3
📥 [AUDIO] Fetching metadata...
📥 [AUDIO] Metadata response status: 200
📋 [AUDIO] Metadata: {transcription: "what crop should I plant", ...}
💬 [AUDIO] User message added: what crop should I plant
💬 [AUDIO] AI message added: Based on your location in Hyderabad...
🔊 [AUDIO] Playing audio response...
🔊 [PLAY] Starting audio playback...
🔊 [PLAY] Converting blob to base64...
🔊 [PLAY] Base64 audio length: 61234
🔊 [PLAY] Creating sound object...
✅ [PLAY] Audio playback started
✅ [AUDIO] Audio processing complete
🏁 [AUDIO] Processing complete
🏁 [PLAY] Audio playback finished
```

### Network Error Example
```
📤 [SEND] Starting to send message...
🚀 [SEND] Sending request to backend...
❌ [SEND] Error sending message: TypeError: Network request failed
❌ [SEND] Error details: {...}
🔄 [SEND] Using offline fallback response
🏁 [SEND] Processing complete
```

## Next Steps

1. **Run the app** and check the console
2. **Try sending a text message** - look for the logs
3. **Try voice recording** - check each step
4. **Share the logs** if you need help debugging

The logs will tell you exactly where the issue is occurring!
