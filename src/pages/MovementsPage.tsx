import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import { type MovementType, formatCurrency, formatQty } from '../types/warehouse';
import { exportMovementsCsv, printDispatchChallan } from '../services/exporters';

export const MovementsPage: React.FC = () => {
  const { repo, movements, profile, openMovementModal, refresh, showToast, t } = useWarehouse();
  const [typeFilter, setTypeFilter] = useState<MovementType | 'all'>('all');

  const filtered = useMemo(
    () =>
      typeFilter === 'all'
        ? movements
        : movements.filter((m) => m.movementType === typeFilter),
    [movements, typeFilter],
  );

  const sym = profile?.currencySymbol ?? '₹';

  const typeBadge = (type: MovementType) => {
    if (type === 'stock_in') return 'bg-teal-50 text-teal-800 border-teal-200';
    if (type === 'stock_out') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (type === 'reversal') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{t.navMovements}</h1>
          <p className="text-xs text-slate-500">Append-only audit ledger — corrections use reversals</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportMovementsCsv(filtered)}
            className="btn-secondary"
          >
            <Download className="h-4 w-4" />
            {t.exportCsv}
          </button>
          <button
            type="button"
            onClick={() => openMovementModal('stock_in')}
            className="btn-primary"
          >
            <ArrowDownLeft className="h-4 w-4" />
            {t.stockIn}
          </button>
          <button
            type="button"
            onClick={() => openMovementModal('stock_out')}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
          >
            <ArrowUpRight className="h-4 w-4" />
            {t.stockOut}
          </button>
          <button
            type="button"
            onClick={() => openMovementModal('adjustment')}
            className="btn-secondary"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t.adjustStock}
          </button>
        </div>
      </div>

      <div className="card-surface flex flex-wrap gap-1.5 p-2">
        {(['all', 'stock_in', 'stock_out', 'adjustment', 'reversal'] as const).map((tp) => (
          <button
            key={tp}
            type="button"
            onClick={() => setTypeFilter(tp)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              typeFilter === tp
                ? 'bg-teal-700 text-white'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tp === 'all'
              ? t.all
              : tp === 'stock_in'
                ? t.stockIn
                : tp === 'stock_out'
                  ? t.stockOut
                  : tp === 'adjustment'
                    ? t.adjustStock
                    : t.reversed}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card-surface py-12 text-center text-sm text-slate-400">
            {t.noDataYet}
          </div>
        ) : (
          filtered.map((m) => {
            const totalPaise = m.items.reduce((sum, line) => {
              const rate = m.movementType === 'stock_in' ? line.unitCostPaise : line.unitPricePaise;
              return sum + Math.round((Math.abs(line.qtyDeltaMilli) * rate) / 1000);
            }, 0);

            return (
              <div key={m.id} className="card-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-xs font-bold uppercase ${typeBadge(
                          m.movementType,
                        )}`}
                      >
                        {m.movementType.replace('_', ' ')}
                      </span>
                      {m.isReversed ? (
                        <span className="rounded-lg bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {t.reversed}
                        </span>
                      ) : null}
                      {m.referenceNo ? (
                        <span className="text-xs font-semibold text-slate-700">
                          Ref: {m.referenceNo}
                        </span>
                      ) : null}
                      {m.partyName ? (
                        <span className="text-xs text-slate-500">· {m.partyName}</span>
                      ) : null}
                      {m.reasonTag ? (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {m.reasonTag}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 text-xs text-slate-400">
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {totalPaise > 0 && m.movementType !== 'adjustment' ? (
                      <span className="text-sm font-bold text-slate-900">
                        {formatCurrency(totalPaise, sym)}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => profile && printDispatchChallan(profile, m)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      {t.printChallan}
                    </button>
                    {m.movementType !== 'reversal' && !m.isReversed ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (!repo) return;
                          if (!window.confirm(t.confirmReverse)) return;
                          try {
                            repo.reverseMovement(m.id);
                            refresh();
                            showToast('Auditable reversal entry recorded');
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Cannot reverse movement',
                              'error',
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        {t.reverse}
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70">
                  {m.items.map((line) => (
                    <div
                      key={line.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800">
                        {line.itemName}
                        {line.batchNo ? (
                          <span className="ml-1.5 font-normal text-slate-500">
                            (Batch: {line.batchNo})
                          </span>
                        ) : null}
                      </span>
                      <span
                        className={`font-bold ${
                          line.qtyDeltaMilli >= 0 ? 'text-teal-700' : 'text-amber-700'
                        }`}
                      >
                        {line.qtyDeltaMilli >= 0 ? '+' : ''}
                        {formatQty(line.qtyDeltaMilli)} {line.unitLabel}
                      </span>
                    </div>
                  ))}
                </div>
                {m.notes ? <p className="mt-2 text-xs text-slate-500">Note: {m.notes}</p> : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
