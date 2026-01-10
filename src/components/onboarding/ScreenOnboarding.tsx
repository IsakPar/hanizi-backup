/**
 * Screen Onboarding
 *
 * Orchestrates the contextual onboarding flow for a screen
 * Manages steps, measurements, and interactions
 */

import React, { useState, useCallback, useEffect, useImperativeHandle, forwardRef } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { SpotlightOverlay, type SpotlightRect } from './SpotlightOverlay';
import { OnboardingTooltip } from './OnboardingTooltip';
import { OnboardingControls } from './OnboardingControls';
import { useOnboarding } from '../../context/OnboardingContext';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon?: string;
  // Function to get the target element's position
  getTarget: () => SpotlightRect | null;
  // Optional action to perform when step is shown (e.g., scroll to element)
  onShow?: () => void;
  // Optional interactive action (e.g., simulate tap)
  interactiveAction?: () => void;
  // Custom continue label
  continueLabel?: string;
  // Pause onboarding after this step's action (for modal demos)
  pauseAfterAction?: boolean;
}

export interface ScreenOnboardingRef {
  resume: () => void;
  pause: () => void;
  getCurrentStep: () => number;
}

interface ScreenOnboardingProps {
  screenName: 'vocabulary' | 'lessons' | 'aiTutor' | 'stories' | 'profile';
  steps: OnboardingStep[];
  scrollViewRef?: React.RefObject<ScrollView | null>;
  onComplete?: () => void;
  // External pause control (for modal demos)
  paused?: boolean;
}

export const ScreenOnboarding = forwardRef<ScreenOnboardingRef, ScreenOnboardingProps>(
  function ScreenOnboarding({
    screenName,
    steps,
    scrollViewRef,
    onComplete,
    paused: externalPaused = false,
  }, ref) {
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);
    const [isVisible, setIsVisible] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    
    const { markScreenSeen, completeScreenStep } = useOnboarding();

    const currentStep = steps[currentStepIndex];
    const isLastStep = currentStepIndex === steps.length - 1;
    const canGoBack = currentStepIndex > 0;
    
    // Combine internal and external pause states
    const effectivePaused = isPaused || externalPaused;

    // Expose imperative methods
    useImperativeHandle(ref, () => ({
      resume: () => {
        setIsPaused(false);
        // After resuming, move to next step if we were paused
        if (isPaused && !isLastStep) {
          setCurrentStepIndex(prev => prev + 1);
        }
      },
      pause: () => {
        setIsPaused(true);
      },
      getCurrentStep: () => currentStepIndex,
    }), [isPaused, isLastStep, currentStepIndex]);

    // Measure and show current step
    useEffect(() => {
      if (!currentStep || effectivePaused) return;

      // Small delay to allow layout
      const timer = setTimeout(() => {
        // Get target position
        const rect = currentStep.getTarget();
        setTargetRect(rect);

        // Execute onShow action if provided
        if (currentStep.onShow) {
          currentStep.onShow();
        }
      }, 100);

      return () => clearTimeout(timer);
    }, [currentStepIndex, currentStep, effectivePaused]);

    const handleContinue = useCallback(async () => {
      // Execute interactive action if provided
      if (currentStep?.interactiveAction) {
        currentStep.interactiveAction();
        
        // If this step should pause after action (e.g., for modal demo)
        if (currentStep.pauseAfterAction) {
          setIsPaused(true);
          await completeScreenStep(screenName);
          return; // Don't advance - wait for resume() call
        }
        
        // Small delay to show the action
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Track step completion
      await completeScreenStep(screenName);

      if (isLastStep) {
        // Mark screen as seen and exit
        await markScreenSeen(screenName);
        setIsVisible(false);
        onComplete?.();
      } else {
        // Go to next step
        setCurrentStepIndex(prev => prev + 1);
      }
    }, [currentStep, isLastStep, screenName, markScreenSeen, completeScreenStep, onComplete]);

    const handleBack = useCallback(() => {
      if (canGoBack) {
        setCurrentStepIndex(prev => prev - 1);
      }
    }, [canGoBack]);

    const handleSkip = useCallback(async () => {
      // Mark screen as seen and exit
      await markScreenSeen(screenName);
      setIsVisible(false);
      onComplete?.();
    }, [screenName, markScreenSeen, onComplete]);

    if (!isVisible || !currentStep || effectivePaused) {
      return null;
    }

  return (
    <View style={styles.container} pointerEvents="box-none">
      {/* Spotlight Overlay */}
      <SpotlightOverlay
        target={targetRect}
        visible={isVisible}
        onOverlayPress={handleContinue}
      />

      {/* Tooltip */}
      <OnboardingTooltip
        title={currentStep.title}
        description={currentStep.description}
        icon={currentStep.icon}
        target={targetRect}
        step={currentStepIndex + 1}
        totalSteps={steps.length}
      />

      {/* Controls */}
      <OnboardingControls
        onBack={handleBack}
        onContinue={handleContinue}
        onSkip={handleSkip}
        canGoBack={canGoBack}
        isLastStep={isLastStep}
        continueLabel={currentStep.continueLabel}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
});
