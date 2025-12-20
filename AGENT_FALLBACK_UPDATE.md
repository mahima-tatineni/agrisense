# Agent Fallback Update

## Changes Made

Updated both agent files to use Google Gemini API as fallback when GitHub Models fails.

### Files Updated

1. **krishi_agent_langchain.py** - CSV-based agent
2. **krishi_agent.py** - Simple agent

### What Changed

#### Before
```python
def _call_llm(self, prompt: str) -> str:
    try:
        # Call GitHub Models
        return response
    except Exception as e:
        logger.error(f"Failed: {e}")
        return "Error message"
```

#### After
```python
def _call_llm(self, prompt: str) -> str:
    # Try GitHub Models first
    if self.github_token:
        try:
            return github_response
        except:
            logger.warning("GitHub failed, trying Gemini...")
    
    # Fallback to Gemini
    if self.gemini_api_key:
        try:
            return gemini_response
        except:
            logger.error("Gemini failed too")
    
    return "All APIs failed"
```

## Benefits

### 1. High Availability
- Agents now automatically fallback to Gemini if GitHub Models fails
- No more "429 Too Many Requests" errors breaking the service
- Seamless user experience

### 2. Better Error Handling
- Detailed logging shows which API is being used
- Clear error messages when both APIs fail
- Helps with debugging

### 3. Consistent Behavior
- Both simple and LangChain agents use same fallback logic
- All endpoints benefit from fallback
- Voice chat, text chat, and crop recommendations all protected

## Testing

### Test the Fallback

1. **Normal Operation** (GitHub works):
```bash
curl -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{"query": "What crops should I plant?", "farm_state": {"location": "Telangana"}}'
```

Logs should show:
```
🤖 [LLM] Attempting GitHub Models API...
✅ [LLM] GitHub Models API successful
```

2. **Fallback Test** (Temporarily disable GitHub):
```bash
# In .env, comment out GITHUB_TOKEN
# GITHUB_TOKEN=...

# Restart server and test
curl -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{"query": "What crops should I plant?", "farm_state": {"location": "Telangana"}}'
```

Logs should show:
```
🤖 [LLM] Falling back to Google Gemini API...
✅ [LLM] Google Gemini API successful
```

### Test Voice Chat

Record audio and send to `/process-audio-agent`:
- Should automatically use Gemini if GitHub fails
- Response will still be generated and converted to speech
- No user-facing errors

## Log Messages

### Success with GitHub
```
🤖 [LLM] Attempting GitHub Models API...
✅ [LLM] GitHub Models API successful
```

### Fallback to Gemini
```
🤖 [LLM] Attempting GitHub Models API...
⚠️ [LLM] GitHub Models failed: 429 Client Error...
🤖 [LLM] Falling back to Google Gemini API...
✅ [LLM] Google Gemini API successful
```

### Both Failed
```
🤖 [LLM] Attempting GitHub Models API...
⚠️ [LLM] GitHub Models failed: ...
🤖 [LLM] Falling back to Google Gemini API...
❌ [LLM] Google Gemini failed: ...
❌ [LLM] All APIs failed: GitHub Models failed: ... | Google Gemini failed: ...
```

## Configuration

### Required in .env
```bash
# Primary API
GITHUB_TOKEN=your_github_token

# Fallback API
GEMINI_API_KEY=your_gemini_api_key
```

### Get API Keys
- **GitHub**: https://github.com/marketplace/models
- **Gemini**: https://aistudio.google.com/app/apikey

## Impact on Features

### ✅ Protected Features
- Voice chat (`/process-audio-agent`)
- Text queries (`/query-agent`)
- Crop recommendations
- What-if analysis
- Risk assessments
- Weather-based advice

### 📊 API Usage
- GitHub Models: Primary (free tier)
- Google Gemini: Fallback (15 RPM free)
- Combined: High availability

## Monitoring

### Check Agent Status
```bash
curl http://localhost:5000/health
```

Response:
```json
{
  "status": "healthy",
  "krishi_agent": "enabled",
  "krishi_agent_langchain": "enabled",
  "github_api": "enabled",
  "gemini_api": "enabled"
}
```

### Watch Logs
```bash
# Start server with visible logs
python app.py

# Watch for fallback messages
# Look for "Falling back to Google Gemini"
```

## Troubleshooting

### "All APIs failed"
- Check both API keys in `.env`
- Verify internet connection
- Check rate limits on both services
- Review server logs for specific errors

### "Gemini API fallback not configured"
- Add `GEMINI_API_KEY` to `.env`
- Make sure it's not the placeholder value
- Restart the server

### Still Getting 429 Errors
- Both APIs might be rate limited
- Wait a few minutes
- Consider upgrading to paid tiers
- Implement request caching (future enhancement)

## Future Enhancements

- [ ] Add request caching to reduce API calls
- [ ] Implement exponential backoff for retries
- [ ] Add more fallback APIs (Claude, OpenAI)
- [ ] Create API usage dashboard
- [ ] Add automatic rate limit detection
- [ ] Implement request queuing

## Conclusion

Both agent files now have robust fallback logic, ensuring the agricultural advisory service remains available even when one API provider experiences issues. This significantly improves reliability for farmers who depend on the system.
