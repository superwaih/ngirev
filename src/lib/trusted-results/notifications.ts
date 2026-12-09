export type NotificationRow = {
  id: string;
  type: string;
  submission_id: string | null;
  redemption_id: string | null;
  message: string;
  read_at: Date | string | null;
  created_at: Date | string;
};

const NOTIFICATION_META: Record<string, {
  type: 'verification' | 'alert' | 'coordinator';
  title: string;
}> = {
  submission_approved: { type: 'verification', title: 'Submission approved' },
  submission_rejected: { type: 'alert', title: 'Submission rejected' },
  redemption_approved: { type: 'coordinator', title: 'Cash-out approved' },
  redemption_paid: { type: 'verification', title: 'Cash-out paid' },
  redemption_processed: { type: 'verification', title: 'Cash-out processed' },
  redemption_rejected: { type: 'alert', title: 'Cash-out rejected' },
};

export function serializeNotification(row: NotificationRow) {
  const meta = NOTIFICATION_META[row.type] ?? {
    type: 'coordinator' as const,
    title: 'Account update',
  };
  return {
    id: row.id,
    type: meta.type,
    from: 'NGelectionpolls Review Team',
    title: meta.title,
    body: row.message,
    time: new Date(row.created_at).toISOString(),
    unread: row.read_at == null,
    link: row.redemption_id
      ? '/eyewitness/wallet'
      : row.submission_id
        ? '/eyewitness/pu-results'
        : undefined,
  };
}