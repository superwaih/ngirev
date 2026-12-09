/**
 * roles.ts – pure role-based access check helpers.
 *
 * All functions are stateless / pure so they are easy to unit-test.
 */

import type { TrustedRole } from './session.js';

/** Roles that can submit result sheets */
export const SUBMITTER_ROLES: TrustedRole[] = ['eyewitness'];

/** Roles that can perform submission reviews */
export const REVIEWER_ROLES: TrustedRole[] = ['administrator', 'super-admin'];

/** Roles that can access the admin panel */
export const ADMIN_ROLES: TrustedRole[] = ['administrator', 'super-admin'];

/** Only super-admin can PATCH redemptions (process / reject payouts) */
export const REDEMPTION_ADMIN_ROLES: TrustedRole[] = ['super-admin'];

export function canSubmit(role: TrustedRole): boolean {
  return (SUBMITTER_ROLES as string[]).includes(role);
}

export function canReview(role: TrustedRole): boolean {
  return (REVIEWER_ROLES as string[]).includes(role);
}

export function canAccessAdmin(role: TrustedRole): boolean {
  return (ADMIN_ROLES as string[]).includes(role);
}

export function canManageRedemptions(role: TrustedRole): boolean {
  return (REDEMPTION_ADMIN_ROLES as string[]).includes(role);
}
