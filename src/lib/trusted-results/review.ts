/**
 * review.ts – pure domain logic for submission review events.
 *
 * Defines the controlled vocabulary for rejection reason codes and
 * helpers for validating review decisions.
 */

export const REJECTION_REASON_CODES = [
  'blurry_image',
  'wrong_pu',
  'wrong_election',
  'tampered',
  'incomplete_fields',
  'duplicate',
  'other',
] as const;

export type RejectionReasonCode = (typeof REJECTION_REASON_CODES)[number];

export type ReviewDecision = 'approved' | 'rejected';

export interface ReviewRequest {
  decision: ReviewDecision;
  reasonCode?: string;
  note?: string;
}

export type ReviewValidation =
  | { valid: true; reasonCode: RejectionReasonCode | undefined; note: string | undefined }
  | { valid: false; reason: string };

export function validateReview(req: ReviewRequest): ReviewValidation {
  if (req.decision !== 'approved' && req.decision !== 'rejected') {
    return { valid: false, reason: "decision must be 'approved' or 'rejected'" };
  }
  if (req.decision === 'rejected') {
    if (!req.reasonCode) {
      return { valid: false, reason: 'reasonCode is required for rejections' };
    }
    if (!(REJECTION_REASON_CODES as readonly string[]).includes(req.reasonCode)) {
      return {
        valid: false,
        reason: `reasonCode must be one of: ${REJECTION_REASON_CODES.join(', ')}`,
      };
    }
  }
  const note = req.note?.trim() || undefined;
  return {
    valid: true,
    reasonCode:
      req.decision === 'rejected'
        ? (req.reasonCode as RejectionReasonCode)
        : undefined,
    note,
  };
}
