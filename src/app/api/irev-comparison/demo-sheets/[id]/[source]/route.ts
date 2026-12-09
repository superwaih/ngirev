import { presidentialDemo } from '@/data/irevComparisonDemo';
import { renderDemoSheet } from '@/lib/demo-ec8a-sheet';

export async function GET(_request: Request, context: { params: Promise<{ id: string; source: string }> }) {
  const { id, source } = await context.params;
  if (source !== 'irev' && source !== 'eyewitness') return new Response('Unknown sample source', { status: 404 });
  const record = presidentialDemo().records.find(row => row.id === id);
  const sheet = record?.[source];
  if (!record || !sheet) return new Response('Sample sheet unavailable', { status: 404 });
  return new Response(renderDemoSheet(record, source, sheet), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
