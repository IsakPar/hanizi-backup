/**
 * Initial Onboarding Flow
 *
 * Manages the full flow:
 * 1. Welcome
 * 2. Name
 * 3. Experience (new/experienced)
 * 4. Account (if new) OR Placement flow (if experienced)
 */

import React, { useState, useCallback } from 'react';
import { WelcomeScreen } from './WelcomeScreen';
import { NameScreen } from './NameScreen';
import { ExperienceScreen } from './ExperienceScreen';
import { AccountScreen } from './AccountScreen';
import { LevelSelectorScreen } from './LevelSelectorScreen';
import { PlacementTestScreen, PlacementResult } from './PlacementTestScreen';
import { PlacementResultsScreen } from './PlacementResultsScreen';
import { useOnboarding } from '../../context/OnboardingContext';

interface InitialOnboardingProps {
  onComplete: (startLevel?: number, bootstrapLevels?: number[]) => void;
}

type OnboardingStep = 
  | 'welcome' 
  | 'name' 
  | 'experience'
  | 'account'  // For new learners
  | 'level_select'  // For experienced learners
  | 'placement_test'
  | 'placement_results';

export function InitialOnboarding({ onComplete }: InitialOnboardingProps) {
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [userName, setUserName] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [placementResult, setPlacementResult] = useState<PlacementResult | null>(null);
  
  const { completeInitialOnboarding, setStartLevel } = useOnboarding();

  // Welcome
  const handleWelcomeNext = () => setStep('name');

  // Name
  const handleNameNext = (name: string) => {
    setUserName(name);
    setStep('experience');
  };
  const handleNameBack = () => setStep('welcome');

  // Experience
  const handleNewLearner = () => setStep('account');
  const handleExperienced = () => setStep('level_select');
  const handleExperienceBack = () => setStep('name');

  // Account (for new learners)
  const handleAccountBack = () => setStep('experience');
  const handleAccountComplete = async () => {
    await completeInitialOnboarding(userName);
    onComplete(1, []);  // Start at HSK 1, no bootstrap
  };

  // Level select
  const handleLevelSelected = (level: number) => {
    setSelectedLevel(level);
    setStep('placement_test');
  };
  const handleLevelSelectBack = () => setStep('experience');

  // Placement test
  const handleTestComplete = (result: PlacementResult) => {
    setPlacementResult(result);
    setStep('placement_results');
  };
  const handleTestCancel = () => setStep('level_select');

  // Placement results
  const handleResultsContinue = async (startLevel: number, bootstrapLevels: number[]) => {
    await completeInitialOnboarding(userName);
    if (startLevel > 1) {
      setStartLevel(startLevel, bootstrapLevels);
    }
    onComplete(startLevel, bootstrapLevels);
  };
  const handleResultsRetry = () => setStep('placement_test');
  const handleTryLowerLevel = () => {
    setSelectedLevel(prev => Math.max(1, prev - 1));
    setStep('placement_test');
  };

  switch (step) {
    case 'welcome':
      return <WelcomeScreen onNext={handleWelcomeNext} />;
    
    case 'name':
      return <NameScreen onNext={handleNameNext} onBack={handleNameBack} />;
    
    case 'experience':
      return (
        <ExperienceScreen
          onNewLearner={handleNewLearner}
          onExperienced={handleExperienced}
          onBack={handleExperienceBack}
        />
      );
    
    case 'account':
      return (
        <AccountScreen
          userName={userName}
          onComplete={handleAccountComplete}
          onBack={handleAccountBack}
        />
      );
    
    case 'level_select':
      return (
        <LevelSelectorScreen
          onSelectLevel={handleLevelSelected}
          onBack={() => setStep('experience')}
        />
      );
    
    case 'placement_test':
      return (
        <PlacementTestScreen
          level={selectedLevel}
          onComplete={handleTestComplete}
          onCancel={handleTestCancel}
        />
      );
    
    case 'placement_results':
      return placementResult ? (
        <PlacementResultsScreen
          result={placementResult}
          onContinue={handleResultsContinue}
          onRetry={handleResultsRetry}
          onTryLowerLevel={handleTryLowerLevel}
        />
      ) : null;
  }
}
