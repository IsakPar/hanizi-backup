/**
 * Learning Journey
 * Build timeline of learning milestones
 */

import * as Storage from '../../storage';
import { currentUid, logError } from '../state';
import { JourneyMilestone } from './types';
import { getDateString } from './helpers';

/**
 * Build learning journey timeline
 */
export async function getLearningJourney(): Promise<JourneyMilestone[]> {
  if (!currentUid) return [];

  try {
    const allRecords = await Storage.getAllRecordsForUser(currentUid);
    const journey: JourneyMilestone[] = [];

    const allEvents: Array<{ ts: number; tid: string }> = [];
    for (const [tid, records] of allRecords) {
      for (const r of records) {
        allEvents.push({ ts: r.ts, tid });
      }
    }
    allEvents.sort((a, b) => a.ts - b.ts);

    if (allEvents.length === 0) return [];

    // First word ever
    const firstEvent = allEvents[0];
    journey.push({
      date: getDateString(firstEvent.ts),
      type: 'first_word',
      description: 'Started learning Chinese! 🎉',
      wordsKnownAtTime: 1,
    });

    // Track milestones
    const seenWords = new Set<string>();
    const wordMilestones = [10, 50, 100, 250, 500, 1000, 2000];

    for (const event of allEvents) {
      seenWords.add(event.tid);

      for (const milestone of wordMilestones) {
        if (seenWords.size === milestone) {
          journey.push({
            date: getDateString(event.ts),
            type: `words_${milestone}`,
            description: `Reached ${milestone} words! 📚`,
            wordsKnownAtTime: milestone,
          });
        }
      }
    }

    return journey.slice(0, 20);
  } catch (err) {
    logError('getLearningJourney', err);
    return [];
  }
}

