import React from 'react';
import { AlertTriangle, ArrowDownLeft } from 'lucide-react';
import { formatQty, type ReorderAlertRow } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

export const ReorderProgressList: React.FC<{ alerts: ReorderAlertRow[] }> = ({ alerts }) => {
  const { t, openMovementModal } = useWarehouse();

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          {t.chartReorder}
        </h3>
        <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
          {alerts.length} alerts
        </span>
      </div>

      {alerts.length === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 text-xs font-semibold text-emerald-700">
          All items are comfortably stocked above reorder levels!
        </div>
      ) : (
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {alerts.map((row) => {
            const pct = Math.max(2, Math.round(row.ratio * 100));
            const isOut = row.status === 'out_of_stock';
            return (
              <div
                key={row.itemId}
                className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">{row.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {row.topicName} · Current: <strong>{formatQty(row.currentQtyMilli)}</strong> / Reorder:{' '}
                      {formatQty(row.reorderQtyMilli)} {row.unitLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openMovementModal('stock_in', row.itemId)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <ArrowDownLeft className="h-3.5 w-3.5" />
                    {t.restock}
                  </button>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isOut ? 'bg-rose-600' : 'bg-amber-500'
                    }`}
                    style={{ width: `${isOut ? 4 : pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
