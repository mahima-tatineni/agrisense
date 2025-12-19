import os
import whisper
import requests
from gtts import gTTS
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
import tempfile
import logging
import json
from krishi_agent import KrishiMitraSimple
from krishi_agent_langchain import KrishiMitraLangChain

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"],
        "expose_headers": ["Content-Disposition"]
    }
})

# Configuration
app.config['UPLOAD_FOLDER'] = os.getenv('UPLOAD_FOLDER', 'uploads')
app.config['OUTPUT_FOLDER'] = os.getenv('OUTPUT_FOLDER', 'outputs')
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0  # Disable caching for development

# Create folders if they don't exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

# Initialize Whisper model
WHISPER_MODEL = os.getenv('WHISPER_MODEL', 'base')
logger.info(f"Loading Whisper model: {WHISPER_MODEL}")
whisper_model = whisper.load_model(WHISPER_MODEL)

# Initialize GitHub Models API
GITHUB_TOKEN = os.getenv('GITHUB_TOKEN')
GITHUB_ENDPOINT = "https://models.github.ai/inference/chat/completions"
GITHUB_MODEL = "ai21-labs/AI21-Jamba-1.5-Large"

if not GITHUB_TOKEN:
    logger.warning("GITHUB_TOKEN not set. Please set it in .env file")
else:
    logger.info("GitHub Models API configured successfully")

# Get RapidAPI key for weather
RAPIDAPI_KEY = os.getenv('RAPIDAPI_KEY')

# Initialize KrishiMitra Agent
krishi_agent = None
krishi_agent_langchain = None

if GITHUB_TOKEN:
    try:
        # Initialize both agents
        krishi_agent = KrishiMitraSimple(GITHUB_TOKEN, RAPIDAPI_KEY)
        logger.info("✅ KrishiMitra simple agent initialized successfully")
        
        # Initialize LangChain agent with CSV dataset
        krishi_agent_langchain = KrishiMitraLangChain(GITHUB_TOKEN, RAPIDAPI_KEY, csv_path="Agritech.csv")
        logger.info("✅ KrishiMitra LangChain agent initialized successfully")
        
        if RAPIDAPI_KEY:
            logger.info("✅ Weather API enabled")
    except Exception as e:
        logger.error(f"❌ Failed to initialize KrishiMitra agents: {str(e)}")

# Allowed audio extensions
ALLOWED_EXTENSIONS = {'mp3', 'wav', 'ogg', 'm4a', 'flac', 'webm', 'mp4'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'whisper_model': WHISPER_MODEL,
        'krishi_agent': 'enabled' if krishi_agent else 'disabled',
        'krishi_agent_langchain': 'enabled' if krishi_agent_langchain else 'disabled',
        'dataset': 'Agritech.csv loaded' if krishi_agent_langchain and krishi_agent_langchain.data_loader.df is not None else 'not loaded'
    }), 200

@app.route('/test-upload', methods=['POST'])
def test_upload():
    """Simple test endpoint to verify file upload works"""
    try:
        logger.info("🧪 [TEST] Test upload endpoint called")
        
        if 'audio' not in request.files:
            logger.error("❌ [TEST] No audio file in request")
            return jsonify({'error': 'No audio file provided'}), 400
        
        audio_file = request.files['audio']
        logger.info(f"✅ [TEST] Audio file received: {audio_file.filename}")
        logger.info(f"✅ [TEST] File size: {audio_file.content_length} bytes")
        
        # Get farm state
        farm_state_str = request.form.get('farm_state', '{}')
        farm_state = json.loads(farm_state_str)
        logger.info(f"✅ [TEST] Farm state: {farm_state}")
        
        return jsonify({
            'status': 'success',
            'filename': audio_file.filename,
            'farm_state': farm_state,
            'message': 'File upload test successful'
        }), 200
        
    except Exception as e:
        logger.error(f"❌ [TEST] Error: {str(e)}")
        import traceback
        logger.error(f"❌ [TEST] Traceback:\n{traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500

@app.route('/process-audio-agent', methods=['POST'])
def process_audio_agent():
    """Process audio with KrishiMitra agentic system with CSV dataset"""
    try:
        logger.info("=" * 50)
        logger.info("🎤 [AUDIO] New audio processing request received")
        
        # Use LangChain agent if available, otherwise fall back to simple agent
        agent = krishi_agent_langchain if krishi_agent_langchain else krishi_agent
        
        if not agent:
            logger.error("❌ [AUDIO] KrishiMitra agent not initialized")
            return jsonify({'error': 'KrishiMitra agent not initialized'}), 500
        
        logger.info(f"🤖 [AUDIO] Using agent: {'LangChain (with CSV)' if agent == krishi_agent_langchain else 'Simple'}")
        
        # Check if audio file is present
        if 'audio' not in request.files:
            logger.error("❌ [AUDIO] No audio file in request")
            return jsonify({'error': 'No audio file provided'}), 400
        
        audio_file = request.files['audio']
        logger.info(f"📎 [AUDIO] Audio file received: {audio_file.filename}")
        
        if audio_file.filename == '':
            logger.error("❌ [AUDIO] Empty filename")
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(audio_file.filename):
            logger.error(f"❌ [AUDIO] Invalid file type: {audio_file.filename}")
            return jsonify({'error': 'Invalid file type'}), 400
        
        # Get farm state from request (optional)
        farm_state_str = request.form.get('farm_state', '{}')
        farm_state = json.loads(farm_state_str)
        logger.info(f"📋 [AUDIO] Farm state: {farm_state}")
        
        # Set defaults if not provided
        if not farm_state.get('location'):
            farm_state['location'] = 'Telangana'
        if not farm_state.get('water'):
            farm_state['water'] = 'Medium'
        if not farm_state.get('riskTolerance'):
            farm_state['riskTolerance'] = 'Medium'
        
        # Save uploaded audio file
        filename = secure_filename(audio_file.filename)
        input_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        logger.info(f"💾 [AUDIO] Saving audio to: {input_path}")
        audio_file.save(input_path)
        logger.info(f"✅ [AUDIO] Audio file saved successfully")
        
        # Step 1: Transcribe audio with Whisper
        logger.info("🎯 [WHISPER] Starting transcription...")
        logger.info(f"🎯 [WHISPER] Using model: {WHISPER_MODEL}")
        try:
            result = whisper_model.transcribe(input_path, language=None)
            transcribed_text = result['text']
            detected_language = result.get('language', 'unknown')
            logger.info(f"✅ [WHISPER] Transcription complete: '{transcribed_text}'")
            logger.info(f"🌍 [WHISPER] Detected language: {detected_language}")
        except Exception as e:
            logger.error(f"❌ [WHISPER] Transcription failed: {str(e)}")
            raise
        
        # Step 2: Process with KrishiMitra Agent
        logger.info("🤖 [AGENT] Processing with KrishiMitra agent...")
        try:
            agent_response = agent.process_query(
                user_query=transcribed_text,
                farm_state=farm_state,
                language=detected_language
            )
            explanation = agent_response.get('explanation', 'Unable to process request')
            logger.info(f"✅ [AGENT] Agent response: {explanation[:100]}...")
        except Exception as e:
            logger.error(f"❌ [AGENT] Agent processing failed: {str(e)}")
            raise
        
        # Step 3: Convert response to speech with gTTS
        logger.info("🔊 [TTS] Converting response to speech...")
        lang_map = {
            'te': 'te', 'hi': 'hi', 'en': 'en',
            'ta': 'ta', 'mr': 'mr', 'bn': 'bn',
        }
        tts_lang = lang_map.get(detected_language, 'en')
        logger.info(f"🔊 [TTS] Using language: {tts_lang}")
        
        output_filename = f"response_{os.path.splitext(filename)[0]}.mp3"
        output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
        
        try:
            tts = gTTS(text=explanation, lang=tts_lang, slow=False)
            tts.save(output_path)
            logger.info(f"✅ [TTS] Audio response saved: {output_path}")
        except Exception as e:
            logger.error(f"❌ [TTS] Text-to-speech failed: {str(e)}")
            raise
        
        # Clean up input file
        logger.info(f"🧹 [CLEANUP] Removing input file: {input_path}")
        os.remove(input_path)
        
        # Return both audio file and JSON metadata
        logger.info("📦 [RESPONSE] Preparing response data...")
        response_data = {
            'audio_file': output_filename,
            'transcription': transcribed_text,
            'language': detected_language,
            'intent': agent_response.get('intent'),
            'analysis': agent_response.get('analysis'),
            'recommendations': agent_response.get('recommendations'),
            'comparison': agent_response.get('comparison'),
            'explanation': explanation,
            'farm_state': agent_response.get('farm_state', farm_state)
        }
        
        # Store metadata for retrieval
        metadata_path = os.path.join(app.config['OUTPUT_FOLDER'], f"metadata_{os.path.splitext(filename)[0]}.json")
        logger.info(f"💾 [METADATA] Saving metadata to: {metadata_path}")
        with open(metadata_path, 'w', encoding='utf-8') as f:
            json.dump(response_data, f, ensure_ascii=False, indent=2)
        logger.info(f"✅ [METADATA] Metadata saved successfully")
        
        # Return the audio file
        logger.info(f"📤 [RESPONSE] Sending audio file: {output_path}")
        logger.info("=" * 50)
        return send_file(
            output_path,
            mimetype='audio/mpeg',
            as_attachment=True,
            download_name=output_filename
        )
    
    except Exception as e:
        logger.error("=" * 50)
        logger.error(f"❌ [ERROR] Exception in process_audio_agent: {str(e)}")
        logger.error(f"❌ [ERROR] Exception type: {type(e).__name__}")
        import traceback
        logger.error(f"❌ [ERROR] Traceback:\n{traceback.format_exc()}")
        logger.error("=" * 50)
        return jsonify({'error': str(e)}), 500

@app.route('/process-audio', methods=['POST'])
def process_audio():
    try:
        # Check if audio file is present
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio file provided'}), 400
        
        audio_file = request.files['audio']
        
        if audio_file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(audio_file.filename):
            return jsonify({'error': 'Invalid file type'}), 400
        
        # Save uploaded audio file
        filename = secure_filename(audio_file.filename)
        input_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        audio_file.save(input_path)
        logger.info(f"Audio file saved: {input_path}")
        
        # Step 1: Transcribe audio with Whisper
        logger.info("Transcribing audio...")
        result = whisper_model.transcribe(input_path, language=None)  # Auto-detect language
        transcribed_text = result['text']
        detected_language = result.get('language', 'unknown')
        logger.info(f"Transcription: {transcribed_text} (Language: {detected_language})")
        
        # Step 2: Send to GitHub Models API for response
        logger.info("Getting AI response...")
        
        # Farming assistant system prompt
        system_context = """You are an expert agricultural advisor helping farmers with their farming problems. 
You have deep knowledge of:
- Crop diseases and pest management
- Soil health and fertilization
- Irrigation and water management
- Crop selection and rotation
- Weather-related farming advice
- Organic and sustainable farming practices
- Government schemes and subsidies for farmers (especially Indian schemes)
- Market prices and selling strategies
- Livestock and animal husbandry
- Modern farming techniques and equipment

Provide practical, actionable advice that farmers can implement immediately.
Be empathetic and understanding of their challenges.
Keep responses concise but informative (2-3 sentences max for audio).
Always respond in the SAME language as the farmer's question."""

        # Call GitHub Models API
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {GITHUB_TOKEN}"
        }
        
        payload = {
            "messages": [
                {"role": "system", "content": system_context},
                {"role": "user", "content": f"Farmer's question (in {detected_language}): {transcribed_text}\n\nProvide your expert advice in {detected_language} language:"}
            ],
            "temperature": 0.7,
            "top_p": 1.0,
            "max_tokens": 500,
            "model": GITHUB_MODEL
        }
        
        api_response = requests.post(GITHUB_ENDPOINT, headers=headers, json=payload)
        api_response.raise_for_status()
        
        response_data = api_response.json()
        response_text = response_data['choices'][0]['message']['content']
        logger.info(f"AI response: {response_text}")
        
        # Step 3: Convert response to speech with gTTS
        logger.info("Converting response to speech...")
        # Map language codes for gTTS
        lang_map = {
            'te': 'te',  # Telugu
            'hi': 'hi',  # Hindi
            'en': 'en',  # English
            'ta': 'ta',  # Tamil
            'mr': 'mr',  # Marathi
            'bn': 'bn',  # Bengali
        }
        tts_lang = lang_map.get(detected_language, 'en')
        
        output_filename = f"response_{os.path.splitext(filename)[0]}.mp3"
        output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
        
        tts = gTTS(text=response_text, lang=tts_lang, slow=False)
        tts.save(output_path)
        logger.info(f"Audio response saved: {output_path}")
        
        # Clean up input file
        os.remove(input_path)
        
        # Return the audio file
        return send_file(
            output_path,
            mimetype='audio/mpeg',
            as_attachment=True,
            download_name=output_filename
        )
    
    except Exception as e:
        logger.error(f"Error processing audio: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/transcribe-only', methods=['POST'])
def transcribe_only():
    """Endpoint for testing transcription only"""
    try:
        if 'audio' not in request.files:
            return jsonify({'error': 'No audio file provided'}), 400
        
        audio_file = request.files['audio']
        
        if audio_file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        filename = secure_filename(audio_file.filename)
        input_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        audio_file.save(input_path)
        
        # Transcribe
        result = whisper_model.transcribe(input_path)
        transcribed_text = result['text']
        detected_language = result.get('language', 'unknown')
        
        # Clean up
        os.remove(input_path)
        
        return jsonify({
            'text': transcribed_text,
            'language': detected_language
        }), 200
    
    except Exception as e:
        logger.error(f"Error transcribing: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/get-metadata/<filename>', methods=['GET'])
def get_metadata(filename):
    """Get metadata for a processed audio file"""
    try:
        metadata_filename = f"metadata_{os.path.splitext(filename)[0]}.json"
        metadata_path = os.path.join(app.config['OUTPUT_FOLDER'], metadata_filename)
        
        if not os.path.exists(metadata_path):
            return jsonify({'error': 'Metadata not found'}), 404
        
        with open(metadata_path, 'r', encoding='utf-8') as f:
            metadata = json.load(f)
        
        return jsonify(metadata), 200
    
    except Exception as e:
        logger.error(f"Error retrieving metadata: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/query-agent', methods=['POST'])
def query_agent():
    """Direct text query to KrishiMitra agent with CSV dataset (no audio)"""
    try:
        # Use LangChain agent if available, otherwise fall back to simple agent
        agent = krishi_agent_langchain if krishi_agent_langchain else krishi_agent
        
        if not agent:
            return jsonify({'error': 'KrishiMitra agent not initialized'}), 500
        
        data = request.get_json()
        
        if not data or 'query' not in data:
            return jsonify({'error': 'No query provided'}), 400
        
        user_query = data['query']
        farm_state = data.get('farm_state', {})
        language = data.get('language', 'en')
        
        logger.info(f"📝 [QUERY] Received: {user_query}")
        logger.info(f"📍 [QUERY] Location: {farm_state.get('location')}")
        logger.info(f"🤖 [QUERY] Using agent: {'LangChain (with CSV)' if agent == krishi_agent_langchain else 'Simple'}")
        
        # Set defaults
        if not farm_state.get('location'):
            farm_state['location'] = 'Telangana'
        if not farm_state.get('water'):
            farm_state['water'] = 'Medium'
        if not farm_state.get('riskTolerance'):
            farm_state['riskTolerance'] = 'Medium'
        
        # Process with agent
        agent_response = agent.process_query(
            user_query=user_query,
            farm_state=farm_state,
            language=language
        )
        
        logger.info(f"✅ [QUERY] Response generated successfully")
        return jsonify(agent_response), 200
    
    except Exception as e:
        logger.error(f"❌ [QUERY] Error querying agent: {str(e)}")
        import traceback
        logger.error(f"❌ [QUERY] Traceback:\n{traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
