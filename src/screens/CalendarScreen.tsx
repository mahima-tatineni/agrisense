import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { theme } from '../constants/theme';
import { t } from '../i18n/translations';
import { useAppStore } from '../store/appStore';
import { CalendarEvent } from '../types';

export default function CalendarScreen() {
  const router = useRouter();
  const { language, farmProfile } = useAppStore();
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  useEffect(() => {
    loadCalendarEvents();
  }, []);

  const loadCalendarEvents = () => {
    const today = new Date();
    const sampleEvents: CalendarEvent[] = [
      {
        id: '1',
        date: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        activity: 'Apply Fertilizer',
        description: 'Apply NPK fertilizer (50 kg/ha) during tillering stage',
        completed: false,
      },
      {
        id: '2',
        date: new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        activity: 'Irrigation',
        description: 'Water the field - 400mm required',
        completed: false,
      },
      {
        id: '3',
        date: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        activity: 'Pest Inspection',
        description: 'Check for stem borers and leaf folders',
        completed: false,
      },
      {
        id: '4',
        date: new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(),
        activity: 'Weeding',
        description: 'Manual or chemical weeding required',
        completed: false,
      },
      {
        id: '5',
        date: new Date(today.getTime() + 15 * 24 * 60 * 60 * 1000).toISOString(),
        activity: 'Apply Pesticide',
        description: 'Neem-based organic pesticide application',
        completed: false,
      },
    ];

    setEvents(sampleEvents);
  };

  const toggleComplete = (id: string) => {
    setEvents((prev) =>
      prev.map((event) =>
        event.id === id ? { ...event, completed: !event.completed } : event
      )
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    if (diffDays < 7) return `In ${diffDays} days`;

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <LinearGradient
      colors={['#fbfff6ff', '#dbffb5ff', '#72ae3eff']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.header}>{t('calendar_title', language)}</Text>
        <Text style={styles.location}>
          📍 {farmProfile?.location.district}, {farmProfile?.location.state}
        </Text>

        <Text style={styles.sectionTitle}>{t('upcoming_activities', language)}</Text>

        {events.map((event, index) => (
          <Animated.View
            key={event.id}
            entering={FadeInDown.delay(index * 100).duration(400)}
            style={[styles.eventCard, event.completed && styles.eventCardCompleted]}
          >
            <View style={styles.eventHeader}>
              <View style={styles.dateBox}>
                <Text style={styles.dateText}>{formatDate(event.date)}</Text>
              </View>
              <TouchableOpacity
                style={[styles.checkbox, event.completed && styles.checkboxChecked]}
                onPress={() => toggleComplete(event.id)}
              >
                {event.completed && <Text style={styles.checkmark}>✓</Text>}
              </TouchableOpacity>
            </View>

            <Text style={[styles.activityTitle, event.completed && styles.activityTitleCompleted]}>
              {event.activity}
            </Text>
            <Text style={styles.activityDescription}>{event.description}</Text>
          </Animated.View>
        ))}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: theme.spacing.md,
    paddingTop: 60,
  },
  backButton: {
    marginBottom: theme.spacing.md,
  },
  backText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textLight,
  },
  header: {
    fontSize: theme.fontSize.xxl,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  location: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textLight,
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  eventCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventCardCompleted: {
    opacity: 0.6,
    backgroundColor: '#F5F5F5',
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  dateBox: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },
  dateText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: theme.colors.text,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  checkmark: {
    color: theme.colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  activityTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  activityTitleCompleted: {
    textDecorationLine: 'line-through',
    color: theme.colors.textSecondary,
  },
  activityDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
});
