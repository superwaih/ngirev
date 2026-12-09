/**
 * Resource series metadata — stable ordering and prev/next navigation helpers
 * for the Tutorials and Guidelines items in ResourcesPage.
 *
 * Series group related items so users can navigate between them without leaving
 * the page. IDs match the numeric `id` field on TUTORIALS / GUIDELINES entries.
 */

export interface SeriesItem {
  /** Numeric id matching the TUTORIALS or GUIDELINES array entry. */
  id: number;
  /** Anchor fragment that makes this card directly linkable. */
  anchor: string;
}

export interface ResourceSeries {
  /** Stable slug used in anchor hrefs, e.g. "getting-started". */
  slug: string;
  /** Human-readable series title shown above the nav strip. */
  title: string;
  /** Which tab ("tutorials" | "guidelines") this series belongs to. */
  tab: 'tutorials' | 'guidelines';
  /** Ordered list of items in this series. */
  items: SeriesItem[];
}

// ─── Tutorial series ──────────────────────────────────────────────────────────

export const TUTORIAL_SERIES: ResourceSeries[] = [
  {
    slug: 'getting-started',
    title: 'Getting Started',
    tab: 'tutorials',
    items: [
      { id: 1, anchor: 'tutorial-1' },
      { id: 2, anchor: 'tutorial-2' },
      { id: 3, anchor: 'tutorial-3' },
    ],
  },
  {
    slug: 'fieldwork',
    title: 'Fieldwork & Reporting',
    tab: 'tutorials',
    items: [
      { id: 4, anchor: 'tutorial-4' },
      { id: 5, anchor: 'tutorial-5' },
      { id: 6, anchor: 'tutorial-6' },
    ],
  },
];

// ─── Guideline series ─────────────────────────────────────────────────────────

export const GUIDELINE_SERIES: ResourceSeries[] = [
  {
    slug: 'legal-and-policy',
    title: 'Legal & Policy',
    tab: 'guidelines',
    items: [
      { id: 1, anchor: 'guideline-1' },
      { id: 6, anchor: 'guideline-6' },
    ],
  },
  {
    slug: 'reporter-standards',
    title: 'Reporter Standards',
    tab: 'guidelines',
    items: [
      { id: 2, anchor: 'guideline-2' },
      { id: 5, anchor: 'guideline-5' },
      { id: 4, anchor: 'guideline-4' },
    ],
  },
  {
    slug: 'data-and-privacy',
    title: 'Data & Privacy',
    tab: 'guidelines',
    items: [
      { id: 3, anchor: 'guideline-3' },
    ],
  },
];

// ─── All series combined ───────────────────────────────────────────────────────

export const ALL_SERIES: ResourceSeries[] = [...TUTORIAL_SERIES, ...GUIDELINE_SERIES];

// ─── Navigation helpers ────────────────────────────────────────────────────────

export interface SeriesNav {
  series: ResourceSeries;
  /** 0-based position of this item within the series. */
  position: number;
  prev: SeriesItem | null;
  next: SeriesItem | null;
}

/**
 * Returns series navigation info for a given item, or null if the item
 * doesn't belong to any series.
 *
 * @param tab  - "tutorials" | "guidelines"
 * @param id   - numeric id of the item
 */
export function getSeriesNav(
  tab: 'tutorials' | 'guidelines',
  id: number,
): SeriesNav | null {
  const seriesList = tab === 'tutorials' ? TUTORIAL_SERIES : GUIDELINE_SERIES;
  for (const series of seriesList) {
    const idx = series.items.findIndex(item => item.id === id);
    if (idx === -1) continue;
    return {
      series,
      position: idx,
      prev: idx > 0 ? series.items[idx - 1] : null,
      next: idx < series.items.length - 1 ? series.items[idx + 1] : null,
    };
  }
  return null;
}

/**
 * Returns the anchor href for a resource item, suitable for same-page linking.
 * Always returns a string (falls back to `#tab-id` form if not in any series).
 */
export function getItemAnchor(tab: 'tutorials' | 'guidelines', id: number): string {
  const nav = getSeriesNav(tab, id);
  if (nav) {
    return `#${nav.series.items[nav.position].anchor}`;
  }
  return `#${tab}-${id}`;
}
