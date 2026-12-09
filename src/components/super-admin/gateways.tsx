'use client';

import { useState } from 'react';
import {
  CreditCard, Landmark, Smartphone, Wallet, Bitcoin, ChevronDown, Plus, Pencil, Trash2,
  KeyRound, Eye, EyeOff, Power, Globe2, MapPin, CheckCircle2, type LucideIcon,
} from 'lucide-react';
import { SectionCard, Pill, EmptyState, Modal } from '@/components/super-admin/ui';
import { useSuperAdmin, CURRENT_ADMIN } from '@/context/SuperAdminContext';
import { naira, GATEWAY_KIND_META, type PaymentGateway, type GatewayKind } from '@/data/superAdminMock';

/* ─── shared lookups ────────────────────────────────────────────────────── */
export const KIND_ICON: Record<GatewayKind, LucideIcon> = {
  card: CreditCard, bank: Landmark, ussd: Smartphone, wallet: Wallet, crypto: Bitcoin,
};

/** best-guess icon for a free-text payment-method name */
export function methodIcon(method?: string): LucideIcon {
  const m = (method ?? '').toLowerCase();
  if (m.includes('bank')) return Landmark;
  if (m.includes('ussd')) return Smartphone;
  if (m.includes('crypto') || m.includes('usdt') || m.includes('0x')) return Bitcoin;
  if (m.includes('paypal') || m.includes('apple') || m.includes('google') || m.includes('opay') || m.includes('wallet')) return Wallet;
  return CreditCard;
}

const KIND_OPTIONS: { v: GatewayKind; label: string }[] = [
  { v: 'card', label: 'Card processor' },
  { v: 'bank', label: 'Bank transfer' },
  { v: 'ussd', label: 'USSD / mobile' },
  { v: 'wallet', label: 'Digital wallet' },
  { v: 'crypto', label: 'Crypto' },
];

type GatewayDraft = Omit<PaymentGateway, 'id' | 'totalProcessed' | 'successRate'>;
const EMPTY_GATEWAY: GatewayDraft = {
  name: '', kind: 'card', scope: 'Local', status: 'active', feePercent: 1.5, publicKey: '', secretKey: '',
};

/* ─── full self-contained gateway management tab ────────────────────────── */
export function GatewayManager({ subtitle }: { subtitle?: string }) {
  const { gateways, addGateway, updateGateway, deleteGateway, toggleGateway, log } = useSuperAdmin();
  const [editGw, setEditGw] = useState<{ mode: 'add' | 'edit'; gw: PaymentGateway | null } | null>(null);
  const [delGw, setDelGw] = useState<PaymentGateway | null>(null);

  function saveGateway(draft: GatewayDraft) {
    if (editGw?.mode === 'edit' && editGw.gw) {
      updateGateway(editGw.gw.id, draft);
      log('settings:update', `Updated payment gateway "${draft.name}"`);
    } else {
      addGateway(draft);
      log('settings:update', `Added payment gateway "${draft.name}"`);
    }
    setEditGw(null);
  }
  function confirmDelete() {
    if (!delGw) return;
    deleteGateway(delGw.id);
    log('settings:update', `Removed payment gateway "${delGw.name}"`, true);
    setDelGw(null);
  }

  return (
    <>
      <SectionCard noPad title="Payment methods & gateways"
        subtitle={subtitle ?? 'Set up & manage local and international payment APIs and their security keys'}
        actions={<button onClick={() => setEditGw({ mode: 'add', gw: null })} className="btn-primary !py-2 !px-3 text-sm"><Plus size={15} /> Add gateway</button>}>
        {gateways.length === 0 ? (
          <div className="p-5"><EmptyState icon={CreditCard} title="No payment gateways" sub="Add a gateway to start processing transactions." /></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-4">
            {gateways.map(g => (
              <GatewayCard key={g.id} g={g}
                onEdit={() => setEditGw({ mode: 'edit', gw: g })}
                onDelete={() => setDelGw(g)}
                onToggle={() => { toggleGateway(g.id); log('settings:update', `${g.status === 'active' ? 'Disabled' : 'Enabled'} gateway "${g.name}"`); }} />
            ))}
          </div>
        )}
      </SectionCard>

      {editGw && <GatewayModal mode={editGw.mode} gw={editGw.gw} onClose={() => setEditGw(null)} onSave={saveGateway} />}

      {delGw && (
        <Modal open onClose={() => setDelGw(null)} title="Remove payment gateway"
          footer={<><button onClick={() => setDelGw(null)} className="btn-secondary !py-2 text-sm">Cancel</button><button onClick={confirmDelete} className="inline-flex items-center gap-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold px-3.5 py-2 text-sm transition-colors"><Trash2 size={15} /> Remove gateway</button></>}>
          <p className="text-sm text-secondary leading-snug">
            Remove <strong className="text-primary">{delGw.name}</strong> from the list of payment methods? It can no
            longer be used to collect or disburse funds and its API keys will be discarded. This is written to the audit log.
          </p>
        </Modal>
      )}
    </>
  );
}

/* ─── gateway card ──────────────────────────────────────────────────────── */
function GatewayCard({ g, onEdit, onDelete, onToggle }: { g: PaymentGateway; onEdit: () => void; onDelete: () => void; onToggle: () => void }) {
  const Icon = KIND_ICON[g.kind];
  const [showKey, setShowKey] = useState(false);
  const active = g.status === 'active';
  return (
    <div className="rounded-2xl border border-default bg-page/40 p-4 flex flex-col">
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-accent/10' : 'bg-dim'}`}>
          <Icon size={19} className={active ? 'text-accent' : 'text-muted'} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-primary leading-tight truncate">{g.name}</p>
          <p className="text-[11px] text-muted mt-0.5 inline-flex items-center gap-1">
            {g.scope === 'International' ? <Globe2 size={11} /> : <MapPin size={11} />}
            {g.scope} · {GATEWAY_KIND_META[g.kind].label}
          </p>
        </div>
        <Pill cls={active ? 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25' : 'bg-zinc-500/12 text-zinc-500 border border-zinc-500/25'}>
          {active ? 'Active' : 'Disabled'}
        </Pill>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3.5">
        <Metric label="Processed" value={naira(g.totalProcessed)} />
        <Metric label="Success" value={`${g.successRate}%`} />
        <Metric label="Fee" value={`${g.feePercent}%`} />
      </div>

      <div className="mt-3 rounded-xl border border-default bg-dim/40 px-3 py-2.5 space-y-1.5">
        <KeyRow label="Public key" value={g.publicKey} masked={false} />
        <KeyRow label="Secret key" value={g.secretKey} masked={!showKey} />
        <button onClick={() => setShowKey(s => !s)} className="text-[11px] font-semibold text-accent hover:underline inline-flex items-center gap-1">
          {showKey ? <><EyeOff size={12} /> Hide secret key</> : <><Eye size={12} /> Reveal secret key</>}
        </button>
      </div>

      <div className="flex items-center gap-2 mt-3.5 pt-3 border-t border-dim">
        <button onClick={onEdit} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs"><Pencil size={13} /> Edit</button>
        <button onClick={onToggle} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs"><Power size={13} /> {active ? 'Disable' : 'Enable'}</button>
        <button onClick={onDelete} className="btn-secondary min-h-[40px] sm:min-h-0 !py-2 sm:!py-1.5 px-3 sm:!px-2.5 text-sm sm:text-xs !text-red-500 ml-auto"><Trash2 size={13} /> Delete</button>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-dim/50 px-2.5 py-2 text-center">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted">{label}</p>
      <p className="font-data font-bold text-sm text-primary leading-tight mt-0.5 truncate">{value}</p>
    </div>
  );
}

function KeyRow({ label, value, masked }: { label: string; value: string; masked: boolean }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted w-16 shrink-0">{label}</span>
      <code className="font-data text-[11px] text-secondary truncate">{masked ? '•'.repeat(Math.min(value.length, 22)) : value}</code>
    </div>
  );
}

/* ─── gateway add/edit modal ────────────────────────────────────────────── */
function GatewayModal({ mode, gw, onClose, onSave }: { mode: 'add' | 'edit'; gw: PaymentGateway | null; onClose: () => void; onSave: (d: GatewayDraft) => void }) {
  const [draft, setDraft] = useState<GatewayDraft>(
    gw ? { name: gw.name, kind: gw.kind, scope: gw.scope, status: gw.status, feePercent: gw.feePercent, publicKey: gw.publicKey, secretKey: gw.secretKey } : EMPTY_GATEWAY,
  );
  const set = <K extends keyof GatewayDraft>(k: K, v: GatewayDraft[K]) => setDraft(d => ({ ...d, [k]: v }));
  const valid = draft.name.trim().length > 0 && draft.publicKey.trim().length > 0 && draft.secretKey.trim().length > 0;

  return (
    <Modal open onClose={onClose} title={mode === 'add' ? 'Add payment gateway' : `Edit ${gw?.name}`}
      footer={<>
        <button onClick={onClose} className="btn-secondary !py-2 text-sm">Cancel</button>
        <button onClick={() => valid && onSave({ ...draft, name: draft.name.trim() })} disabled={!valid} className="btn-primary !py-2 text-sm disabled:opacity-40">
          <CheckCircle2 size={15} /> {mode === 'add' ? 'Add gateway' : 'Save changes'}
        </button>
      </>}>
      <div className="space-y-3.5">
        <Field label="Provider name">
          <input value={draft.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Paystack, Stripe, PayPal" className="input-field text-sm w-full" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <PlainSelect value={draft.kind} onChange={v => set('kind', v as GatewayKind)} options={KIND_OPTIONS.map(o => ({ v: o.v, label: o.label }))} />
          </Field>
          <Field label="Coverage">
            <PlainSelect value={draft.scope} onChange={v => set('scope', v as PaymentGateway['scope'])} options={[{ v: 'Local', label: 'Local (Nigeria)' }, { v: 'International', label: 'International' }]} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Transaction fee (%)">
            <input type="number" step="0.1" min="0" value={draft.feePercent}
              onChange={e => set('feePercent', Number(e.target.value))} className="input-field text-sm w-full" />
          </Field>
          <Field label="Status">
            <PlainSelect value={draft.status} onChange={v => set('status', v as PaymentGateway['status'])} options={[{ v: 'active', label: 'Active' }, { v: 'disabled', label: 'Disabled' }]} />
          </Field>
        </div>
        <Field label="API public key">
          <input value={draft.publicKey} onChange={e => set('publicKey', e.target.value)} placeholder="pk_live_…" className="input-field font-data text-sm w-full" />
        </Field>
        <Field label="API secret key">
          <input value={draft.secretKey} onChange={e => set('secretKey', e.target.value)} placeholder="sk_live_…" className="input-field font-data text-sm w-full" />
        </Field>
        <div className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 border border-amber-500/25 bg-amber-500/8">
          <KeyRound size={15} className="text-amber-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-secondary leading-snug">These keys authenticate {CURRENT_ADMIN.name}&apos;s platform with the provider. In this demo they are stored locally only — never paste real production secrets here.</p>
        </div>
      </div>
    </Modal>
  );
}

/* ─── shared form + table primitives (used across finance views) ────────── */
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5 block">{label}</span>
      {children}
    </label>
  );
}

export function PlainSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { v: string; label: string }[] }) {
  return (
    <div className="relative">
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none input-field text-sm w-full pr-8 cursor-pointer">
        {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
    </div>
  );
}

export function ThCell({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return <th className={`px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-muted whitespace-nowrap ${className}`}>{children}</th>;
}
export function TdCell({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-secondary align-middle ${className}`}>{children}</td>;
}

export function SelectFilter({ icon: Icon, value, onChange, options }: { icon: LucideIcon; value: string; onChange: (v: string) => void; options: { v: string; label: string }[] }) {
  return (
    <div className="relative">
      <Icon size={14} className="text-muted pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none h-9 pl-8 pr-8 rounded-xl border border-default bg-page text-sm text-primary outline-none cursor-pointer max-w-[220px] truncate">
        {options.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}
      </select>
      <ChevronDown size={14} className="text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
    </div>
  );
}
