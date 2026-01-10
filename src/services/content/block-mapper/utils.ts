/**
 * Block Mapper Utilities
 *
 * ID generation and common helpers.
 */

let blockCounter = 0;

/** Generate a unique block ID */
export function generateBlockId(): string {
  blockCounter++;
  return `block_${Date.now()}_${blockCounter}`;
}

/** Reset block counter (for testing) */
export function resetBlockCounter(): void {
  blockCounter = 0;
}

