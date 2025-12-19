import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';
import { ChatMessage } from '../types';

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
  const scrollViewRef = useRef<ScrollView>(null);

  const suggestions = [
    'What crop should I plant?',
    'Water schedule for rice',
    'Pest control tips',
    'Weather forecast',
  ];

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      text: inputText,
      isUser: true,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');

    // Simulate AI response (offline fallback)
    setTimeout(() => {
      const aiResponse = generateOfflineResponse(inputText);
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        isUser: false,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, aiMessage]);
      
      // Text-to-speech for AI response
      if (language !== 'en') {
        Speech.speak(aiResponse, { language: language === 'hi' ? 'hi-IN' : 'te-IN' });
      }
    }, 1000);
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

  const handleSuggestion = (suggestion: string) => {
    setInputText(suggestion);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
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
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message, index) => (
          <Animated.View
            key={message.id}
            entering={FadeInUp.duration(300)}
            style={[
              styles.messageBubble,
              message.isUser ? styles.userBubble : styles.aiBubble,
            ]}
          >
            <Text style={[styles.messageText, message.isUser && styles.userText]}>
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
          placeholder={t('type_message', language)}
          placeholderTextColor={theme.colors.textSecondary}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim()}
        >
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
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
