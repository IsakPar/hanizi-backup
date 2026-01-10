/**
 * Purchases Service
 * 
 * RevenueCat SDK integration for in-app purchases
 */

import Purchases, {
  PurchasesPackage,
  CustomerInfo,
  PurchasesOffering,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';
import { REVENUECAT_API_KEY, ENTITLEMENTS, PRODUCTS } from './config';

// Track initialization
let isConfigured = false;

/**
 * Initialize RevenueCat
 * Call this on app startup
 */
export async function initPurchases(userId?: string): Promise<void> {
  if (isConfigured) return;
  
  try {
    const apiKey = Platform.OS === 'ios' 
      ? REVENUECAT_API_KEY.ios 
      : REVENUECAT_API_KEY.android;
    
    // Enable debug logs in development
    if (__DEV__) {
      Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    }
    
    // Configure with optional user ID
    if (userId) {
      await Purchases.configure({ apiKey, appUserID: userId });
    } else {
      await Purchases.configure({ apiKey });
    }
    
    isConfigured = true;
    console.log('[Purchases] Configured successfully');
  } catch (error) {
    console.error('[Purchases] Configuration failed:', error);
    throw error;
  }
}

/**
 * Identify user (after login/signup)
 * Links RevenueCat user to our user ID
 */
export async function identifyUser(userId: string): Promise<CustomerInfo> {
  try {
    const { customerInfo } = await Purchases.logIn(userId);
    console.log('[Purchases] User identified:', userId);
    return customerInfo;
  } catch (error) {
    console.error('[Purchases] Identify failed:', error);
    throw error;
  }
}

/**
 * Logout (for user sign out)
 */
export async function logoutPurchases(): Promise<void> {
  try {
    await Purchases.logOut();
    console.log('[Purchases] Logged out');
  } catch (error) {
    console.error('[Purchases] Logout failed:', error);
  }
}

/**
 * Get available offerings (products)
 */
export async function getOfferings(): Promise<PurchasesOffering | null> {
  try {
    const offerings = await Purchases.getOfferings();
    
    if (offerings.current) {
      console.log('[Purchases] Current offering:', offerings.current.identifier);
      return offerings.current;
    }
    
    return null;
  } catch (error) {
    console.error('[Purchases] Get offerings failed:', error);
    return null;
  }
}

/**
 * Get available packages for purchase
 */
export async function getPackages(): Promise<PurchasesPackage[]> {
  const offering = await getOfferings();
  return offering?.availablePackages ?? [];
}

/**
 * Purchase a package
 */
export async function purchasePackage(pkg: PurchasesPackage): Promise<{
  success: boolean;
  customerInfo?: CustomerInfo;
  error?: string;
}> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    
    // Check if purchase granted the entitlement
    const hasMaster = customerInfo.entitlements.active[ENTITLEMENTS.MASTER];
    
    if (hasMaster) {
      console.log('[Purchases] Master entitlement granted!');
      return { success: true, customerInfo };
    }
    
    return { success: false, error: 'Entitlement not granted' };
  } catch (error: any) {
    // Handle user cancellation gracefully
    if (error.userCancelled) {
      return { success: false, error: 'cancelled' };
    }
    
    console.error('[Purchases] Purchase failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Restore purchases
 */
export async function restorePurchases(): Promise<{
  success: boolean;
  customerInfo?: CustomerInfo;
  hasMaster: boolean;
}> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    const hasMaster = !!customerInfo.entitlements.active[ENTITLEMENTS.MASTER];
    
    console.log('[Purchases] Restore complete, hasMaster:', hasMaster);
    return { success: true, customerInfo, hasMaster };
  } catch (error) {
    console.error('[Purchases] Restore failed:', error);
    return { success: false, hasMaster: false };
  }
}

/**
 * Check if user has Master (premium) entitlement
 */
export async function checkMasterStatus(): Promise<boolean> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return !!customerInfo.entitlements.active[ENTITLEMENTS.MASTER];
  } catch (error) {
    console.error('[Purchases] Check status failed:', error);
    return false;
  }
}

/**
 * Get customer info
 */
export async function getCustomerInfo(): Promise<CustomerInfo | null> {
  try {
    return await Purchases.getCustomerInfo();
  } catch (error) {
    console.error('[Purchases] Get customer info failed:', error);
    return null;
  }
}

/**
 * Get RevenueCat app user ID
 */
export async function getRevenueCatUserId(): Promise<string | null> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.originalAppUserId;
  } catch (error) {
    return null;
  }
}

// Re-export config
export * from './config';
