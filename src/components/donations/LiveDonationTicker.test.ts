import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DONATIONS_KEY } from '@/data/communityLedger';
import { buildDonationTickerFeed } from './LiveDonationTicker';

const NOW = new Date('2026-08-20T12:00:00.000Z').getTime();

describe('buildDonationTickerFeed', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(Date, 'now').mockReturnValue(NOW);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps receipt details and exact locations out of the public feed', () => {
    window.localStorage.setItem(DONATIONS_KEY, JSON.stringify([
      {
        id: 'DN-anonymous',
        amount: 50_000,
        anonymous: true,
        donorName: 'Private Donor',
        donorEmail: 'private.donor@example.com',
        donorLocation: 'Lagos Island',
        diaspora: false,
        date: '20 Aug 2026',
        ts: NOW - 2 * 60_000,
      },
      {
        id: 'DN-named',
        amount: 100_000,
        anonymous: false,
        donorName: 'Ada N.',
        donorEmail: 'ada@example.com',
        donorLocation: 'United Kingdom',
        diaspora: true,
        date: '20 Aug 2026',
        ts: NOW - 5 * 60_000,
      },
    ]));

    const realItems = buildDonationTickerFeed().filter(item => item.id.startsWith('real-'));
    const anonymousDonation = realItems.find(item => item.id === 'real-DN-anonymous');
    const namedDonation = realItems.find(item => item.id === 'real-DN-named');
    const publicOutput = JSON.stringify(realItems);

    expect(realItems).toHaveLength(2);
    expect(anonymousDonation).toMatchObject({ donor: 'Anonymous', location: 'Nigeria', diaspora: false });
    expect(namedDonation).toMatchObject({ donor: 'Ada N.', location: 'Diaspora', diaspora: true });
    expect(realItems.every(item => item.location === 'Nigeria' || item.location === 'Diaspora')).toBe(true);
    expect(publicOutput).not.toContain('private.donor@example.com');
    expect(publicOutput).not.toContain('ada@example.com');
    expect(publicOutput).not.toContain('Lagos Island');
    expect(publicOutput).not.toContain('United Kingdom');
    expect(publicOutput).not.toContain('Private Donor');
  });
});