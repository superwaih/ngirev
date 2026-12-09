'use client';

import { useMemo, useState } from 'react';
import { Plus, Download, PackagePlus, Pencil, Archive, ArchiveRestore } from 'lucide-react';
import { SectionCard, Pill, Table, Th, Td, SearchInput, FilterChips, Modal, EmptyState } from '@/components/super-admin/ui';
import { rowsToCsv, downloadCsv } from '@/components/super-admin/analytics';
import { useSuperAdmin } from '@/context/SuperAdminContext';
import { naira, STORE_CATEGORIES, type ProductItem, type StoreCategory } from '@/data/superAdminMock';
import { PRODUCT_META, marginPct } from './meta';

const FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  ...STORE_CATEGORIES.map(c => ({ key: c, label: c })),
];

type Draft = { name: string; sku: string; category: StoreCategory; price: string; cost: string; stock: string; reorderLevel: string };
const emptyDraft: Draft = { name: '', sku: '', category: 'Apparel', price: '', cost: '', stock: '', reorderLevel: '' };

export default function InventoryTab() {
  const { products, addProduct, updateProduct, restockProduct, archiveProduct, log } = useSuperAdmin();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [restock, setRestock] = useState<ProductItem | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter(p => {
      if (filter !== 'all' && p.category !== filter) return false;
      if (!needle) return true;
      return p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle);
    });
  }, [products, q, filter]);

  function openAdd() { setDraft(emptyDraft); setAdding(true); }
  function openEdit(p: ProductItem) {
    setDraft({ name: p.name, sku: p.sku, category: p.category, price: String(p.price), cost: String(p.cost), stock: String(p.stock), reorderLevel: String(p.reorderLevel) });
    setEditing(p);
  }

  const draftValid = draft.name.trim() && draft.sku.trim() && Number(draft.price) > 0;

  function saveDraft() {
    const patch = {
      name: draft.name.trim(), sku: draft.sku.trim().toUpperCase(), category: draft.category,
      price: Math.max(0, Number(draft.price) || 0), cost: Math.max(0, Number(draft.cost) || 0),
      stock: Math.max(0, Math.floor(Number(draft.stock) || 0)), reorderLevel: Math.max(0, Math.floor(Number(draft.reorderLevel) || 0)),
    };
    if (editing) {
      updateProduct(editing.id, patch);
      log('store_product:update', `${editing.id} · ${patch.name}`);
      setEditing(null);
    } else {
      addProduct(patch);
      log('store_product:create', `${patch.sku} · ${patch.name}`);
      setAdding(false);
    }
  }

  function doRestock() {
    if (!restock) return;
    const qty = Math.floor(Number(restockQty) || 0);
    if (qty !== 0) { restockProduct(restock.id, qty); log('store_inventory:restock', `${restock.id} ${qty > 0 ? '+' : ''}${qty} units`); }
    setRestock(null); setRestockQty('');
  }

  function toggleArchive(p: ProductItem) {
    const next = p.status !== 'archived';
    archiveProduct(p.id, next);
    log('store_product:archive', `${p.id} → ${next ? 'archived' : 'active'}`);
  }

  function exportCsv() {
    downloadCsv('store-inventory', rowsToCsv(products.map(p => ({
      SKU: p.sku, Name: p.name, Category: p.category, Price: p.price, Cost: p.cost,
      Margin: `${marginPct(p)}%`, Stock: p.stock, ReorderLevel: p.reorderLevel, Sold: p.sold, Status: p.status,
    }))));
  }

  const field = 'input-field !py-2 text-sm';
  const label = 'block text-[11px] font-bold uppercase tracking-widest text-muted mb-1.5';

  const productForm = (
    <div className="grid sm:grid-cols-2 gap-3">
      <div className="sm:col-span-2"><label className={label}>Product name</label><input className={field} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Field Reporter Cap" /></div>
      <div><label className={label}>SKU</label><input className={field} value={draft.sku} onChange={e => setDraft({ ...draft, sku: e.target.value })} placeholder="APP-CAP-FLD" /></div>
      <div><label className={label}>Category</label>
        <select className={field} value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value as StoreCategory })}>
          {STORE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div><label className={label}>Price (₦)</label><input type="number" className={field} value={draft.price} onChange={e => setDraft({ ...draft, price: e.target.value })} /></div>
      <div><label className={label}>Unit cost (₦)</label><input type="number" className={field} value={draft.cost} onChange={e => setDraft({ ...draft, cost: e.target.value })} /></div>
      <div><label className={label}>Stock on hand</label><input type="number" className={field} value={draft.stock} onChange={e => setDraft({ ...draft, stock: e.target.value })} /></div>
      <div><label className={label}>Reorder level</label><input type="number" className={field} value={draft.reorderLevel} onChange={e => setDraft({ ...draft, reorderLevel: e.target.value })} /></div>
    </div>
  );

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
        <SearchInput value={q} onChange={setQ} placeholder="Search product or SKU…" />
        <div className="flex-1" />
        <button onClick={exportCsv} className="btn-secondary !py-2 !px-3 text-xs shrink-0"><Download size={14} /> Export</button>
        <button onClick={openAdd} className="btn-primary !py-2 !px-3 text-xs shrink-0"><Plus size={14} /> Add product</button>
      </div>
      <div className="mb-4"><FilterChips options={FILTERS} value={filter} onChange={setFilter} /></div>

      <SectionCard noPad>
        {rows.length === 0 ? (
          <EmptyState title="No products found" sub="Try a different search or category." />
        ) : (
          <Table head={<><Th>Product</Th><Th>Category</Th><Th className="text-right">Price</Th><Th className="text-right">Margin</Th><Th className="text-right">Stock</Th><Th className="text-right">Sold</Th><Th>Status</Th><Th className="text-right">Actions</Th></>}>
            {rows.map(p => (
              <tr key={p.id} className="hover:bg-dim/40">
                <Td><span className="font-semibold text-primary block">{p.name}</span><span className="text-[10px] text-muted font-data">{p.sku}</span></Td>
                <Td className="text-xs">{p.category}</Td>
                <Td className="text-right font-data">{naira(p.price)}</Td>
                <Td className="text-right font-data text-secondary">{marginPct(p)}%</Td>
                <Td className="text-right font-data font-bold text-primary">{p.stock}<span className="block text-[10px] text-muted font-sans">≤{p.reorderLevel} low</span></Td>
                <Td className="text-right font-data">{p.sold.toLocaleString()}</Td>
                <Td><Pill cls={PRODUCT_META[p.status].cls}>{PRODUCT_META[p.status].label}</Pill></Td>
                <Td className="text-right whitespace-nowrap">
                  <button disabled={p.status === 'archived'} onClick={() => { setRestock(p); setRestockQty(''); }} className="btn-secondary !py-1.5 !px-2 text-xs mr-1 disabled:opacity-40 disabled:cursor-not-allowed" title={p.status === 'archived' ? 'Restore to restock' : 'Restock'}><PackagePlus size={13} /></button>
                  <button onClick={() => openEdit(p)} className="btn-secondary !py-1.5 !px-2 text-xs mr-1" title="Edit"><Pencil size={13} /></button>
                  <button onClick={() => toggleArchive(p)} className="btn-secondary !py-1.5 !px-2 text-xs" title={p.status === 'archived' ? 'Restore' : 'Archive'}>{p.status === 'archived' ? <ArchiveRestore size={13} /> : <Archive size={13} />}</button>
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </SectionCard>

      {restock && (
        <Modal open onClose={() => setRestock(null)} title={`Restock — ${restock.name}`}
          footer={<><button onClick={() => setRestock(null)} className="btn-secondary !py-2 text-sm">Cancel</button><button onClick={doRestock} className="btn-primary !py-2 text-sm"><PackagePlus size={15} /> Update stock</button></>}>
          <p className="text-xs text-muted mb-3">Current stock: <strong className="text-primary font-data">{restock.stock}</strong> units · reorder level {restock.reorderLevel}. Enter units to add (use a negative number to remove).</p>
          <label className={label}>Adjust by</label>
          <input type="number" autoFocus className={field} value={restockQty} onChange={e => setRestockQty(e.target.value)} placeholder="e.g. 100" />
          {restockQty !== '' && <p className="text-xs text-secondary mt-2">New stock will be <strong className="text-primary font-data">{Math.max(0, restock.stock + Math.floor(Number(restockQty) || 0))}</strong> units.</p>}
        </Modal>
      )}

      {(adding || editing) && (
        <Modal open wide onClose={() => { setAdding(false); setEditing(null); }} title={editing ? `Edit — ${editing.name}` : 'Add product'}
          footer={<><button onClick={() => { setAdding(false); setEditing(null); }} className="btn-secondary !py-2 text-sm">Cancel</button><button disabled={!draftValid} onClick={saveDraft} className="btn-primary !py-2 text-sm disabled:opacity-50">{editing ? 'Save changes' : 'Add product'}</button></>}>
          {productForm}
        </Modal>
      )}
    </>
  );
}
