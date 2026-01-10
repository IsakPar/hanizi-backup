/**
 * RevenueCat Configuration
 * 
 * Product and entitlement identifiers
 */

// RevenueCat API Keys (configure in RevenueCat dashboard)
export const REVENUECAT_API_KEY = {
  ios: 'appl_YOUR_IOS_KEY',      // TODO: Replace with real key
  android: 'goog_YOUR_ANDROID_KEY', // TODO: Replace with real key
};

// Entitlement identifiers (configured in RevenueCat)
export const ENTITLEMENTS = {
  MASTER: 'master', // Premium access
} as const;

// Product identifiers
export const PRODUCTS = {
  MASTER_MONTHLY: 'hanzi_master_monthly',
  MASTER_YEARLY: 'hanzi_master_yearly',
} as const;

// Pricing display (for UI - actual prices come from stores)
export const PRICING = {
  [PRODUCTS.MASTER_MONTHLY]: {
    price: '$14.99',
    period: 'month',
    description: 'Billed monthly',
  },
  [PRODUCTS.MASTER_YEARLY]: {
    price: '$99.99',
    period: 'year',
    description: 'Save 44% • $8.33/month',
    savings: '44%',
  },
} as const;

// Features included in Master tier
export const MASTER_FEATURES = [
  {
    icon: '🎓',
    title: 'Unlimited AI Tutor',
    description: 'Personalized lessons anytime',
  },
  {
    icon: '📖',
    title: 'Unlimited Stories',
    description: 'Immersive reading practice',
  },
  {
    icon: '☁️',
    title: 'Cloud Sync',
    description: 'Progress saved across devices',
  },
  {
    icon: '🎯',
    title: 'Advanced Analytics',
    description: 'Deep insights into your learning',
  },
  {
    icon: '⚡',
    title: 'Priority Support',
    description: 'Fast help when you need it',
  },
] as const;
