# Troubleshooting Guide - Voice Chat Stuck on Upload

## Problem: Stuck at "📤 [AUDIO] Uploading to backend..."

This means the request is being sent but the server isn't responding. Here's how to debug:

## Step 1: Test Backend is Running

```bash
# Test health endpoint
curl http://localhost:5000/health

# Expected response:
# {"status":"healthy","whisper_model":"base","krishi_agent":"enabled"}
```

If this fails, the backend isn't running or isn't accessible.

## Step 2: Run Backend Test Script

```bash
python test_backend.py
```

This will test:
- ✅ Health endpoint
- ✅ Text query endpoint
- ✅ File upload endpoint

## Step 3: Check Backend Logs

When you run the backend with `python app.py`, you should see detailed logs:

### Expected logs for successful audio processing:

```
==================================================
🎤 [AUDIO] New audio processing request received
📎 [AUDIO] Audio file received: recording_1234567890.m4a
📋 [AUDIO] Farm state: {'location': 'Hyderabad, Telangana', ...}
💾 [AUDIO] Saving audio to: uploads/recording_1234567890.m4a
✅ [AUDIO] Audio file saved successfully
🎯 [WHISPER] Starting transcription...
🎯 [WHISPER] Using model: base
✅ [WHISPER] Transcription complete: 'what crop should I plant'
🌍 [WHISPER] Detected language: en
🤖 [AGENT] Processing with KrishiMitra agent...
✅ [AGENT] Agent response: Based on your location...
🔊 [TTS] Converting response to speech...
🔊 [TTS] Using language: en
✅ [TTS] Audio response saved: outputs/response_recording_1234567890.mp3
🧹 [CLEANUP] Removing input file: uploads/recording_1234567890.m4a
📦 [RESPONSE] Preparing response data...
💾 [METADATA] Saving metadata to: outputs/metadata_recording_1234567890.json
✅ [METADATA] Metadata saved successfully
📤 [RESPONSE] Sending audio file: outputs/response_recording_1234567890.mp3
==================================================
```

### If stuck at Whisper transcription:

```
🎯 [WHISPER] Starting transcription...
[HANGS HERE]
```

**Solution:** Whisper is processing. This can take 5-30 seconds depending on:
- Audio length
- Model size (base/small/medium/large)
- CPU speed

**Quick fix:** Use a smaller model in `.env`:
```
WHISPER_MODEL=tiny
```

### If stuck at Agent processing:

```
🤖 [AGENT] Processing with KrishiMitra agent...
[HANGS HERE]
```

**Solution:** GitHub API might be slow or rate-limited.

**Check:**
1. GITHUB_TOKEN is valid
2. Internet connection is working
3. GitHub API isn't rate-limited

### If stuck at TTS:

```
🔊 [TTS] Converting response to speech...
[HANGS HERE]
```

**Solution:** gTTS needs internet connection.

**Check:**
1. Internet connection
2. Google TTS service is accessible

## Step 4: Common Issues

### Issue 1: CORS Error

**Symptoms:**
- Frontend shows network error
- Backend logs show request received but no response

**Fix:** Already fixed in the updated `app.py` with proper CORS headers.

### Issue 2: File Upload Timeout

**Symptoms:**
- Stuck at "Uploading to backend..."
- No logs on backend

**Possible causes:**
1. Wrong IP address in `src/config/api.ts`
2. Firewall blocking port 5000
3. Phone and computer on different networks

**Fix:**
```bash
# Find your IP
ifconfig | grep "inet "  # Mac/Linux
ipconfig | findstr IPv4   # Windows

# Update src/config/api.ts with correct IP
```

### Issue 3: Whisper Model Loading

**Symptoms:**
- Backend takes forever to start
- High CPU usage

**Fix:** Use smaller model:
```bash
# In .env
WHISPER_MODEL=tiny  # Fastest, less accurate
# or
WHISPER_MODEL=base  # Good balance (default)
```

### Issue 4: GitHub API Not Configured

**Symptoms:**
```
❌ [AGENT] Agent processing failed: ...
```

**Fix:**
```bash
# In .env
GITHUB_TOKEN=your_github_token_here
```

Get token from: https://github.com/settings/tokens

## Step 5: Test with Simple Audio

Instead of recording, test with a pre-recorded file:

```bash
# Create test script
cat > test_audio_upload.py << 'EOF'
import requests

url = "http://localhost:5000/test-upload"
files = {'audio': ('test.m4a', open('test.m4a', 'rb'), 'audio/m4a')}
data = {'farm_state': '{"location": "Test"}'}

response = requests.post(url, files=files, data=data)
print(response.json())
EOF

# Run it
python test_audio_upload.py
```

## Step 6: Increase Timeout

If processing is slow but working, increase timeout in ChatScreen:

```typescript
// In sendAudioToBackend function
const response = await fetch(`${API_BASE_URL}/process-audio-agent`, {
  method: 'POST',
  body: formData,
  // Add timeout (not directly supported, but can use AbortController)
});
```

## Step 7: Use Simpler Endpoint for Testing

Test with the basic `/process-audio` endpoint (no agent):

```typescript
// Temporarily change in ChatScreen.tsx
const response = await fetch(`${API_BASE_URL}/process-audio`, {
  method: 'POST',
  body: formData,
});
```

This skips the agent processing and just does transcription + basic response.

## Quick Diagnostic Commands

```bash
# 1. Check backend is running
curl http://localhost:5000/health

# 2. Check from phone's perspective (replace with your IP)
curl http://192.168.1.100:5000/health

# 3. Test file upload
python test_backend.py

# 4. Check backend logs
# Look for the emoji logs in your terminal where you ran: python app.py

# 5. Check firewall (Mac)
sudo lsof -i :5000

# 6. Check firewall (Linux)
sudo netstat -tulpn | grep 5000

# 7. Test from another device
# From your phone's browser, visit: http://YOUR_IP:5000/health
```

## Performance Optimization

If everything works but is slow:

1. **Use smaller Whisper model:**
   ```
   WHISPER_MODEL=tiny  # ~1-2 seconds
   WHISPER_MODEL=base  # ~3-5 seconds (default)
   ```

2. **Limit audio length:**
   - Keep recordings under 10 seconds
   - Longer audio = longer processing

3. **Use faster model for agent:**
   ```python
   # In krishi_agent.py, change model to:
   self.model = "gpt-4o-mini"  # Faster
   ```

4. **Cache responses:**
   - Add caching for common queries
   - Store previous responses

## Still Stuck?

1. **Share backend logs** - Copy the emoji logs from terminal
2. **Share frontend logs** - Copy console logs from app
3. **Test with curl:**
   ```bash
   curl -X POST http://localhost:5000/test-upload \
     -F "audio=@test.m4a" \
     -F "farm_state={\"location\":\"Test\"}"
   ```

## Expected Timeline

Normal processing times:
- File upload: < 1 second
- Whisper transcription: 2-10 seconds (depends on model)
- Agent processing: 2-5 seconds
- TTS generation: 1-3 seconds
- **Total: 5-20 seconds**

If it takes longer than 30 seconds, something is wrong.
