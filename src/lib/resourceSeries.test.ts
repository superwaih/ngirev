import { describe, it, expect } from 'vitest';
import {
  TUTORIAL_SERIES,
  GUIDELINE_SERIES,
  ALL_SERIES,
  getSeriesNav,
  getItemAnchor,
  type ResourceSeries,
} from './resourceSeries';

// ─── Series structural integrity ──────────────────────────────────────────────

describe('TUTORIAL_SERIES', () => {
  it('has at least two series', () => {
    expect(TUTORIAL_SERIES.length).toBeGreaterThanOrEqual(2);
  });

  it('every series has a unique slug', () => {
    const slugs = TUTORIAL_SERIES.map(s => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('every item id within a series is unique', () => {
    for (const series of TUTORIAL_SERIES) {
      const ids = series.items.map(i => i.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('every item has a non-empty anchor string', () => {
    for (const series of TUTORIAL_SERIES) {
      for (const item of series.items) {
        expect(typeof item.anchor).toBe('string');
        expect(item.anchor.length).toBeGreaterThan(0);
      }
    }
  });

  it('every series has tab = "tutorials"', () => {
    for (const series of TUTORIAL_SERIES) {
      expect(series.tab).toBe('tutorials');
    }
  });

  it('items cover tutorial ids 1–6 across all series', () => {
    const ids = TUTORIAL_SERIES.flatMap(s => s.items.map(i => i.id));
    for (let id = 1; id <= 6; id++) {
      expect(ids).toContain(id);
    }
  });
});

describe('GUIDELINE_SERIES', () => {
  it('has at least two series', () => {
    expect(GUIDELINE_SERIES.length).toBeGreaterThanOrEqual(2);
  });

  it('every series has a unique slug', () => {
    const slugs = GUIDELINE_SERIES.map(s => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('every item has a non-empty anchor string', () => {
    for (const series of GUIDELINE_SERIES) {
      for (const item of series.items) {
        expect(typeof item.anchor).toBe('string');
        expect(item.anchor.length).toBeGreaterThan(0);
      }
    }
  });

  it('every series has tab = "guidelines"', () => {
    for (const series of GUIDELINE_SERIES) {
      expect(series.tab).toBe('guidelines');
    }
  });

  it('items cover guideline ids 1–6 across all series', () => {
    const ids = GUIDELINE_SERIES.flatMap(s => s.items.map(i => i.id));
    for (let id = 1; id <= 6; id++) {
      expect(ids).toContain(id);
    }
  });
});

describe('ALL_SERIES', () => {
  it('contains all tutorial and guideline series', () => {
    for (const s of TUTORIAL_SERIES) {
      expect(ALL_SERIES).toContain(s);
    }
    for (const s of GUIDELINE_SERIES) {
      expect(ALL_SERIES).toContain(s);
    }
  });

  it('all slugs across tutorials+guidelines are unique', () => {
    const slugs = ALL_SERIES.map(s => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

// ─── getSeriesNav ─────────────────────────────────────────────────────────────

describe('getSeriesNav', () => {
  it('returns null for an id that is not in any series', () => {
    expect(getSeriesNav('tutorials', 999)).toBeNull();
    expect(getSeriesNav('guidelines', 999)).toBeNull();
  });

  it('returns correct series and position for first item', () => {
    // Tutorial id 1 is first in "getting-started"
    const nav = getSeriesNav('tutorials', 1);
    expect(nav).not.toBeNull();
    expect(nav!.position).toBe(0);
    expect(nav!.prev).toBeNull();
    expect(nav!.next).not.toBeNull();
    expect(nav!.series.slug).toBe('getting-started');
  });

  it('returns correct prev/next for a middle item', () => {
    // Tutorial id 2 is middle of "getting-started" (items: 1, 2, 3)
    const nav = getSeriesNav('tutorials', 2);
    expect(nav).not.toBeNull();
    expect(nav!.prev).not.toBeNull();
    expect(nav!.prev!.id).toBe(1);
    expect(nav!.next).not.toBeNull();
    expect(nav!.next!.id).toBe(3);
  });

  it('returns correct series and position for last item', () => {
    // Tutorial id 3 is last in "getting-started"
    const nav = getSeriesNav('tutorials', 3);
    expect(nav).not.toBeNull();
    expect(nav!.next).toBeNull();
    expect(nav!.prev).not.toBeNull();
    expect(nav!.prev!.id).toBe(2);
  });

  it('returns nav for guideline items', () => {
    const nav = getSeriesNav('guidelines', 1);
    expect(nav).not.toBeNull();
    expect(nav!.series.tab).toBe('guidelines');
  });

  it('prev/next ids in a series are adjacent and in declared order', () => {
    for (const series of ALL_SERIES as ResourceSeries[]) {
      for (let i = 0; i < series.items.length; i++) {
        const nav = getSeriesNav(series.tab, series.items[i].id);
        expect(nav).not.toBeNull();
        if (i === 0) {
          expect(nav!.prev).toBeNull();
        } else {
          expect(nav!.prev?.id).toBe(series.items[i - 1].id);
        }
        if (i === series.items.length - 1) {
          expect(nav!.next).toBeNull();
        } else {
          expect(nav!.next?.id).toBe(series.items[i + 1].id);
        }
      }
    }
  });

  it('does not mix up tutorial and guideline lookups', () => {
    // Tutorial id 1 should not be found in guidelines
    expect(getSeriesNav('guidelines', 1)).not.toBeNull(); // id 1 is in legal-and-policy guidelines too
    // But they should be in different series tabs
    const tNav = getSeriesNav('tutorials', 1);
    const gNav = getSeriesNav('guidelines', 1);
    expect(tNav!.series.tab).toBe('tutorials');
    expect(gNav!.series.tab).toBe('guidelines');
  });
});

// ─── getItemAnchor ────────────────────────────────────────────────────────────

describe('getItemAnchor', () => {
  it('returns a hash string starting with #', () => {
    const anchor = getItemAnchor('tutorials', 1);
    expect(anchor.startsWith('#')).toBe(true);
  });

  it('returns series anchor for a known item', () => {
    const anchor = getItemAnchor('tutorials', 1);
    expect(anchor).toBe('#tutorial-1');
  });

  it('returns fallback anchor for an unknown item id', () => {
    const anchor = getItemAnchor('tutorials', 999);
    expect(anchor).toBe('#tutorials-999');
  });

  it('returns guideline anchor for guideline id 1', () => {
    const anchor = getItemAnchor('guidelines', 1);
    expect(anchor).toBe('#guideline-1');
  });
});
