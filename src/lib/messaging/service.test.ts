import { describe, expect, it } from 'vitest';
import { messageJson, scopesOverlap } from './service';

describe('messaging geography scopes', () => {
  it('allows a National or state scope to overlap a narrower scope', () => {
    expect(scopesOverlap({ state: null, lga: null, ward: null }, { state: 'Lagos', lga: 'Ikeja', ward: '5' })).toBe(true);
    expect(scopesOverlap({ state: 'Lagos', lga: null, ward: null }, { state: 'Lagos', lga: 'Ikeja', ward: '5' })).toBe(true);
    expect(scopesOverlap({ state: 'Ogun', lga: null, ward: null }, { state: 'Lagos', lga: 'Ikeja', ward: '5' })).toBe(false);
  });
});
describe('message contract', () => {
  it('retains modern and component-compatible sender properties', () => {
    const result=messageJson({id:'m',conversation_id:'c',sender_id:'u',display_name:'Ada',role:'subscriber',body:'Hi',kind:'text',created_at:'x',removed_at:null});
    expect(result.senderId).toBe('u'); expect(result.senderName).toBe('Ada'); expect(result.sender).toMatchObject({name:'Ada'});
  });
});