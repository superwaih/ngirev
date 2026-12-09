'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { X, Download, Link2, Check, Share2 } from 'lucide-react';

export interface ShareReportParty {
  code: string;
  name: string;
  color: string;
  votes: number;
  pct: string;
}

export interface ShareReport {
  scopeLabel: string;       // e.g. "Ekiti State" or "Ekiti State – Ado Ekiti"
  electionLabel: string;    // e.g. "2026 Ekiti State Governorship Election"
  dateLabel: string;        // e.g. "Saturday, 21 June 2026"
  reporting: number | null; // PUs reported %
  totalVotes: number;
  turnout: string;          // e.g. "62.5"
  parties: ShareReportParty[];
  shareUrl: string;
  /** Header pill text — 'DECLARED' (INEC-declared results) or 'PROJECTED'. Defaults to 'DECLARED'. */
  statusLabel?: 'DECLARED' | 'PROJECTED';
}

const fmt = (n: number) => n.toLocaleString('en-NG');

/* party code → on-origin logo file (downloaded into /public/party-logos) */
const LOGO_FILE: Record<string, string> = {
  A: 'A.jpg', AA: 'AA.jpg', AAC: 'AAC.jpg', ADC: 'ADC.jpg', ADP: 'ADP.png',
  APC: 'APC.jpg', APGA: 'APGA.jpg', APM: 'APM.jpg', APP: 'APP.png', LP: 'LP.jpg',
  NNPP: 'NNPP.jpg', NRM: 'NRM.png', PDP: 'PDP.jpg', PRP: 'PRP.png', SDP: 'SDP.png',
  YPP: 'YPP.jpeg', ZLP: 'ZLP.jpg',
};
const logoSrc = (code: string) => (LOGO_FILE[code] ? `/party-logos/${LOGO_FILE[code]}` : null);
const NGEP_SRC = '/ngep-logo.png';

/* ─── X / IG / TikTok / FB glyphs (brand silhouettes) ───────────────────── */
function XLogo({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25h6.83l4.713 6.231 5.447-6.231zm-1.16 17.52h1.833L7.084 4.126H5.117l11.967 15.644z" />
    </svg>
  );
}
function FacebookLogo({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}
function InstagramLogo({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}
function TikTokLogo({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  );
}

/* small color helpers for elegant tints */
function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const n = parseInt(v, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
const rgba = (hex: string, a: number) => { const { r, g, b } = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };

export default function ShareReportModal({ open, onClose, report }: {
  open: boolean; onClose: () => void; report: ShareReport;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  // close on Escape + lock background scroll while open
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  // preload logos, then draw the shareable report card onto the canvas
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const need = new Map<string, string>();
    need.set('__ngep', NGEP_SRC);
    report.parties.slice(0, 7).forEach(p => { const s = logoSrc(p.code); if (s) need.set(p.code, s); });

    const imgs = new Map<string, HTMLImageElement>();
    const loads = [...need.entries()].map(([key, src]) => new Promise<void>(res => {
      const im = new Image();
      im.onload = () => { imgs.set(key, im); res(); };
      im.onerror = () => res();
      im.src = src;
    }));

    Promise.all(loads).then(() => { if (!cancelled) draw(imgs); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, report]);

  const draw = useCallback((imgs: Map<string, HTMLImageElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 1080, H = 1080;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    const ink = '#0f172a', sub = '#64748b', faint = '#94a3b8', line = '#e9eef3', accent = '#16a34a';
    const P = 68;

    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
      else { ctx.beginPath(); ctx.rect(x, y, w, h); }
    };

    // logo (rectangular, contain) at given height
    const drawWordmark = (img: HTMLImageElement | undefined, x: number, cy: number, h: number) => {
      if (!img || !img.naturalWidth) return 0;
      const w = (img.naturalWidth / img.naturalHeight) * h;
      ctx.drawImage(img, x, cy - h / 2, w, h);
      return w;
    };

    // party logo inside a clean white disc with subtle ring; falls back to colored acronym disc
    const drawLogoDisc = (code: string, color: string, cx: number, cy: number, r: number, codeFont = 18) => {
      const img = imgs.get(code);
      // shadow
      ctx.save();
      ctx.shadowColor = 'rgba(15,23,42,0.10)';
      ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.restore();
      // ring
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.lineWidth = 2; ctx.strokeStyle = '#eef2f6'; ctx.stroke();
      if (img && img.naturalWidth) {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.clip();
        const box = (r - 6) * 2;
        const s = Math.min(box / img.naturalWidth, box / img.naturalHeight);
        const w = img.naturalWidth * s, h = img.naturalHeight * s;
        ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${codeFont}px ${FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(code, cx, cy + 1);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }
    };

    // ── background ──
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    // soft green wash in the header zone
    const wash = ctx.createLinearGradient(0, 0, 0, 360);
    wash.addColorStop(0, rgba(accent, 0.10));
    wash.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, 360);
    // top accent bar
    const bar = ctx.createLinearGradient(0, 0, W, 0);
    bar.addColorStop(0, '#15803d'); bar.addColorStop(1, '#22c55e');
    ctx.fillStyle = bar;
    ctx.fillRect(0, 0, W, 10);

    // ── header: NGEP wordmark + status pill (DECLARED / PROJECTED) ──
    const headCY = P + 34;
    drawWordmark(imgs.get('__ngep'), P, headCY, 64);

    const liveTxt = report.statusLabel ?? 'DECLARED';
    ctx.font = `800 24px ${FONT}`;
    const lpw = ctx.measureText(liveTxt).width + 58;
    const lph = 44, lpx = W - P - lpw, lpy = headCY - lph / 2;
    rr(lpx, lpy, lpw, lph, lph / 2);
    ctx.fillStyle = '#16a34a'; ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(lpx + 26, headCY, 6, 0, Math.PI * 2); ctx.fill();
    ctx.textBaseline = 'middle';
    ctx.fillText(liveTxt, lpx + 40, headCY + 1);
    ctx.textBaseline = 'alphabetic';

    // ── title block ──
    let y = P + 132;
    ctx.fillStyle = ink;
    let titleSize = 70;
    ctx.font = `800 ${titleSize}px ${FONT}`;
    while (ctx.measureText(report.scopeLabel).width > W - P * 2 && titleSize > 40) {
      titleSize -= 2; ctx.font = `800 ${titleSize}px ${FONT}`;
    }
    ctx.fillText(report.scopeLabel, P, y);

    y += 46;
    ctx.fillStyle = sub;
    ctx.font = `500 27px ${FONT}`;
    ctx.fillText(report.electionLabel, P, y);

    y += 40;
    ctx.fillStyle = faint;
    ctx.font = `600 23px ${FONT}`;
    const reportingTxt = report.reporting !== null ? `${report.reporting}% of polling units reported` : 'Collation in progress';
    ctx.fillText(`${report.dateLabel}   ·   ${reportingTxt}`, P, y);

    // ── leading card ──
    const leader = report.parties[0];
    y += 34;
    if (leader) {
      const boxH = 156;
      // tinted gradient panel
      const g = ctx.createLinearGradient(P, y, W - P, y);
      g.addColorStop(0, rgba(leader.color, 0.14));
      g.addColorStop(1, rgba(leader.color, 0.04));
      rr(P, y, W - P * 2, boxH, 24); ctx.fillStyle = g; ctx.fill();
      // left accent stripe
      rr(P, y, 8, boxH, 4); ctx.fillStyle = leader.color; ctx.fill();

      const discR = 54;
      const discCX = P + 40 + discR, discCY = y + boxH / 2;
      drawLogoDisc(leader.code, leader.color, discCX, discCY, discR, 30);

      const tx = discCX + discR + 32;
      ctx.fillStyle = leader.color;
      ctx.font = `800 21px ${FONT}`;
      ctx.fillText('CURRENTLY LEADING', tx, y + 52);
      ctx.fillStyle = ink;
      let nm = leader.name, nmSize = 42;
      ctx.font = `800 ${nmSize}px ${FONT}`;
      const maxNmW = W - P * 2 - (tx - P) - 240;
      while (ctx.measureText(nm).width > maxNmW && nmSize > 24) { nmSize -= 2; ctx.font = `800 ${nmSize}px ${FONT}`; }
      ctx.fillText(nm, tx, y + 98);
      ctx.fillStyle = sub;
      ctx.font = `600 23px ${FONT}`;
      ctx.fillText(`${leader.code} · ${fmt(leader.votes)} votes`, tx, y + 130);

      ctx.textAlign = 'right';
      ctx.fillStyle = leader.color;
      ctx.font = `800 64px ${FONT}`;
      ctx.fillText(`${leader.pct}%`, W - P - 28, y + boxH / 2 + 8);
      ctx.fillStyle = faint;
      ctx.font = `700 19px ${FONT}`;
      ctx.fillText('VOTE SHARE', W - P - 28, y + boxH / 2 + 40);
      ctx.textAlign = 'left';
      y += boxH;
    }

    // ── standings ──
    y += 44;
    ctx.fillStyle = sub;
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('PARTY STANDINGS', P, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = faint;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('VOTES · SHARE', W - P, y);
    ctx.textAlign = 'left';

    const rows = report.parties.slice(0, 6);
    const maxVotes = report.parties[0]?.votes ?? 1;
    const kpiTop = H - 196;
    const standTop = y + 24;
    const rowH = Math.min(78, Math.max(54, (kpiTop - 30 - standTop) / rows.length));
    const discR = Math.min(28, rowH / 2 - 6);
    const labelX = P + discR * 2 + 28;
    const valW = 196;
    const barLeft = labelX + 84;
    const barRight = W - P - valW;

    rows.forEach((r, i) => {
      const cy = standTop + rowH * i + rowH / 2;
      drawLogoDisc(r.code, r.color, P + discR, cy, discR, 16);
      // code label
      ctx.fillStyle = ink;
      ctx.font = `800 22px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(r.code, labelX, cy);
      // bar track
      const trackH = 18, trackY = cy - trackH / 2;
      rr(barLeft, trackY, barRight - barLeft, trackH, trackH / 2);
      ctx.fillStyle = '#eef2f6'; ctx.fill();
      // bar fill (gradient)
      const fillW = Math.max(trackH, (r.votes / maxVotes) * (barRight - barLeft));
      const fg = ctx.createLinearGradient(barLeft, 0, barLeft + fillW, 0);
      fg.addColorStop(0, rgba(r.color, 0.85)); fg.addColorStop(1, r.color);
      rr(barLeft, trackY, fillW, trackH, trackH / 2);
      ctx.fillStyle = fg; ctx.fill();
      // value + pct
      ctx.textAlign = 'right';
      ctx.fillStyle = ink;
      ctx.font = `800 25px ${FONT}`;
      ctx.fillText(fmt(r.votes), W - P, cy - 9);
      ctx.fillStyle = sub;
      ctx.font = `600 19px ${FONT}`;
      ctx.fillText(`${r.pct}%`, W - P, cy + 15);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    });

    // ── KPI footer ──
    ctx.strokeStyle = line; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(P, kpiTop - 24); ctx.lineTo(W - P, kpiTop - 24); ctx.stroke();
    const kpis = [
      { label: 'TOTAL VOTES', value: fmt(report.totalVotes) },
      { label: 'TURNOUT', value: `${report.turnout}%` },
      { label: 'PUs REPORTED', value: report.reporting !== null ? `${report.reporting}%` : '—' },
    ];
    const colW = (W - P * 2) / 3;
    kpis.forEach((k, i) => {
      const cx = P + colW * i;
      if (i > 0) { ctx.strokeStyle = line; ctx.beginPath(); ctx.moveTo(cx - 16, kpiTop + 4); ctx.lineTo(cx - 16, kpiTop + 70); ctx.stroke(); }
      ctx.fillStyle = faint;
      ctx.font = `700 19px ${FONT}`;
      ctx.fillText(k.label, cx, kpiTop + 14);
      ctx.fillStyle = ink;
      ctx.font = `800 42px ${FONT}`;
      ctx.fillText(k.value, cx, kpiTop + 62);
    });

    // ── brand footer ──
    ctx.fillStyle = accent;
    ctx.font = `800 21px ${FONT}`;
    ctx.fillText('ngelectionpolls.com', P, H - 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = faint;
    ctx.font = `500 18px ${FONT}`;
    ctx.fillText('Preliminary INEC IReV data — cross-check final figures.', W - P, H - 38);
    ctx.textAlign = 'left';
  }, [report]);

  const flash = useCallback((msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote(null), 2600);
  }, []);

  const downloadPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    const slug = report.scopeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    a.href = dataUrl;
    a.download = `ekiti-2026-${slug || 'results'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return dataUrl;
  }, [report.scopeLabel]);

  const leader = report.parties[0];
  const shareText = leader
    ? `${report.scopeLabel} — ${leader.name} leading with ${fmt(leader.votes)} votes (${leader.pct}%). ${report.electionLabel}. #EkitiDecides2026 #NGelectionpolls`
    : `${report.scopeLabel} — ${report.electionLabel}. #EkitiDecides2026 #NGelectionpolls`;

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(report.shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { flash('Could not copy link — copy it from the address bar.'); }
  }, [report.shareUrl, flash]);

  const copyCaption = useCallback(async () => {
    try { await navigator.clipboard.writeText(`${shareText}\n${report.shareUrl}`); return true; }
    catch { return false; }
  }, [shareText, report.shareUrl]);

  const shareTo = useCallback(async (platform: 'x' | 'facebook' | 'instagram' | 'tiktok') => {
    const url = encodeURIComponent(report.shareUrl);
    const text = encodeURIComponent(shareText);
    if (platform === 'x') {
      window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank', 'noopener,noreferrer');
      return;
    }
    if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${url}&quote=${text}`, '_blank', 'noopener,noreferrer');
      return;
    }
    // Instagram & TikTok have no web post-composer: save the image + copy caption, then open the app.
    downloadPng();
    const ok = await copyCaption();
    flash(ok
      ? `Report image downloaded & caption copied — upload it on ${platform === 'instagram' ? 'Instagram' : 'TikTok'}.`
      : `Report image downloaded — upload it on ${platform === 'instagram' ? 'Instagram' : 'TikTok'}.`);
    window.open(platform === 'instagram' ? 'https://www.instagram.com' : 'https://www.tiktok.com/upload', '_blank', 'noopener,noreferrer');
  }, [report.shareUrl, shareText, downloadPng, copyCaption, flash]);

  if (!open) return null;

  const socials = [
    { id: 'x' as const, label: 'X', Logo: XLogo, bg: '#000000' },
    { id: 'facebook' as const, label: 'Facebook', Logo: FacebookLogo, bg: '#1877f2' },
    { id: 'instagram' as const, label: 'Instagram', Logo: InstagramLogo, bg: '#e1306c' },
    { id: 'tiktok' as const, label: 'TikTok', Logo: TikTokLogo, bg: '#010101' },
  ];

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />

      <div role="dialog" aria-modal="true" aria-label={`Share ${report.scopeLabel} results`}
        className="relative w-full sm:max-w-lg max-h-[94vh] sm:max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-dim bg-card shadow-2xl overflow-hidden">

        {/* header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-dim bg-glow">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-accent/12">
              <Share2 size={17} className="text-accent" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-black text-primary leading-tight">Share Result Report</h3>
              <p className="text-[11px] sm:text-xs text-muted mt-0.5">{report.scopeLabel} · {report.electionLabel}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-primary hover:bg-dim transition">
            <X size={18} />
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* preview */}
          <canvas ref={canvasRef} className="w-full h-auto rounded-xl border border-dim shadow-sm" />

          {/* social share */}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted mb-2">Share to</p>
            <div className="grid grid-cols-4 gap-2">
              {socials.map(s => (
                <button key={s.id} type="button" onClick={() => shareTo(s.id)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-dim bg-card py-3 hover:border-accent/50 hover:bg-glow transition">
                  <span className="w-9 h-9 rounded-full grid place-items-center text-white" style={{ background: s.bg }}>
                    <s.Logo size={17} />
                  </span>
                  <span className="text-[11px] font-bold text-secondary">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {note && (
            <p className="text-[11px] leading-relaxed text-secondary bg-accent/8 border border-accent/25 rounded-lg px-3 py-2">{note}</p>
          )}
        </div>

        {/* footer actions */}
        <div className="px-4 sm:px-5 py-3 border-t border-dim bg-glow flex items-center gap-2">
          <button type="button" onClick={copyLink}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-dim px-3.5 py-2.5 text-xs font-bold text-secondary hover:text-primary hover:bg-dim transition">
            {copied ? <><Check size={14} className="text-accent" /> Link copied</> : <><Link2 size={14} /> Copy link</>}
          </button>
          <button type="button" onClick={() => { downloadPng(); flash('Report image downloaded.'); }}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-accent px-3.5 py-2.5 text-xs font-bold text-white hover:opacity-90 transition">
            <Download size={14} /> Download PNG
          </button>
        </div>
      </div>
    </div>
  );
}
