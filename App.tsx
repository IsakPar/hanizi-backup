/**
 * HanziMaster - Premium Chinese Learning App
 *
 * Combines Apple's premium feel with traditional Chinese elements.
 * Features progressive onboarding and freemium model.
 */

import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { BookOpen, GraduationCap, Sparkles, Headphones, User } from 'lucide-react-native';

import VocabularyScreen from './src/screens/VocabularyScreen';
import LearnScreen from './src/screens/LearnScreen';
import AITutorScreen from './src/screens/AITutorScreen';
import StoriesScreen from './src/screens/StoriesScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import LessonScreen from './src/screens/LessonScreen';
import { InitialOnboarding } from './src/screens/onboarding';
import { GenerationOverlay } from './src/components/ai-tutor/GenerationOverlay';
import { MetricsProvider } from './src/context/MetricsContext';
import { LessonProvider } from './src/context/LessonContext';
import { AITutorProvider, useAITutor } from './src/context/AITutorContext';
import { useAITutorTracking } from './src/hooks/useAITutorTracking';
import { LessonRenderer } from './src/components/lesson/LessonRenderer';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { OnboardingProvider, useOnboarding } from './src/context/OnboardingContext';
import { AnnouncementsProvider } from './src/context/AnnouncementsContext';
import { initCrashReporting } from './src/services/crash-reporting';
import { colors, shadows } from './src/theme';

// Initialize crash reporting early
initCrashReporting();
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

/**
 * Main App Content
 * Handles navigation and modals after auth/onboarding
 */
function AppContent() {
  const [showPractice, setShowPractice] = useState(false);
  const [practiceParams, setPracticeParams] = useState<PracticeParams | null>(null);
  const [showLesson, setShowLesson] = useState(false);
  const [lessonParams, setLessonParams] = useState<LessonParams | null>(null);
  const [showAIGeneration, setShowAIGeneration] = useState(false);
  const [showAILesson, setShowAILesson] = useState(false);
  
  // AI Tutor context and tracking
  const { compiledLesson, markLessonCompleted, resetLesson } = useAITutor();
  const { startLesson, completeLesson } = useAITutorTracking();
  
  // Callback to resume AI Tutor onboarding after generation demo
  const [aiTutorOnboardingResume, setAiTutorOnboardingResume] = useState<(() => void) | null>(null);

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

  // AI Generation modal handlers
  const handleOpenAIGeneration = () => {
    setShowAIGeneration(true);
  };

  const handleLeaveAIGeneration = () => {
    setShowAIGeneration(false);
    // Resume onboarding if we have a callback (from onboarding demo)
    if (aiTutorOnboardingResume) {
      // Small delay to let modal close animation complete
      setTimeout(() => {
        aiTutorOnboardingResume();
        setAiTutorOnboardingResume(null);
      }, 300);
    }
  };

  const handleAIGenerationComplete = () => {
    console.log('[App] AI Generation complete - lesson ready!');
    setShowAIGeneration(false);
    // Resume onboarding if we have a callback
    if (aiTutorOnboardingResume) {
      setTimeout(() => {
        aiTutorOnboardingResume();
        setAiTutorOnboardingResume(null);
      }, 300);
    }
  };

  const handleOpenAILesson = (lessonId: string) => {
    console.log('[App] Opening AI lesson:', lessonId);
    if (compiledLesson) {
      startLesson(); // Start tracking
      setShowAILesson(true);
    }
  };

  const handleCloseAILesson = () => {
    // Get tracking stats
    const stats = completeLesson();
    
    // Update AI Tutor metrics
    markLessonCompleted(stats.accuracy, stats.totalDurationMs);
    
    setShowAILesson(false);
  };

  const handleExitAILesson = () => {
    // Exit without completing (user quit early)
    resetLesson();
    setShowAILesson(false);
  };
  
  // Register the onboarding resume callback from AITutorScreen
  const handleRegisterOnboardingResume = (resumeFn: () => void) => {
    setAiTutorOnboardingResume(() => resumeFn);
  };

  return (
    <>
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
            options={{
              tabBarIcon: ({ focused, color }) => (
                <TabBarIcon focused={focused} Icon={Sparkles} color={color} />
              ),
            }}
          >
            {() => (
              <AITutorScreen 
                onStartGeneration={handleOpenAIGeneration}
                onOpenLesson={handleOpenAILesson}
                onRegisterOnboardingResume={handleRegisterOnboardingResume}
              />
            )}
          </Tab.Screen>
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

      {/* AI Generation Modal */}
      <Modal
        visible={showAIGeneration}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        <GenerationOverlay
          onLeave={handleLeaveAIGeneration}
          onComplete={handleAIGenerationComplete}
        />
      </Modal>

      {/* AI Tutor Lesson Modal */}
      <Modal
        visible={showAILesson}
        animationType="slide"
        presentationStyle="fullScreen"
      >
        {compiledLesson && (
          <LessonRenderer
            lesson={compiledLesson}
            onExit={handleExitAILesson}
            onComplete={handleCloseAILesson}
          />
        )}
      </Modal>
    </>
  );
}

/**
 * App Shell
 * Handles loading, onboarding, and auth state
 */
function AppShell() {
  const { isLoading: authLoading } = useAuth();
  const { state: onboardingState, isLoading: onboardingLoading } = useOnboarding();
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  // Show loading while checking state
  if (authLoading || onboardingLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.vermilion} />
      </View>
    );
  }

  // Show onboarding if not complete
  if (!onboardingState.initialComplete && !onboardingComplete) {
    return (
      <InitialOnboarding
        onComplete={() => setOnboardingComplete(true)}
      />
    );
  }

  // Show main app (with announcements enabled after onboarding)
  return (
    <AnnouncementsProvider initialDelay={1500}>
      <AppContent />
    </AnnouncementsProvider>
  );
}

/**
 * Root App Component
 * Wraps everything with providers
 */
export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <OnboardingProvider>
          <MetricsProvider>
            <LessonProvider>
              <AITutorProvider>
                <AppShell />
              </AITutorProvider>
            </LessonProvider>
          </MetricsProvider>
        </OnboardingProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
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
