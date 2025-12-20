import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Dimensions, ImageBackground, Animated as RNAnimated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    FadeIn,
    FadeInDown,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming
} from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { useAppStore } from '../store/appStore';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const language = useAppStore((state) => state.language);
  
  // Multi-language content
  const languages = [
    { 
      welcome: 'Welcome to',
      name: 'AgriSense',
      tagline: 'Smart farming solutions powered by AI',
      button: 'Get Started'
    },
    { 
      welcome: 'స్వాగతం',
      name: 'అగ్రిసెన్స్',
      tagline: 'AI ద్వారా అందించబడే స్మార్ట్ వ్యవసాయ పరిష్కారాలు',
      button: 'ప్రారంభించండి'
    },
    { 
      welcome: 'स्वागत है',
      name: 'एग्रीसेंस',
      tagline: 'AI द्वारा संचालित स्मार्ट खेती समाधान',
      button: 'शुरू करें'
    }
  ];

  // Language cycling state
  const [currentLangIndex, setCurrentLangIndex] = useState(0);
  const [fadeAnim] = useState(new RNAnimated.Value(1));
  
  // Floating animation for content
  const floatValue = useSharedValue(0);
  
  useEffect(() => {
    // Cycle through languages
    const languageInterval = setInterval(() => {
      // Fade out
      RNAnimated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => {
        // Change language
        setCurrentLangIndex((prev) => (prev + 1) % languages.length);
        // Fade in
        RNAnimated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      });
    }, 3000); // Change every 3 seconds

    return () => clearInterval(languageInterval);
  }, []);
  
  useEffect(() => {
    floatValue.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000 }),
        withTiming(0, { duration: 2000 })
      ),
      -1,
      false
    );
  }, []);

  const floatingStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: interpolate(floatValue.value, [0, 1], [0, -10]),
        },
      ],
    };
  });

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      <ImageBackground
        source={require('../../landing.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.overlay} />
        
        <Animated.View entering={FadeIn.duration(1000)} style={styles.content}>
          <View style={styles.spacer} />

          <Animated.View entering={FadeInDown.delay(600).duration(800)} style={styles.bottomSection}>
            <RNAnimated.View style={[styles.textSection, { opacity: fadeAnim }]}>
              <View style={styles.titleContainer}>
                <Text style={styles.welcomeText}>{languages[currentLangIndex].welcome} </Text>
                <Text style={styles.title}>{languages[currentLangIndex].name}</Text>
              </View>

              <View style={styles.taglineContainer}>
                <Text style={styles.tagline}>{languages[currentLangIndex].tagline}</Text>
              </View>
            </RNAnimated.View>

            <TouchableOpacity
              style={styles.button}
              onPress={() => router.push('/language')}
              activeOpacity={0.8}
            >
              <RNAnimated.Text style={[styles.buttonText, { opacity: fadeAnim }]}>
                {languages[currentLangIndex].button}
              </RNAnimated.Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </ImageBackground>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: width,
    height: height,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.overlay,
  },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: theme.spacing.xl,
    paddingBottom: 60,
  },
  spacer: {
    flex: 1,
  },
  bottomSection: {
    width: '100%',
    gap: theme.spacing.xl,
  },
  textSection: {
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingLeft: theme.spacing.xs,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    minHeight: 36,
  },
  welcomeText: {
    fontSize: theme.fontSize.xl + 4,
    fontWeight: '400',
    color: theme.colors.white,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: theme.fontSize.xl + 4,
    fontWeight: '300',
    fontStyle: 'italic',
    color: theme.colors.white,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    letterSpacing: 1,
  },

  taglineContainer: {
    minHeight: 50,
    justifyContent: 'center',
  },
  tagline: {
    fontSize: theme.fontSize.md,
    fontStyle: 'italic',
    color: theme.colors.white,
    textAlign: 'left',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
    opacity: 0.9,
    lineHeight: 22,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md + 4,
    paddingHorizontal: theme.spacing.xl,
    borderRadius: theme.borderRadius.xl,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  buttonText: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    color: theme.colors.white,
  },
});
