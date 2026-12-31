import React, { useState } from 'react';
import { Grid3X3 } from 'lucide-react';
import { formatQty, type Item, type RackUtilizationRow } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

export const RackVisualMap: React.FC<{ racks: RackUtilizationRow[] }> = ({ racks }) => {
  const { items, units, t, openMovementModal } = useWarehouse();
  const [selectedRackId, setSelectedRackId] = useState<string | null>(null);
  const unitMap = new Map(units.map((u) => [u.id, u.label]));

  const selectedRack = racks.find((r) => r.rackId === selectedRackId) ?? null;
  const rackItems: Item[] = selectedRack
    ? items.filter((i) => i.rackId === selectedRack.rackId)
    : [];

  const statusStyles: Record<RackUtilizationRow['status'], string> = {
    empty: 'border-slate-200 bg-slate-50 text-slate-500',
    normal: 'border-teal-200 bg-teal-50/80 text-teal-900',
    near_full: 'border-blue-200 bg-blue-50/80 text-blue-900',
    alert: 'border-rose-300 bg-rose-50 text-rose-900',
  };

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Grid3X3 className="h-4 w-4 text-teal-700" />
          {t.chartRackMap}
        </h3>
        <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">Empty</span>
          <span className="rounded bg-teal-100 px-1.5 py-0.5 text-teal-800">Normal</span>
          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-800">Near Full</span>
          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-800">Low Alert</span>
        </div>
      </div>

      {racks.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
          Add racks/shelves in Customize → Rack Locations to visualize your shop or godown map.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {racks.map((r) => (
              <button
                key={r.rackId}
                type="button"
                onClick={() =>
                  setSelectedRackId((prev) => (prev === r.rackId ? null : r.rackId))
                }
                className={`rounded-xl border-2 p-3 text-left transition hover:shadow-md ${
                  statusStyles[r.status]
                } ${selectedRackId === r.rackId ? 'ring-2 ring-slate-900/20' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold">{r.code}</span>
                  <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-bold">
                    Zone {r.zone}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-xs font-medium opacity-85">{r.label}</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                  <div
                    className={`h-full rounded-full ${
                      r.status === 'alert'
                        ? 'bg-rose-500'
                        : r.status === 'near_full'
                          ? 'bg-blue-600'
                          : 'bg-teal-600'
                    }`}
                    style={{ width: `${Math.max(r.usedUnits > 0 ? 5 : 0, r.fillPercent)}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] font-semibold">
                  <span>{r.itemCount} items</span>
                  <span>{r.fillPercent}%</span>
                </div>
              </button>
            ))}
          </div>

          {selectedRack ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-900">
                  {selectedRack.code} — {selectedRack.label} ({rackItems.length} items)
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRackId(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Close
                </button>
              </div>
              {rackItems.length === 0 ? (
                <div className="text-xs text-slate-400">No items assigned to this rack yet.</div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {rackItems.map((it) => (
                    <div
                      key={it.id}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs shadow-sm"
                    >
                      <span className="truncate font-semibold text-slate-800">{it.name}</span>
                      <div className="ml-2 flex items-center gap-2">
                        <span className="font-bold text-slate-700">
                          {formatQty(it.currentQtyMilli)} {unitMap.get(it.unitId) ?? ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => openMovementModal('stock_in', it.id)}
                          className="text-teal-700 hover:underline"
                        >
                          +In
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
};
