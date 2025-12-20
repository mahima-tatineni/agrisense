import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { API_CONFIG } from '../config/api';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';
import { ChatMessage } from '../types';

const API_BASE_URL = API_CONFIG.BASE_URL;

export default function ChatScreen() {
  const router = useRouter();
  const { language, farmProfile } = useAppStore();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      text: `Hello! I'm your AgriSense AI assistant. How can I help you with your farm in ${farmProfile?.location.district}?`,
      isUser: false,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const suggestions = [
    'What crop should I plant?',
    'Water schedule for rice',
    'Pest control tips',
    'Weather forecast',
  ];

  useEffect(() => {
    console.log('🎬 [INIT] ChatScreen mounted');
    console.log('🌐 [INIT] API Base URL:', API_BASE_URL);
    console.log('👤 [INIT] Farm Profile:', farmProfile);
    console.log('🌍 [INIT] Language:', language);
    
    // Request audio permissions on mount
    (async () => {
      try {
        console.log('🎤 [INIT] Requesting audio permissions...');
        const { status } = await Audio.requestPermissionsAsync();
        console.log('🎤 [INIT] Audio permission status:', status);
        
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });
        console.log('✅ [INIT] Audio setup complete');
      } catch (error) {
        console.error('❌ [INIT] Error setting up audio:', error);
      }
    })();

    // Cleanup on unmount
    return () => {
      console.log('🧹 [CLEANUP] ChatScreen unmounting');
      if (recording) {
        recording.stopAndUnloadAsync().catch(console.error);
      }
      if (sound) {
        sound.unloadAsync().catch(console.error);
      }
    };
  }, []);

  const getCurrentSeason = () => {
    const month = new Date().getMonth() + 1;
    if (month >= 6 && month <= 10) return 'Kharif';
    if (month >= 11 || month <= 2) return 'Rabi';
    return 'Zaid';
  };

  const handleSend = async () => {
    if (!inputText.trim()) return;

    console.log('📤 [SEND] Starting to send message...');
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const query = inputText;
    setInputText('');
    setIsProcessing(true);

    const farmState = {
      location: `${farmProfile?.location.district}, ${farmProfile?.location.state}`,
      crop: farmProfile?.crops?.[0] || farmProfile?.currentCrop || 'None',
      water: farmProfile?.waterAvailability || 'Medium',
      riskTolerance: farmProfile?.riskTolerance || 'Medium',
      season: getCurrentSeason(),
    };

    console.log('📋 [SEND] Farm state:', farmState);
    console.log('🌐 [SEND] API URL:', `${API_BASE_URL}/query-agent`);

    try {
      // Send text query to backend
      console.log('🚀 [SEND] Sending request to backend...');
      const response = await fetch(`${API_BASE_URL}/query-agent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query,
          farm_state: farmState,
          language: language,
        }),
      });

      console.log('📥 [SEND] Response status:', response.status);

      if (!response.ok) {
        throw new Error(`Server responded with status: ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ [SEND] Response data:', data);
      const aiResponse = data.explanation || 'Unable to process your request.';

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);
      console.log('✅ [SEND] Message sent successfully');
    } catch (error) {
      console.error('❌ [SEND] Error sending message:', error);
      console.error('❌ [SEND] Error details:', JSON.stringify(error, null, 2));
      // Fallback to offline response
      console.log('🔄 [SEND] Using offline fallback response');
      const aiResponse = generateOfflineResponse(query);
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } finally {
      setIsProcessing(false);
      console.log('🏁 [SEND] Processing complete');
    }
  };

  const generateOfflineResponse = (query: string): string => {
    const lowerQuery = query.toLowerCase();
    const location = `${farmProfile?.location.district}, ${farmProfile?.location.state}`;

    if (lowerQuery.includes('crop') || lowerQuery.includes('plant')) {
      return `Based on your location in ${location}, I recommend considering Rice, Wheat, or Millets depending on the season. Rice is suitable for Kharif season with high water availability.`;
    } else if (lowerQuery.includes('water')) {
      return `For ${location}, ensure proper irrigation during dry spells. Rice requires 1200-1500mm water throughout its growth cycle. Consider drip irrigation for water efficiency.`;
    } else if (lowerQuery.includes('pest') || lowerQuery.includes('disease')) {
      return `Common pests in ${location} include stem borers and leaf folders. Use neem-based organic pesticides. Monitor your crops regularly and maintain field hygiene.`;
    } else if (lowerQuery.includes('weather')) {
      return `Current weather in ${location}: 28°C, partly cloudy. Expect moderate rainfall in the next 3 days. Plan your field activities accordingly.`;
    } else if (lowerQuery.includes('fertilizer')) {
      return `For ${location}, apply NPK fertilizers based on soil test results. Generally, use 120:60:40 kg/ha for rice. Apply in split doses for better efficiency.`;
    } else {
      return `I understand you're asking about "${query}". For ${location}, I recommend consulting with local agricultural experts for specific advice. You can also check the crop recommendations and simulator features in the app.`;
    }
  };

  const startRecording = async () => {
    try {
      console.log('🎤 [RECORD] Starting recording...');
      const { status } = await Audio.requestPermissionsAsync();
      console.log('🎤 [RECORD] Permission status:', status);
      
      if (status !== 'granted') {
        console.warn('⚠️ [RECORD] Microphone permission denied');
        Alert.alert(
          'Permission Required',
          'Please grant microphone permission to record audio.'
        );
        return;
      }

      console.log('🎤 [RECORD] Setting audio mode...');
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      console.log('🎤 [RECORD] Creating recording...');
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
      console.log('✅ [RECORD] Recording started successfully');
    } catch (error) {
      console.error('❌ [RECORD] Failed to start recording:', error);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopRecording = async () => {
    if (!recording) {
      console.warn('⚠️ [RECORD] No recording to stop');
      return;
    }

    try {
      console.log('🛑 [RECORD] Stopping recording...');
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      console.log('📁 [RECORD] Recording URI:', uri);
      setRecording(null);

      if (uri) {
        console.log('📤 [RECORD] Sending audio to backend...');
        await sendAudioToBackend(uri);
      } else {
        console.error('❌ [RECORD] No URI received from recording');
      }
    } catch (error) {
      console.error('❌ [RECORD] Failed to stop recording:', error);
      Alert.alert('Error', 'Failed to stop recording. Please try again.');
    }
  };

  const sendAudioToBackend = async (audioUri: string) => {
    setIsProcessing(true);
    console.log('🚀 [AUDIO] Starting audio upload...');

    try {
      // Create FormData
      const formData = new FormData();

      // Add audio file
      const audioFile = {
        uri: audioUri,
        type: 'audio/m4a',
        name: `recording_${Date.now()}.m4a`,
      } as any;
      formData.append('audio', audioFile);
      console.log('📎 [AUDIO] Audio file attached:', audioFile.name);

      // Add farm state
      const farmState = {
        location: `${farmProfile?.location.district}, ${farmProfile?.location.state}`,
        crop: farmProfile?.crops?.[0] || farmProfile?.currentCrop || 'None',
        water: farmProfile?.waterAvailability || 'Medium',
        riskTolerance: farmProfile?.riskTolerance || 'Medium',
        season: getCurrentSeason(),
      };
      formData.append('farm_state', JSON.stringify(farmState));
      console.log('📋 [AUDIO] Farm state:', farmState);
      console.log('🌐 [AUDIO] API URL:', `${API_BASE_URL}/process-audio-agent`);

      // Send to backend
      console.log('📤 [AUDIO] Uploading to backend...');
      const response = await fetch(`${API_BASE_URL}/process-audio-agent`, {
        method: 'POST',
        body: formData,
      });

      console.log('📥 [AUDIO] Response status:', response.status);
      console.log('📥 [AUDIO] Response headers:', JSON.stringify(Object.fromEntries(response.headers.entries())));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ [AUDIO] Server error response:', errorText);
        throw new Error(`Failed to process audio: ${response.status} - ${errorText}`);
      }

      // Get audio response as blob
      console.log('📦 [AUDIO] Receiving audio blob...');
      const audioBlob = await response.blob();
      console.log('📦 [AUDIO] Audio blob size:', audioBlob.size, 'bytes');

      // Get metadata from response headers or make separate request
      const contentDisposition = response.headers.get('content-disposition');
      const audioFilename =
        contentDisposition?.split('filename=')[1]?.replace(/"/g, '') ||
        'response.mp3';
      console.log('📄 [AUDIO] Audio filename:', audioFilename);

      // Fetch metadata
      console.log('📥 [AUDIO] Fetching metadata...');
      const metadataResponse = await fetch(
        `${API_BASE_URL}/get-metadata/${audioFilename}`
      );
      console.log('📥 [AUDIO] Metadata response status:', metadataResponse.status);
      
      const metadata = await metadataResponse.json();
      console.log('📋 [AUDIO] Metadata:', metadata);

      // Add user message (transcription)
      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        text: metadata.transcription || 'Voice message',
        isUser: true,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
      console.log('💬 [AUDIO] User message added:', metadata.transcription);

      // Add AI response message
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: metadata.explanation || 'Processing...',
        isUser: false,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);
      console.log('💬 [AUDIO] AI message added:', metadata.explanation);

      // Play audio response
      console.log('🔊 [AUDIO] Playing audio response...');
      await playAudioResponse(audioBlob);
      console.log('✅ [AUDIO] Audio processing complete');
    } catch (error) {
      console.error('❌ [AUDIO] Error processing audio:', error);
      console.error('❌ [AUDIO] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
      Alert.alert(
        'Error',
        `Failed to process audio: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again or use text input.`
      );
    } finally {
      setIsProcessing(false);
      console.log('🏁 [AUDIO] Processing complete');
    }
  };

  const playAudioResponse = async (audioBlob: Blob) => {
    try {
      console.log('🔊 [PLAY] Starting audio playback...');
      // Unload previous sound if exists
      if (sound) {
        console.log('🔊 [PLAY] Unloading previous sound...');
        await sound.unloadAsync();
      }

      // Convert blob to base64 for React Native
      console.log('🔊 [PLAY] Converting blob to base64...');
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Audio = reader.result as string;
        console.log('🔊 [PLAY] Base64 audio length:', base64Audio.length);

        console.log('🔊 [PLAY] Creating sound object...');
        const { sound: newSound } = await Audio.Sound.createAsync(
          { uri: base64Audio },
          { shouldPlay: true }
        );

        setSound(newSound);
        console.log('✅ [PLAY] Audio playback started');

        // Unload sound when finished
        newSound.setOnPlaybackStatusUpdate((status: any) => {
          if (status.isLoaded && status.didJustFinish) {
            console.log('🏁 [PLAY] Audio playback finished');
            newSound.unloadAsync();
            setSound(null);
          }
        });
      };
      reader.onerror = (error) => {
        console.error('❌ [PLAY] FileReader error:', error);
      };
    } catch (error) {
      console.error('❌ [PLAY] Error playing audio:', error);
      console.error('❌ [PLAY] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleSuggestion = (suggestion: string) => {
    setInputText(suggestion);
  };

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('chat_title', language)}</Text>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesContainer}
        onContentSizeChange={() =>
          scrollViewRef.current?.scrollToEnd({ animated: true })
        }
      >
        {messages.map((message) => (
          <Animated.View
            key={message.id}
            entering={FadeInUp.duration(300)}
            style={[
              styles.messageBubble,
              message.isUser ? styles.userBubble : styles.aiBubble,
            ]}
          >
            <Text
              style={[styles.messageText, message.isUser && styles.userText]}
            >
              {message.text}
            </Text>
          </Animated.View>
        ))}
      </ScrollView>

      <View style={styles.suggestionsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={styles.suggestionChip}
              onPress={() => handleSuggestion(suggestion)}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={inputText}
          onChangeText={setInputText}
          placeholder={
            isProcessing ? 'Processing...' : t('type_message', language)
          }
          placeholderTextColor={theme.colors.textSecondary}
          multiline
          editable={!isProcessing && !isRecording}
        />

        {/* Voice Recording Button */}
        <TouchableOpacity
          style={[
            styles.voiceButton,
            isRecording && styles.voiceButtonRecording,
          ]}
          onPress={toggleRecording}
          disabled={isProcessing}
        >
          {isRecording ? (
            <View style={styles.recordingIndicator} />
          ) : (
            <Text style={styles.voiceButtonText}>🎤</Text>
          )}
        </TouchableOpacity>

        {/* Send Button */}
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputText.trim() || isProcessing || isRecording) &&
              styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!inputText.trim() || isProcessing || isRecording}
        >
          {isProcessing ? (
            <ActivityIndicator color={theme.colors.white} size="small" />
          ) : (
            <Text style={styles.sendButtonText}>➤</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: theme.colors.primaryDark,
  },
  messagesContainer: {
    padding: theme.spacing.md,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.primary,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.white,
  },
  messageText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
  },
  userText: {
    color: theme.colors.white,
  },
  suggestionsContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.white,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  suggestionChip: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    marginRight: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  suggestionText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.white,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    alignItems: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    maxHeight: 100,
  },
  voiceButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: theme.spacing.sm,
  },
  voiceButtonRecording: {
    backgroundColor: theme.colors.error,
  },
  voiceButtonText: {
    fontSize: 20,
  },
  recordingIndicator: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.white,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: theme.spacing.sm,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    fontSize: 20,
    color: theme.colors.white,
  },
});
