import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, ScanBarcode, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import { DynamicCustomFields } from './DynamicCustomFields';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import { formatQty, qtyToMilli, rupeesToPaise } from '../types/warehouse';

interface DraftLine {
  itemId: string;
  qty: string;
  rate: string;
  batchNo: string;
  expiryDate: string;
}

export const QuickMovementModal: React.FC = () => {
  const {
    repo,
    movementModal,
    closeMovementModal,
    items,
    units,
    parties,
    settings,
    customFields,
    refresh,
    showToast,
    t,
  } = useWarehouse();

  const [partyId, setPartyId] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [reasonTag, setReasonTag] = useState('');
  const [notes, setNotes] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string | number | boolean | null>>({});
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const movementFields = useMemo(
    () => customFields.filter((f) => f.entityType === 'movement'),
    [customFields],
  );
  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u.label])), [units]);
  const itemMap = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const filteredParties = useMemo(() => {
    if (movementModal.type === 'stock_in') {
      return parties.filter((p) => p.partyType === 'supplier' || p.partyType === 'both');
    }
    if (movementModal.type === 'stock_out') {
      return parties.filter((p) => p.partyType === 'buyer' || p.partyType === 'both');
    }
    return parties;
  }, [parties, movementModal.type]);

  useEffect(() => {
    if (!movementModal.open) return;
    setError(null);
    setPartyId('');
    setReferenceNo('');
    setReasonTag(movementModal.type === 'adjustment' ? settings?.adjustmentReasons[0] ?? 'Physical Recount' : '');
    setNotes('');
    setCustomValues({});

    const firstId = movementModal.preselectedItemId ?? items[0]?.id ?? '';
    const firstItem = items.find((i) => i.id === firstId);
    const defaultRate = firstItem
      ? ((movementModal.type === 'stock_in' ? firstItem.costPricePaise : firstItem.supplyPricePaise) / 100).toString()
      : '';

    setLines(
      firstId
        ? [{ itemId: firstId, qty: '1', rate: defaultRate, batchNo: '', expiryDate: '' }]
        : [],
    );
  }, [movementModal.open, movementModal.type, movementModal.preselectedItemId, items, settings]);

  if (!movementModal.open || !repo) return null;

  const isIn = movementModal.type === 'stock_in';
  const isOut = movementModal.type === 'stock_out';
  const isAdj = movementModal.type === 'adjustment';

  const handleItemChange = (idx: number, nextItemId: string) => {
    const chosen = itemMap.get(nextItemId);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              itemId: nextItemId,
              rate: chosen
                ? ((isIn ? chosen.costPricePaise : chosen.supplyPricePaise) / 100).toString()
                : '',
            }
          : l,
      ),
    );
  };

  const handleBarcodeDetected = (code: string) => {
    const matched = repo.findItemByBarcode(code);
    if (!matched) {
      showToast(`No item found for barcode: ${code}`, 'error');
      return;
    }
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.itemId === matched.id);
      if (existingIdx >= 0) {
        return prev.map((l, i) =>
          i === existingIdx ? { ...l, qty: String((Number(l.qty) || 0) + 1) } : l,
        );
      }
      return [
        ...prev,
        {
          itemId: matched.id,
          qty: '1',
          rate: ((isIn ? matched.costPricePaise : matched.supplyPricePaise) / 100).toString(),
          batchNo: '',
          expiryDate: '',
        },
      ];
    });
    showToast(`Added ${matched.name}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (lines.length === 0) {
      setError('Add at least one item first.');
      return;
    }
    try {
      const parsedLines = lines.map((l) => {
        const qtyNum = Number(l.qty);
        if (!Number.isFinite(qtyNum) || qtyNum === 0) {
          throw new Error('Please enter valid quantities for all rows.');
        }
        const rateNum = Number(l.rate);
        return {
          itemId: l.itemId,
          qtyMilli: qtyToMilli(qtyNum),
          unitCostPaise: isIn && Number.isFinite(rateNum) ? rupeesToPaise(rateNum) : undefined,
          unitPricePaise: isOut && Number.isFinite(rateNum) ? rupeesToPaise(rateNum) : undefined,
          batchNo: l.batchNo || undefined,
          expiryDate: l.expiryDate || null,
        };
      });

      const payload = {
        partyId: partyId || null,
        referenceNo,
        reasonTag,
        notes,
        customValues,
        lines: parsedLines,
      };

      if (isIn) repo.recordStockIn(payload);
      else if (isOut) repo.recordStockOut(payload);
      else repo.recordAdjustment(payload);

      refresh();
      showToast(t.movementSaved);
      closeMovementModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save stock movement.');
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div
          className={`flex items-center justify-between px-5 py-4 text-white ${
            isIn ? 'bg-teal-700' : isOut ? 'bg-amber-600' : 'bg-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isIn ? (
              <ArrowDownLeft className="h-5 w-5" />
            ) : isOut ? (
              <ArrowUpRight className="h-5 w-5" />
            ) : (
              <SlidersHorizontal className="h-5 w-5" />
            )}
            <div>
              <h2 className="text-base font-bold">
                {isIn ? t.stockIn : isOut ? t.stockOut : t.adjustStock}
              </h2>
              <p className="text-xs text-white/80">
                {isIn
                  ? 'Receive stock into your shop or godown'
                  : isOut
                    ? 'Dispatch or sell stock with live guardrails'
                    : 'Use +qty to add, or -qty to subtract'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeMovementModal}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          ) : null}

          {items.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              No items yet. Add at least one item in <strong>Items</strong> before recording stock movements.
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {!isAdj ? (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">{t.party}</span>
                <select
                  value={partyId}
                  onChange={(e) => setPartyId(e.target.value)}
                  className="input-field"
                >
                  <option value="">-- Direct / Counter --</option>
                  {filteredParties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">{t.reasonTag}</span>
                <select
                  value={reasonTag}
                  onChange={(e) => setReasonTag(e.target.value)}
                  className="input-field"
                >
                  {(settings?.adjustmentReasons ?? ['Physical Recount']).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">{t.referenceNo}</span>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder={isIn ? 'e.g. INV-204' : isOut ? 'e.g. CH-109' : 'e.g. AUDIT-01'}
                className="input-field"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Item Lines
              </span>
              {settings?.barcodeEnabled ? (
                <button
                  type="button"
                  onClick={() => setScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  <ScanBarcode className="h-3.5 w-3.5" />
                  {t.scanBarcode}
                </button>
              ) : null}
            </div>

            {lines.map((line, idx) => {
              const item = itemMap.get(line.itemId);
              const unitLabel = item ? unitMap.get(item.unitId) ?? 'pcs' : '';
              const qtyNum = Number(line.qty) || 0;
              const projectedMilli = item
                ? item.currentQtyMilli + (isOut ? -qtyToMilli(qtyNum) : qtyToMilli(qtyNum))
                : 0;
              const warnNegative = item && projectedMilli < 0;

              return (
                <div
                  key={`${line.itemId}-${idx}`}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <select
                      value={line.itemId}
                      onChange={(e) => handleItemChange(idx, e.target.value)}
                      className="input-field sm:col-span-6"
                    >
                      {items.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} ({formatQty(it.currentQtyMilli)} {unitMap.get(it.unitId) ?? ''})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="any"
                      value={line.qty}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, qty: e.target.value } : l)),
                        )
                      }
                      placeholder={isAdj ? '+/- qty' : t.quantity}
                      className="input-field sm:col-span-2"
                    />
                    {!isAdj ? (
                      <input
                        type="number"
                        step="any"
                        value={line.rate}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) => (i === idx ? { ...l, rate: e.target.value } : l)),
                          )
                        }
                        placeholder="₹ Rate"
                        className="input-field sm:col-span-3"
                      />
                    ) : (
                      <div className="flex items-center px-2 text-xs text-slate-500 sm:col-span-3">
                        {unitLabel}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                      aria-label="Remove line"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {item ? (
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 text-xs ${
                        warnNegative ? 'font-semibold text-rose-600' : 'text-slate-600'
                      }`}
                    >
                      <span>
                        Stock after save: <strong>{formatQty(item.currentQtyMilli)}</strong> →{' '}
                        <strong>{formatQty(projectedMilli)}</strong> {unitLabel}
                      </span>
                      {warnNegative ? <span>{t.insufficientStock}!</span> : null}
                    </div>
                  ) : null}

                  {settings?.batchExpiryEnabled && isIn ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <input
                        type="text"
                        placeholder={t.batchNo}
                        value={line.batchNo}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) => (i === idx ? { ...l, batchNo: e.target.value } : l)),
                          )
                        }
                        className="input-field"
                      />
                      <input
                        type="date"
                        value={line.expiryDate}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((l, i) => (i === idx ? { ...l, expiryDate: e.target.value } : l)),
                          )
                        }
                        className="input-field"
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}

            {items.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  const next = items[0];
                  setLines((prev) => [
                    ...prev,
                    {
                      itemId: next.id,
                      qty: '1',
                      rate: ((isIn ? next.costPricePaise : next.supplyPricePaise) / 100).toString(),
                      batchNo: '',
                      expiryDate: '',
                    },
                  ]);
                }}
                className="btn-secondary w-full py-2 text-xs"
              >
                <Plus className="h-4 w-4" />
                {t.addLine}
              </button>
            ) : null}
          </div>

          <DynamicCustomFields
            fields={movementFields}
            values={customValues}
            onChange={(key, val) => setCustomValues((prev) => ({ ...prev, [key]: val }))}
          />

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-600">{t.notes}</span>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note or remark..."
              className="input-field"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={closeMovementModal} className="btn-secondary">
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={items.length === 0 || lines.length === 0}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition disabled:opacity-50 ${
                isIn
                  ? 'bg-teal-700 hover:bg-teal-800'
                  : isOut
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-slate-800 hover:bg-slate-900'
              }`}
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleBarcodeDetected}
      />
    </div>
  );
};
