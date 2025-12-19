# Voice Chat Setup Guide

## Overview
The ChatScreen now supports voice recording with backend integration. Users can:
1. Record voice messages
2. Send audio to the backend for transcription and processing
3. Receive AI-generated audio responses
4. Play back the audio responses

## Backend Integration

### API Endpoints Used
- `POST /query-agent` - Text-based queries
- `POST /process-audio-agent` - Voice recording processing
- `GET /get-metadata/<filename>` - Retrieve transcription and response metadata

### Configuration

1. **Update Backend URL**
   - Edit `src/config/api.ts`
   - Replace `192.168.1.100` with your computer's IP address
   
   ```typescript
   export const API_CONFIG = {
     BASE_URL: __DEV__ 
       ? 'http://YOUR_IP_HERE:5000'  // Replace YOUR_IP_HERE
       : 'https://your-production-api.com',
   };
   ```

2. **Find Your IP Address**
   - **Windows**: Run `ipconfig` in Command Prompt, look for IPv4 Address
   - **Mac/Linux**: Run `ifconfig` or `ip addr`, look for inet address
   - **Example**: `192.168.1.100`, `10.0.0.5`, etc.

3. **For Different Environments**
   - **Android Emulator**: Use `10.0.2.2:5000`
   - **iOS Simulator**: Use `localhost:5000` or `127.0.0.1:5000`
   - **Physical Device**: Use your computer's local IP (must be on same WiFi)

## Features Implemented

### Voice Recording
- Press and hold the microphone button (🎤) to start recording
- Button turns red while recording
- Release to stop and send to backend

### Audio Processing Flow
1. User records audio → Sent to backend
2. Backend transcribes with Whisper
3. Backend processes with KrishiMitra agent
4. Backend generates audio response with gTTS
5. App displays transcription and AI text response
6. App plays audio response automatically

### Text Input
- Still available as fallback
- Sends queries to `/query-agent` endpoint
- Receives text responses

### Farm Context
The app automatically sends farm profile data with each request:
- Location (district, state)
- Current crop
- Water availability
- Risk tolerance
- Current season (Kharif/Rabi/Zaid)

## Backend Requirements

### Python Dependencies
```bash
pip install flask flask-cors whisper gtts python-dotenv requests
```

### Environment Variables (.env)
```
GITHUB_TOKEN=your_github_token_here
RAPIDAPI_KEY=your_rapidapi_key_here  # Optional for weather
WHISPER_MODEL=base
UPLOAD_FOLDER=uploads
OUTPUT_FOLDER=outputs
PORT=5000
```

### Start Backend
```bash
python app.py
```

The backend should be running on `http://0.0.0.0:5000`

## Testing

### Test Voice Recording
1. Open the Chat screen
2. Tap the microphone button
3. Speak your question (e.g., "What crop should I plant?")
4. Release the button
5. Wait for transcription and response
6. Audio response should play automatically

### Test Text Input
1. Type a message in the input field
2. Tap the send button (➤)
3. Wait for AI response

### Offline Fallback
If backend is unavailable, the app falls back to:
- Predefined responses based on keywords
- No audio playback (text only)

## Troubleshooting

### "Failed to process audio"
- Check backend is running: `curl http://YOUR_IP:5000/health`
- Verify IP address in `src/config/api.ts`
- Ensure phone and computer are on same WiFi network
- Check firewall settings (port 5000 should be open)

### "Permission Required"
- Grant microphone permissions in device settings
- Restart the app after granting permissions

### Audio Not Playing
- Check device volume
- Ensure audio file was received (check network tab)
- Try with headphones connected

### Network Errors
- Verify backend URL is correct
- Test with: `curl http://YOUR_IP:5000/health`
- Check CORS is enabled in backend (already configured in app.py)

## Code Structure

```
src/
├── screens/
│   └── ChatScreen.tsx          # Main chat interface with voice
├── config/
│   └── api.ts                  # API configuration
├── types/
│   └── index.ts                # TypeScript types
└── constants/
    └── theme.ts                # UI theme

Backend:
├── app.py                      # Flask server
├── krishi_agent.py             # AI agent logic
└── .env                        # Environment variables
```

## UI Components

### Voice Button
- Green when idle (🎤)
- Red when recording with pulsing indicator
- Disabled during processing

### Send Button
- Shows loading spinner when processing
- Disabled when recording or processing
- Disabled when input is empty

### Messages
- User messages: Right-aligned, green background
- AI messages: Left-aligned, white background
- Animated entrance with fade-in

## Next Steps

1. Update `src/config/api.ts` with your IP
2. Start the backend: `python app.py`
3. Run the app: `npm start`
4. Test voice recording functionality
5. Monitor backend logs for debugging

## Production Deployment

For production:
1. Deploy backend to a cloud service (AWS, GCP, Heroku, etc.)
2. Update `API_CONFIG.BASE_URL` production URL
3. Enable HTTPS for secure audio transmission
4. Consider using WebSockets for real-time updates
5. Implement proper error tracking (Sentry, etc.)
