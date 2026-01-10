/**
 * Usage Gate Hook
 *
 * Easy way to check if user can use a premium feature
 * and show the paywall if not
 */

import { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

type FeatureType = 'aiTutor' | 'stories';

interface UseUsageGateResult {
  canUse: boolean;
  remaining: number;
  limit: number;
  isPremium: boolean;
  isAtLimit: boolean;
  resetsAt: string | null;
  
  // Check and consume usage (returns true if allowed)
  checkAndUse: () => Promise<boolean>;
  
  // Just check without consuming
  checkAvailability: () => boolean;
  
  // Modal state
  showLimitModal: boolean;
  setShowLimitModal: (show: boolean) => void;
}

/**
 * Hook to gate premium features with usage limits
 *
 * @example
 * ```tsx
 * function AITutorScreen() {
 *   const { checkAndUse, showLimitModal, setShowLimitModal } = useUsageGate('aiTutor');
 *
 *   const handleGenerateLesson = async () => {
 *     const allowed = await checkAndUse();
 *     if (allowed) {
 *       // Generate the lesson
 *     }
 *     // If not allowed, modal is automatically shown
 *   };
 *
 *   return (
 *     <>
 *       <Button onPress={handleGenerateLesson}>Generate Lesson</Button>
 *       <UsageLimitModal
 *         visible={showLimitModal}
 *         onClose={() => setShowLimitModal(false)}
 *         onUpgrade={handleUpgrade}
 *         type="aiTutor"
 *       />
 *     </>
 *   );
 * }
 * ```
 */
export function useUsageGate(feature: FeatureType): UseUsageGateResult {
  const { usageStatus, useAiTutor, useStory } = useAuth();
  const [showLimitModal, setShowLimitModal] = useState(false);

  const usageData = feature === 'aiTutor' ? usageStatus?.aiTutor : usageStatus?.stories;

  const canUse = usageData?.canUse ?? true;
  const remaining = usageData?.remaining ?? 5;
  const limit = usageData?.limit ?? 5;
  const isPremium = usageStatus?.isPremium ?? false;
  const isAtLimit = remaining === 0;
  const resetsAt = usageData?.resetsAt ?? null;

  const checkAvailability = useCallback((): boolean => {
    return canUse;
  }, [canUse]);

  const checkAndUse = useCallback(async (): Promise<boolean> => {
    // If already at limit, show modal
    if (!canUse) {
      setShowLimitModal(true);
      return false;
    }

    // Try to consume usage
    const allowed = feature === 'aiTutor' 
      ? await useAiTutor() 
      : await useStory();

    if (!allowed) {
      setShowLimitModal(true);
      return false;
    }

    return true;
  }, [canUse, feature, useAiTutor, useStory]);

  return {
    canUse,
    remaining,
    limit,
    isPremium,
    isAtLimit,
    resetsAt,
    checkAndUse,
    checkAvailability,
    showLimitModal,
    setShowLimitModal,
  };
}
