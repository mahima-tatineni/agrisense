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
GITHUB_MODEL = "deepseek/DeepSeek-V3-0324"

# Initialize Google Gemini API as fallback
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')

# Initialize Groq API as third fallback
GROQ_API_KEY = os.getenv('GROQ_API_KEY')

if not GITHUB_TOKEN:
    logger.warning("GITHUB_TOKEN not set. Will use Gemini or Groq API if available")
else:
    logger.info("GitHub Models API configured successfully")

if not GEMINI_API_KEY:
    logger.warning("GEMINI_API_KEY not set. Will use Groq API if available")
else:
    logger.info("Google Gemini API configured as fallback")

if not GROQ_API_KEY or GROQ_API_KEY == 'your_groq_api_key_here':
    logger.warning("GROQ_API_KEY not set. No third fallback available")
else:
    logger.info("Groq API configured as third fallback")

# Get RapidAPI key for weather
RAPIDAPI_KEY = os.getenv('RAPIDAPI_KEY')

def call_ai_api(system_context, user_message, temperature=0.7, max_tokens=500):
    """
    Call AI API with fallback logic: GitHub Models -> Google Gemini -> Groq
    Returns the AI response text or raises an exception
    """
    errors = []
    
    # Try GitHub Models first
    if GITHUB_TOKEN:
        try:
            logger.info("🤖 [AI] Attempting GitHub Models API...")
            headers = {
                "Content-Type": "application/json",
                "Authorization": f"Bearer {GITHUB_TOKEN}"
            }
            
            payload = {
                "messages": [
                    {"role": "system", "content": system_context},
                    {"role": "user", "content": user_message}
                ],
                "temperature": temperature,
                "top_p": 1.0,
                "max_tokens": max_tokens,
                "model": GITHUB_MODEL
            }
            
            response = requests.post(GITHUB_ENDPOINT, headers=headers, json=payload, timeout=30)
            response.raise_for_status()
            
            response_data = response.json()
            response_text = response_data['choices'][0]['message']['content']
            logger.info("✅ [AI] GitHub Models API successful")
            return response_text
            
        except Exception as e:
            error_msg = f"GitHub Models failed: {str(e)}"
            logger.warning(f"⚠️ [AI] {error_msg}")
            errors.append(error_msg)
    
    # Fallback to Google Gemini
    if GEMINI_API_KEY:
        try:
            logger.info("🤖 [AI] Falling back to Google Gemini API...")
            
            # Use official Google GenAI SDK
            from google import genai
            
            os.environ['GOOGLE_API_KEY'] = GEMINI_API_KEY
            client = genai.Client()
            
            # Combine system context and user message for Gemini
            combined_prompt = f"{system_context}\n\nUser: {user_message}\n\nAssistant:"
            
            response = client.models.generate_content(
                model="gemini-2.0-flash-exp",
                contents=combined_prompt
            )
            
            response_text = response.text
            logger.info("✅ [AI] Google Gemini API successful")
            return response_text
            
        except Exception as e:
            error_msg = f"Google Gemini failed: {str(e)}"
            logger.error(f"❌ [AI] {error_msg}")
            errors.append(error_msg)
    
    # Third fallback to Groq
    if GROQ_API_KEY and GROQ_API_KEY != 'your_groq_api_key_here':
        try:
            logger.info("🤖 [AI] Falling back to Groq API...")
            
            from groq import Groq
            
            client = Groq(api_key=GROQ_API_KEY)
            
            # Combine system context and user message
            messages = [
                {"role": "system", "content": system_context},
                {"role": "user", "content": user_message}
            ]
            
            chat_completion = client.chat.completions.create(
                messages=messages,
                model="llama-3.3-70b-versatile",
                temperature=temperature,
                max_tokens=max_tokens,
            )
            
            response_text = chat_completion.choices[0].message.content
            logger.info("✅ [AI] Groq API successful")
            return response_text
            
        except Exception as e:
            error_msg = f"Groq failed: {str(e)}"
            logger.error(f"❌ [AI] {error_msg}")
            errors.append(error_msg)
    
    # If all failed, raise an exception
    error_summary = " | ".join(errors) if errors else "No AI API configured"
    raise Exception(f"All AI APIs failed: {error_summary}")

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
        
        # Step 2: Send to AI API for response (with fallback)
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

        user_message = f"Farmer's question (in {detected_language}): {transcribed_text}\n\nProvide your expert advice in {detected_language} language:"
        
        try:
            response_text = call_ai_api(system_context, user_message)
            logger.info(f"AI response: {response_text}")
        except Exception as e:
            logger.error(f"❌ AI API error: {str(e)}")
            response_text = "I apologize, but I'm having trouble connecting to my knowledge base right now. Please try again in a moment."
        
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

# ============================================
# PLANT DISEASE DETECTION ENDPOINT
# ============================================

# Import PyTorch and model (lazy loading)
plant_model = None
plant_transform = None
PLANT_DEVICE = None

def load_plant_model():
    """Load the plant disease detection model"""
    global plant_model, plant_transform, PLANT_DEVICE
    
    if plant_model is not None:
        return
    
    try:
        import torch
        from torchvision import transforms
        from model import ResNet9
        
        logger.info("🌱 [PLANT] Loading plant disease detection model...")
        
        PLANT_DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info(f"🌱 [PLANT] Using device: {PLANT_DEVICE}")
        
        # Model configuration
        NUM_CLASSES = 5
        IN_CHANNELS = 3
        MODEL_PATH = "model.pth"
        
        # Load model
        plant_model = ResNet9(IN_CHANNELS, NUM_CLASSES)
        plant_model.load_state_dict(torch.load(MODEL_PATH, map_location=PLANT_DEVICE))
        plant_model.to(PLANT_DEVICE)
        plant_model.eval()
        
        # Image preprocessing
        plant_transform = transforms.Compose([
            transforms.Resize((256, 256)),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225]
            )
        ])
        
        logger.info("✅ [PLANT] Model loaded successfully")
        
    except Exception as e:
        logger.error(f"❌ [PLANT] Error loading model: {str(e)}")
        raise

@app.route('/predict', methods=['POST'])
def predict_plant_disease():
    """Predict plant disease from uploaded image"""
    try:
        logger.info("🌱 [PLANT] Received disease detection request")
        
        # Check if image is in request
        if 'image' not in request.files:
            logger.error("❌ [PLANT] No image provided")
            return jsonify({"error": "No image provided"}), 400
        
        file = request.files['image']
        
        if file.filename == '':
            logger.error("❌ [PLANT] Empty filename")
            return jsonify({"error": "No image selected"}), 400
        
        # Load model if not already loaded
        load_plant_model()
        
        # Process image
        from PIL import Image
        import torch
        import io
        
        try:
            image = Image.open(io.BytesIO(file.read())).convert("RGB")
            logger.info(f"🌱 [PLANT] Image loaded: {image.size}")
        except Exception as e:
            logger.error(f"❌ [PLANT] Invalid image: {str(e)}")
            return jsonify({"error": "Invalid image"}), 400
        
        # Transform and predict
        x = plant_transform(image).unsqueeze(0).to(PLANT_DEVICE)
        
        with torch.no_grad():
            logits = plant_model(x)
            probs = torch.softmax(logits, dim=1)
            confidence, pred = torch.max(probs, dim=1)
        
        # Class names
        CLASS_NAMES = [
            "Disease_A",
            "Disease_B",
            "Disease_C",
            "Disease_D",
            "Healthy"
        ]
        
        result = {
            "prediction": CLASS_NAMES[pred.item()],
            "confidence": round(confidence.item(), 4)
        }
        
        logger.info(f"✅ [PLANT] Prediction: {result['prediction']} ({result['confidence']*100:.1f}%)")
        return jsonify(result), 200
        
    except Exception as e:
        logger.error(f"❌ [PLANT] Error in prediction: {str(e)}")
        import traceback
        logger.error(f"❌ [PLANT] Traceback:\n{traceback.format_exc()}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
