# Google Gemini API Setup Guide

## Overview
The app now uses Google Gemini API as a fallback when GitHub Models API is unavailable or fails. This ensures continuous service for farmers.

## API Fallback Order
1. **GitHub Models** (Primary) - AI21 Jamba 1.5 Large
2. **Google Gemini** (Fallback) - Gemini 1.5 Flash

## Getting a Gemini API Key

### Step 1: Go to Google AI Studio
Visit: https://aistudio.google.com/app/apikey

### Step 2: Sign in with Google Account
Use your Google account to sign in.

### Step 3: Create API Key
1. Click "Get API Key" or "Create API Key"
2. Select or create a project
3. Click "Create API Key in new project" or use existing project
4. Copy the generated API key

### Step 4: Add to .env File
```bash
GEMINI_API_KEY=your_actual_api_key_here
```

## API Key Features

### Free Tier Limits (Gemini 1.5 Flash)
- **Rate Limits**: 15 requests per minute (RPM)
- **Daily Quota**: 1,500 requests per day
- **Token Limits**: 1 million tokens per minute
- **Cost**: FREE

### Paid Tier (if needed)
- Higher rate limits
- More requests per day
- Priority support
- Visit: https://ai.google.dev/pricing

## Testing the Setup

### 1. Check Health Endpoint
```bash
curl http://localhost:5000/health
```

Should show both APIs configured:
```json
{
  "status": "healthy",
  "github_api": "enabled",
  "gemini_api": "enabled"
}
```

### 2. Test with Query
```bash
curl -X POST http://localhost:5000/query-agent \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What crops should I plant?",
    "farm_state": {"location": "Telangana"},
    "language": "en"
  }'
```

### 3. Monitor Logs
Watch the server logs to see which API is being used:
```
🤖 [AI] Attempting GitHub Models API...
✅ [AI] GitHub Models API successful
```

Or if GitHub fails:
```
🤖 [AI] Attempting GitHub Models API...
⚠️ [AI] GitHub Models failed: ...
🤖 [AI] Falling back to Google Gemini API...
✅ [AI] Google Gemini API successful
```

## Troubleshooting

### "GEMINI_API_KEY not set"
- Make sure you added the key to `.env` file
- Restart the Flask server after adding the key
- Check for typos in the variable name

### "Google Gemini failed: 403"
- API key is invalid or expired
- Generate a new key from Google AI Studio
- Make sure the key has proper permissions

### "Google Gemini failed: 429"
- Rate limit exceeded (15 RPM on free tier)
- Wait a minute before trying again
- Consider upgrading to paid tier for higher limits

### Both APIs Failing
- Check internet connection
- Verify both API keys are valid
- Check server logs for detailed error messages
- Ensure `.env` file is properly loaded

## Best Practices

### 1. Keep API Keys Secure
- Never commit `.env` file to git
- Use environment variables in production
- Rotate keys periodically

### 2. Monitor Usage
- Track API calls in logs
- Set up alerts for failures
- Monitor rate limits

### 3. Optimize Requests
- Cache responses when possible
- Batch similar queries
- Use appropriate token limits

## API Comparison

| Feature | GitHub Models | Google Gemini |
|---------|--------------|---------------|
| Model | AI21 Jamba 1.5 Large | Gemini 1.5 Flash |
| Free Tier | Yes | Yes |
| Rate Limit | Varies | 15 RPM |
| Response Quality | Excellent | Excellent |
| Multilingual | Yes | Yes |
| Context Window | Large | Large |

## Code Implementation

The fallback logic is implemented in `app.py`:

```python
def call_ai_api(system_context, user_message, temperature=0.7, max_tokens=500):
    """
    Call AI API with fallback logic: GitHub Models -> Google Gemini
    """
    # Try GitHub Models first
    if GITHUB_TOKEN:
        try:
            # GitHub API call
            return response_text
        except Exception as e:
            logger.warning(f"GitHub Models failed: {e}")
    
    # Fallback to Gemini
    if GEMINI_API_KEY:
        try:
            # Gemini API call
            return response_text
        except Exception as e:
            logger.error(f"Gemini failed: {e}")
    
    raise Exception("All AI APIs failed")
```

## Support

For issues:
- GitHub Models: https://github.com/marketplace/models
- Google Gemini: https://ai.google.dev/docs
- Project Issues: Check server logs and error messages

## Additional Resources

- [Google AI Studio](https://aistudio.google.com/)
- [Gemini API Documentation](https://ai.google.dev/docs)
- [Gemini Pricing](https://ai.google.dev/pricing)
- [GitHub Models Documentation](https://github.com/marketplace/models)
