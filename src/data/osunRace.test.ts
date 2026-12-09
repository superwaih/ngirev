import { describe, expect, it } from 'vitest';
import {
  buildOsunLgaProjections,
  COLLATION_THRESHOLD,
  OSUN_LGAS,
  titleCase,
} from './osunRace';

const TEST_LGA = OSUN_LGAS[0];

function snapshotAt(collation: number) {
  return buildOsunLgaProjections([
    { lga: TEST_LGA, collation, leadingParty: 'APC' },
  ]);
}

describe('buildOsunLgaProjections', () => {
  it('keeps the winner null below the collation threshold', () => {
    const projection = snapshotAt(COLLATION_THRESHOLD - 0.1)[0];

    expect(projection.ready).toBe(false);
    expect(projection.winner).toBeNull();
  });

  it.each([COLLATION_THRESHOLD, COLLATION_THRESHOLD + 0.1, 100])(
    'exposes the projected winner at or above %s%% collation',
    collation => {
      const projection = snapshotAt(collation)[0];

      expect(projection.ready).toBe(true);
      expect(projection.winner).toMatchObject({
        name: 'Bola Oyebamiji',
        party: 'APC',
      });
    },
  );

  it('returns all 30 LGAs in their canonical order, including missing live rows', () => {
    const projections = snapshotAt(COLLATION_THRESHOLD);

    expect(projections).toHaveLength(30);
    expect(projections.map(projection => projection.lga)).toEqual(
      OSUN_LGAS.map(titleCase),
    );
  });

  it('is deterministic across calls', () => {
    const rows = [
      { lga: TEST_LGA, collation: COLLATION_THRESHOLD, leadingParty: 'APC' },
      { lga: OSUN_LGAS[1], collation: 42.5, leadingParty: 'ADC' },
    ];

    expect(buildOsunLgaProjections(rows)).toEqual(buildOsunLgaProjections(rows));
  });
});