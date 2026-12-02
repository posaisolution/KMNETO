import { describe, expect, it } from 'vitest';

import { MAX_SYNC_WAIT_MS, SYNC_SCHEDULE_MS, syncDelaysWithin } from './sync-schedule';

describe('sync schedule', () => {
  it('starts immediately and has exactly 6 increasing attempts', () => {
    expect(SYNC_SCHEDULE_MS).toEqual([0, 8_000, 20_000, 45_000, 90_000, 180_000]);
  });

  it('keeps every attempt inside the 5-minute cap', () => {
    expect(MAX_SYNC_WAIT_MS).toBe(300_000);
    expect(syncDelaysWithin(MAX_SYNC_WAIT_MS)).toEqual(SYNC_SCHEDULE_MS);
  });

  it('drops attempts that fall beyond a shorter wait budget', () => {
    expect(syncDelaysWithin(30_000)).toEqual([0, 8_000, 20_000]);
    expect(syncDelaysWithin(0)).toEqual([]);
  });
});
