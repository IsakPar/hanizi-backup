/**
 * HanziMaster Mock - Premium Chinese-Inspired Design
 *
 * This is a design mockup showcasing the refined aesthetic
 * combining Apple's premium feel with traditional Chinese elements.
 */

import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet, Modal } from 'react-native';
import { BookOpen, GraduationCap, Sparkles, Headphones, User } from 'lucide-react-native';

import VocabularyScreen from './src/screens/VocabularyScreen';
import LearnScreen from './src/screens/LearnScreen';
import AITutorScreen from './src/screens/AITutorScreen';
import StoriesScreen from './src/screens/StoriesScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import LessonScreen from './src/screens/LessonScreen';
import { MetricsProvider } from './src/context/MetricsContext';
import { LessonProvider } from './src/context/LessonContext';
import { colors, shadows } from './src/theme';
import type { QueueMode } from './src/hooks/usePracticeQueue';
import type { PracticeType } from './src/screens/PracticeScreen';

const Tab = createBottomTabNavigator();

function TabBarIcon({ focused, Icon, color }: { focused: boolean; Icon: any; color: string }) {
  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerActive]}>
      <Icon size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
      {focused && <View style={styles.activeIndicator} />}
    </View>
  );
}

// Practice params type
interface PracticeParams {
  mode: string;
  queueMode: QueueMode;
  type: PracticeType;
  hskLevel: number;
}

// Lesson params type
interface LessonParams {
  lessonId: string;
  hskLevel: number;
}

export default function App() {
  const [showPractice, setShowPractice] = useState(false);
  const [practiceParams, setPracticeParams] = useState<PracticeParams | null>(null);
  const [showLesson, setShowLesson] = useState(false);
  const [lessonParams, setLessonParams] = useState<LessonParams | null>(null);

  const handleStartPractice = (params: PracticeParams) => {
    setPracticeParams(params);
    setShowPractice(true);
  };

  const handleClosePractice = () => {
    setShowPractice(false);
    setPracticeParams(null);
  };

  const handleStartLesson = (params: LessonParams) => {
    setLessonParams(params);
    setShowLesson(true);
  };

  const handleCloseLesson = () => {
    setShowLesson(false);
    setLessonParams(null);
  };

  return (
    <SafeAreaProvider>
      <MetricsProvider>
        <LessonProvider>
          <NavigationContainer>
            <Tab.Navigator
              screenOptions={{
                headerShown: false,
                tabBarStyle: styles.tabBar,
                tabBarActiveTintColor: colors.vermilion,
                tabBarInactiveTintColor: colors.textTertiary,
                tabBarLabelStyle: styles.tabLabel,
                tabBarItemStyle: styles.tabItem,
              }}
            >
              <Tab.Screen
                name="Vocabulary"
                options={{
                  tabBarIcon: ({ focused, color }) => (
                    <TabBarIcon focused={focused} Icon={BookOpen} color={color} />
                  ),
                }}
              >
                {() => <VocabularyScreen onStartPractice={handleStartPractice} />}
              </Tab.Screen>
              <Tab.Screen
                name="Learn"
                options={{
                  tabBarIcon: ({ focused, color }) => (
                    <TabBarIcon focused={focused} Icon={GraduationCap} color={color} />
                  ),
                }}
              >
                {() => <LearnScreen onStartLesson={handleStartLesson} />}
              </Tab.Screen>
            <Tab.Screen
                name="Tutor"
                component={AITutorScreen}
                options={{
                  tabBarIcon: ({ focused, color }) => (
                    <TabBarIcon focused={focused} Icon={Sparkles} color={color} />
                  ),
                }}
              />
              <Tab.Screen
                name="Stories"
                component={StoriesScreen}
                options={{
                  tabBarIcon: ({ focused, color }) => (
                    <TabBarIcon focused={focused} Icon={Headphones} color={color} />
                  ),
                }}
              />
              <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                  tabBarIcon: ({ focused, color }) => (
                    <TabBarIcon focused={focused} Icon={User} color={color} />
                  ),
                }}
              />
            </Tab.Navigator>
          </NavigationContainer>

          {/* Practice Modal */}
          <Modal
            visible={showPractice}
            animationType="slide"
            presentationStyle="fullScreen"
          >
            {practiceParams && (
              <PracticeScreen
                mode={practiceParams.mode}
                queueMode={practiceParams.queueMode}
                type={practiceParams.type}
                hskLevel={practiceParams.hskLevel}
                onClose={handleClosePractice}
              />
            )}
          </Modal>

          {/* Lesson Modal */}
          <Modal
            visible={showLesson}
            animationType="slide"
            presentationStyle="fullScreen"
          >
            {lessonParams && (
              <LessonScreen
                lessonId={lessonParams.lessonId}
                hskLevel={lessonParams.hskLevel}
                onExit={handleCloseLesson}
              />
            )}
          </Modal>
        </LessonProvider>
      </MetricsProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    height: 88,
    paddingTop: 8,
    paddingBottom: 28,
    ...shadows.sm,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  tabItem: {
    paddingTop: 4,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 32,
  },
  iconContainerActive: {
    // Active state styling
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.vermilion,
  },
});
