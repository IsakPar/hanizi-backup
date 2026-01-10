/**
 * Mock for expo-crypto
 * Used in tests since native modules aren't available
 */

let counter = 0;

export function randomUUID(): string {
  counter++;
  return `mock-uuid-${counter}-${Date.now()}`;
}

export default {
  randomUUID,
};

