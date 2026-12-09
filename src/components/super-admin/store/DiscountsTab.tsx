'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Tag, Power } from 'lucide-react';
import { SectionCard, Pill, Table, Th, Td, Modal, EmptyState } from '@/components/super-admin/ui';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira, type DiscountItem, type DiscountKind } from '@/data/superAdminMock';

type Draft = { code: string; kind: DiscountKind; value: string; maxUses: string; note: string; active: boolean };
const emptyDraft: Draft = { code: '', kind: 'percent', value: '', maxUses: '', note: '', active: true };

const ACTIVE = 'bg-green-500/12 text-green-600 dark:text-green-400 border border-green-500/25';
const OFF = 'bg-zinc-500/12 text-zinc-600 dark:text-zinc-400 border border-zinc-500/25';

export default function DiscountsTab() {
  const { discounts, addDiscount, updateDiscount, deleteDiscount, toggleDiscount, log } = useSuperAdmin();
  const [editing, setEditing] = useState<DiscountItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [confirmDel, setConfirmDel] = useState<DiscountItem | null>(null);

  function openAdd() { setDraft(emptyDraft); setAdding(true); }
  function openEdit(d: DiscountItem) {
    setDraft({ code: d.code, kind: d.kind, value: String(d.value), maxUses: String(d.maxUses), note: d.note, active: d.active });
    setEditing(d);
  }

  const draftValid = draft.code.trim() && Number(draft.value) > 0;

  function save() {
    const patch = {
      code: draft.code.trim().toUpperCase(), kind: draft.kind,
      value: Math.max(0, Number(draft.value) || 0), maxUses: Math.max(0, Math.floor(Number(draft.maxUses) || 0)),
      note: draft.note.trim(), active: draft.active,
    };
    if (editing) { updateDiscount(editing.id, patch); log('store_discount:update', `${patch.code}`); setEditing(null); }
    else { addDiscount(patch); log('store_discount:create', `${patch.code}`); setAdding(false); }
  }

  function fmtValue(d: DiscountItem) { return d.kind === 'percent' ? `${d.value}% off` : `${naira(d.value)} off`; }

  const field = 'input-field !py-2 text-sm';
  const label = 'block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5';

  const form = (
    <div className="grid sm:grid-cols-2 gap-3">
      <div><label className={label}>Code</label><input className={field} value={draft.code} onChange={e => setDraft({ ...draft, code: e.target.value })} placeholder="VOTE2027" /></div>
      <div><label className={label}>Type</label>
        <select className={field} value={draft.kind} onChange={e => setDraft({ ...draft, kind: e.target.value as DiscountKind })}>
          <option value="percent">Percentage off</option>
          <option value="fixed">Fixed amount off</option>
        </select>
      </div>
      <div><label className={label}>{draft.kind === 'percent' ? 'Percent (%)' : 'Amount (₦)'}</label><input type="number" className={field} value={draft.value} onChange={e => setDraft({ ...draft, value: e.target.value })} /></div>
      <div><label className={label}>Max uses (0 = unlimited)</label><input type="number" className={field} value={draft.maxUses} onChange={e => setDraft({ ...draft, maxUses: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className={label}>Note</label><input className={field} value={draft.note} onChange={e => setDraft({ ...draft, note: e.target.value })} placeholder="Internal description" /></div>
      <label className="sm:col-span-2 flex items-center gap-2 text-sm text-secondary cursor-pointer"><input type="checkbox" checked={draft.active} onChange={e => setDraft({ ...draft, active: e.target.checked })} className="accent-accent w-4 h-4" /> Active immediately</label>
    </div>
  );

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted">Promo codes applied at checkout on the public store.</p>
        <button onClick={openAdd} className="btn-primary !py-2 !px-3 text-xs"><Plus size={14} /> Create code</button>
      </div>

      <SectionCard noPad>
        {discounts.length === 0 ? (
          <EmptyState icon={Tag} title="No discount codes" sub="Create your first promo code to get started." />
        ) : (
          <Table head={<><Th>Code</Th><Th>Value</Th><Th>Usage</Th><Th>Note</Th><Th>Status</Th><Th className="text-right">Actions</Th></>}>
            {discounts.map(d => (
              <tr key={d.id} className="hover:bg-dim/40">
                <Td className="font-data font-bold text-primary">{d.code}</Td>
                <Td className="text-sm">{fmtValue(d)}</Td>
                <Td className="font-data text-xs">{d.uses.toLocaleString()}{d.maxUses > 0 && <span className="text-muted"> / {d.maxUses.toLocaleString()}</span>}</Td>
                <Td className="text-xs max-w-[260px]"><span className="line-clamp-1 text-secondary">{d.note}</span></Td>
                <Td><Pill cls={d.active ? ACTIVE : OFF}>{d.active ? 'Active' : 'Inactive'}</Pill></Td>
                <Td className="text-right whitespace-nowrap">
                  <button onClick={() => toggleDiscount(d.id)} className="btn-secondary !py-1.5 !px-2 text-xs mr-1" title={d.active ? 'Disable' : 'Enable'}><Power size={13} /></button>
                  <button onClick={() => openEdit(d)} className="btn-secondary !py-1.5 !px-2 text-xs mr-1" title="Edit"><Pencil size={13} /></button>
                  <button onClick={() => setConfirmDel(d)} className="btn-secondary !py-1.5 !px-2 text-xs" title="Delete"><Trash2 size={13} /></button>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </SectionCard>

      {(adding || editing) && (
        <Modal open wide onClose={() => { setAdding(false); setEditing(null); }} title={editing ? `Edit — ${editing.code}` : 'Create discount code'}
          footer={<><button onClick={() => { setAdding(false); setEditing(null); }} className="btn-secondary !py-2 text-sm">Cancel</button><button disabled={!draftValid} onClick={save} className="btn-primary !py-2 text-sm disabled:opacity-50">{editing ? 'Save changes' : 'Create code'}</button></>}>
          {form}
        </Modal>
      )}

      {confirmDel && (
        <Modal open onClose={() => setConfirmDel(null)} title="Delete discount code"
          footer={<><button onClick={() => setConfirmDel(null)} className="btn-secondary !py-2 text-sm">Cancel</button><button onClick={() => { deleteDiscount(confirmDel.id); log('store_discount:delete', confirmDel.code); setConfirmDel(null); }} className="btn-primary !py-2 text-sm"><Trash2 size={15} /> Delete</button></>}>
          <p className="text-sm text-secondary">Delete <strong className="text-primary font-data">{confirmDel.code}</strong>? This cannot be undone.</p>
        </Modal>
      )}
    </>
  );
}
