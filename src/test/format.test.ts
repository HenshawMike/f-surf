import { describe, expect, it } from 'vitest';
import {
  formatPriceKobo,
  formatRecommendationSummary,
  formatRelativeTime,
  isListingStale,
  normalizeSearchTerm,
  STALE_THRESHOLD_MS,
} from '../lib/format';

describe('formatPriceKobo', () => {
  it('formats integer kobo as NGN currency without decimals', () => {
    expect(formatPriceKobo(250000)).toMatch(/2,500/);
    expect(formatPriceKobo(0)).toMatch(/0/);
  });
});

describe('normalizeSearchTerm', () => {
  it('lowercases, trims, and collapses internal whitespace', () => {
    expect(normalizeSearchTerm('  Jollof   Rice  ')).toBe('jollof rice');
  });
});

describe('formatRelativeTime and isListingStale', () => {
  it('handles recent and stale confirmation timestamps', () => {
    const now = Date.parse('2026-12-30T12:00:00Z');
    const tenMinAgo = new Date(now - 10 * 60_000);
    const fourHoursAgo = new Date(now - 4 * 60 * 60_000);

    expect(formatRelativeTime(tenMinAgo, now)).toBe('Confirmed 10 min ago');
    expect(isListingStale(tenMinAgo, now)).toBe(false);

    expect(formatRelativeTime(fourHoursAgo, now)).toBe('Confirmed 4 hr ago');
    expect(isListingStale(fourHoursAgo, now)).toBe(true);

    expect(isListingStale(new Date(now - STALE_THRESHOLD_MS), now)).toBe(true);
    expect(isListingStale(null, now)).toBe(true);
  });
});

describe('formatRecommendationSummary', () => {
  it('suppresses percentage below minimum sample threshold', () => {
    expect(formatRecommendationSummary(4, 4, 5)).toBe('Not enough ratings yet');
  });

  it('shows percentage and total votes at or above threshold', () => {
    expect(formatRecommendationSummary(14, 17, 5)).toBe('82% would recommend · 17 votes');
  });
});
