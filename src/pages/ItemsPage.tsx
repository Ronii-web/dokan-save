import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowDownLeft,
  Download,
  Edit3,
  Plus,
  Printer,
  ScanBarcode,
  X,
} from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import {
  type Item,
  type StockHealthStatus,
  formatCurrency,
  formatQty,
  getItemHealthStatus,
  qtyToMilli,
  rupeesToPaise,
} from '../types/warehouse';
import { DynamicCustomFields } from '../components/DynamicCustomFields';
import { BarcodeScannerModal } from '../components/BarcodeScannerModal';
import { exportItemsCsv, printStockSheet } from '../services/exporters';

export const ItemsPage: React.FC = () => {
  const {
    repo,
    items,
    topics,
    units,
    racks,
    customFields,
    settings,
    profile,
    globalSearch,
    setGlobalSearch,
    itemHealthFilter,
    setItemHealthFilter,
    openMovementModal,
    refresh,
    showToast,
    t,
  } = useWarehouse();

  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [topicId, setTopicId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [rackId, setRackId] = useState('');
  const [qty, setQty] = useState('0');
  const [reorder, setReorder] = useState('5');
  const [maxQty, setMaxQty] = useState('');
  const [cost, setCost] = useState('0');
  const [supply, setSupply] = useState('0');
  const [packSize, setPackSize] = useState('');
  const [notes, setNotes] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string | number | boolean | null>>({});

  const topicMap = useMemo(() => new Map(topics.map((tp) => [tp.id, tp])), [topics]);
  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u.label])), [units]);
  const rackMap = useMemo(() => new Map(racks.map((r) => [r.id, r.code])), [racks]);
  const itemFields = useMemo(
    () => customFields.filter((f) => f.entityType === 'item'),
    [customFields],
  );
  const listFields = useMemo(() => itemFields.filter((f) => f.showInList), [itemFields]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (topicFilter !== 'all' && item.topicId !== topicFilter) return false;
      const status = getItemHealthStatus(item);
      if (itemHealthFilter !== 'all' && status !== itemHealthFilter) return false;
      if (q) {
        const tName = topicMap.get(item.topicId)?.name.toLowerCase() ?? '';
        const match =
          item.name.toLowerCase().includes(q) ||
          (item.sku?.toLowerCase().includes(q) ?? false) ||
          (item.barcode?.toLowerCase().includes(q) ?? false) ||
          tName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [items, globalSearch, topicFilter, itemHealthFilter, topicMap]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSku('');
    setBarcode('');
    setTopicId(topics[0]?.id ?? '');
    setUnitId(units[0]?.id ?? '');
    setRackId('');
    setQty('0');
    setReorder('5');
    setMaxQty('');
    setCost('0');
    setSupply('0');
    setPackSize('');
    setNotes('');
    setCustomValues({});
    setModalOpen(true);
  };

  const openEdit = (item: Item) => {
    setEditing(item);
    setName(item.name);
    setSku(item.sku ?? '');
    setBarcode(item.barcode ?? '');
    setTopicId(item.topicId);
    setUnitId(item.unitId);
    setRackId(item.rackId ?? '');
    setQty(formatQty(item.currentQtyMilli));
    setReorder(formatQty(item.reorderQtyMilli));
    setMaxQty(item.maxQtyMilli ? formatQty(item.maxQtyMilli) : '');
    setCost((item.costPricePaise / 100).toString());
    setSupply((item.supplyPricePaise / 100).toString());
    setPackSize(item.packSizeMilli ? formatQty(item.packSizeMilli) : '');
    setNotes(item.notes);
    setCustomValues({ ...item.customValues });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repo) return;
    try {
      repo.upsertItem({
        id: editing?.id,
        name,
        sku: sku || null,
        barcode: barcode || null,
        topicId,
        unitId,
        rackId: rackId || null,
        currentQtyMilli: qtyToMilli(Number(qty) || 0),
        reorderQtyMilli: qtyToMilli(Number(reorder) || 0),
        maxQtyMilli: maxQty ? qtyToMilli(Number(maxQty)) : null,
        costPricePaise: rupeesToPaise(Number(cost) || 0),
        supplyPricePaise: rupeesToPaise(Number(supply) || 0),
        packSizeMilli: packSize ? qtyToMilli(Number(packSize)) : null,
        customValues,
        notes,
      });
      refresh();
      setModalOpen(false);
      showToast(editing ? 'Item updated' : 'Item added');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save item', 'error');
    }
  };

  const badgeFor = (status: StockHealthStatus) => {
    if (status === 'out_of_stock') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (status === 'low_stock') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'overstock') return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  };

  const sym = profile?.currencySymbol ?? '₹';

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{t.navItems}</h1>
          <p className="text-xs text-slate-500">
            {filtered.length} of {items.length} active items
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {settings?.barcodeEnabled ? (
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="btn-secondary"
            >
              <ScanBarcode className="h-4 w-4" />
              {t.scanBarcode}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => exportItemsCsv(filtered, topics, units)}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            {t.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => profile && printStockSheet(profile, filtered, topics, units)}
            className="btn-secondary"
          >
            <Printer className="h-4 w-4" />
            {t.printStockSheet}
          </button>
          <button type="button" onClick={openAdd} className="btn-primary">
            <Plus className="h-4 w-4" />
            {t.addItem}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface flex flex-wrap items-center gap-2 p-3">
        <select
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">{t.all} {t.topics}</option>
          {topics.map((tp) => (
            <option key={tp.id} value={tp.id}>
              {tp.name}
            </option>
          ))}
        </select>

        <select
          value={itemHealthFilter}
          onChange={(e) => setItemHealthFilter(e.target.value as StockHealthStatus | 'all')}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
        >
          <option value="all">{t.all} Status</option>
          <option value="healthy">{t.healthy}</option>
          <option value="low_stock">{t.lowStock}</option>
          <option value="out_of_stock">{t.outOfStock}</option>
          <option value="overstock">{t.overstock}</option>
        </select>

        {(globalSearch || topicFilter !== 'all' || itemHealthFilter !== 'all') ? (
          <button
            type="button"
            onClick={() => {
              setGlobalSearch('');
              setTopicFilter('all');
              setItemHealthFilter('all');
            }}
            className="ml-auto text-xs font-semibold text-teal-700 hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {/* Table */}
      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">{t.topics}</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">{t.costPrice}</th>
                <th className="px-4 py-3 text-right">{t.unitPrice}</th>
                {listFields.map((f) => (
                  <th key={f.id} className="px-4 py-3">
                    {f.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6 + listFields.length}
                    className="px-4 py-12 text-center text-sm text-slate-400"
                  >
                    {t.noDataYet}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const tp = topicMap.get(item.topicId);
                  const unitLabel = unitMap.get(item.unitId) ?? 'pcs';
                  const status = getItemHealthStatus(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">
                          {item.sku ? `SKU: ${item.sku}` : ''}
                          {item.rackId && settings?.rackBinEnabled
                            ? `${item.sku ? ' · ' : ''}Rack ${rackMap.get(item.rackId) ?? ''}`
                            : ''}
                          {item.barcode ? ` · ${item.barcode}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold"
                          style={{
                            backgroundColor: `${tp?.colorHex ?? '#0F766E'}18`,
                            color: tp?.colorHex ?? '#0F766E',
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: tp?.colorHex ?? '#0F766E' }}
                          />
                          {tp?.name ?? 'General'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-block rounded-lg border px-2 py-0.5 text-xs font-bold ${badgeFor(status)}`}
                        >
                          {formatQty(item.currentQtyMilli)} {unitLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-medium text-slate-600">
                        {formatCurrency(item.costPricePaise, sym)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-slate-900">
                        {formatCurrency(item.supplyPricePaise, sym)}
                      </td>
                      {listFields.map((f) => (
                        <td key={f.id} className="px-4 py-3 text-xs text-slate-600">
                          {item.customValues[f.fieldKey] !== undefined &&
                          item.customValues[f.fieldKey] !== null
                            ? String(item.customValues[f.fieldKey])
                            : '—'}
                        </td>
                      ))}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openMovementModal('stock_in', item.id)}
                            className="rounded-lg bg-teal-50 p-1.5 text-teal-700 hover:bg-teal-100"
                            title={t.stockIn}
                          >
                            <ArrowDownLeft className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="rounded-lg bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                            title={t.editItem}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!repo) return;
                              repo.archiveItem(item.id);
                              refresh();
                              showToast(`Archived ${item.name}`);
                            }}
                            className="rounded-lg bg-slate-100 p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title={t.archive}
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? t.editItem : t.addItem}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-600">Item Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Miniket Rice 5kg / মিনিকেট চাল"
                    className="input-field"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">{t.topics}</span>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="input-field"
                  >
                    {topics.map((tp) => (
                      <option key={tp.id} value={tp.id}>
                        {tp.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">{t.unitsLabel}</span>
                  <select
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className="input-field"
                  >
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    {editing ? 'Current Stock' : 'Opening Stock'}
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    className="input-field"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">{t.reorderLevel}</span>
                  <input
                    type="number"
                    step="any"
                    value={reorder}
                    onChange={(e) => setReorder(e.target.value)}
                    className="input-field"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">{t.costPrice} ({sym})</span>
                  <input
                    type="number"
                    step="any"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="input-field"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">{t.unitPrice} ({sym})</span>
                  <input
                    type="number"
                    step="any"
                    value={supply}
                    onChange={(e) => setSupply(e.target.value)}
                    className="input-field"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">{t.sku}</span>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="input-field"
                  />
                </label>

                {settings?.barcodeEnabled ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t.barcode}</span>
                    <input
                      type="text"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      className="input-field"
                    />
                  </label>
                ) : null}

                {settings?.rackBinEnabled ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">{t.rackLocation}</span>
                    <select
                      value={rackId}
                      onChange={(e) => setRackId(e.target.value)}
                      className="input-field"
                    >
                      <option value="">-- Unassigned --</option>
                      {racks.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.code} — {r.label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Max Stock (optional)</span>
                  <input
                    type="number"
                    step="any"
                    value={maxQty}
                    onChange={(e) => setMaxQty(e.target.value)}
                    placeholder="For overstock alert"
                    className="input-field"
                  />
                </label>

                {settings?.packConversionEnabled ? (
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">Units per Pack/Carton</span>
                    <input
                      type="number"
                      step="any"
                      value={packSize}
                      onChange={(e) => setPackSize(e.target.value)}
                      placeholder="e.g. 24"
                      className="input-field"
                    />
                  </label>
                ) : null}
              </div>

              <DynamicCustomFields
                fields={itemFields}
                values={customValues}
                onChange={(k, v) => setCustomValues((prev) => ({ ...prev, [k]: v }))}
              />

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">{t.notes}</span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="input-field"
                />
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  {t.cancel}
                </button>
                <button type="submit" className="btn-primary">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          setGlobalSearch(code);
          const found = repo?.findItemByBarcode(code);
          if (found) showToast(`Found: ${found.name}`);
          else showToast(`Filtered by barcode: ${code}`);
        }}
      />
    </div>
  );
};
