/**
 * Insights Helpers
 * Common utilities for date/time operations
 */

import { K } from '../../types';

export const DAY = K.D;
export const WEEK = 7 * DAY;

export function getDateString(ts: number): string {
  return new Date(ts).toISOString().split('T')[0];
}

export function getHour(ts: number): number {
  return new Date(ts).getHours();
}

export function isWeekend(ts: number): boolean {
  const day = new Date(ts).getDay();
  return day === 0 || day === 6;
}

