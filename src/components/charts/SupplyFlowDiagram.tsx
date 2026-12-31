import React from 'react';
import { ArrowRight, Store, Truck, Warehouse } from 'lucide-react';
import { formatRupeesCompact, type SupplyFlowData } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

export const SupplyFlowDiagram: React.FC<{ data: SupplyFlowData }> = ({ data }) => {
  const { t, profile } = useWarehouse();
  const sym = profile?.currencySymbol ?? '₹';

  return (
    <div className="card-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{t.chartSupplyFlow}</h3>
        <span className="text-xs text-slate-500">
          In: <strong className="text-teal-700">{formatRupeesCompact(data.totalInValueRupees, sym)}</strong> · Out:{' '}
          <strong className="text-amber-700">{formatRupeesCompact(data.totalOutValueRupees, sym)}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-11">
        {/* Suppliers */}
        <div className="space-y-2 lg:col-span-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-700">
            <Truck className="h-3.5 w-3.5" />
            {t.suppliers}
          </div>
          {data.suppliers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-400">
              {t.noDataYet}
            </div>
          ) : (
            data.suppliers.map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between rounded-xl border border-teal-200/70 bg-teal-50/70 px-3 py-2 text-xs"
              >
                <span className="truncate font-semibold text-teal-950">{s.name}</span>
                <span className="ml-2 shrink-0 font-bold text-teal-700">
                  {formatRupeesCompact(s.valueRupees, sym)}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Connector + Warehouse Hub */}
        <div className="flex flex-col items-center justify-center gap-2 lg:col-span-3">
          <div className="flex items-center gap-2 text-teal-600 lg:w-full lg:justify-center">
            <ArrowRight className="hidden h-5 w-5 lg:block" />
            <div className="flex flex-col items-center rounded-2xl border-2 border-teal-700 bg-teal-700 px-4 py-3 text-center text-white shadow-md">
              <Warehouse className="mb-1 h-5 w-5" />
              <div className="max-w-[130px] truncate text-xs font-bold">
                {profile?.name || 'Dokan-Save'}
              </div>
              <div className="text-[10px] text-teal-100">Central Stock</div>
            </div>
            <ArrowRight className="hidden h-5 w-5 text-amber-600 lg:block" />
          </div>
        </div>

        {/* Buyers */}
        <div className="space-y-2 lg:col-span-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700">
            <Store className="h-3.5 w-3.5" />
            {t.buyers}
          </div>
          {data.buyers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-400">
              {t.noDataYet}
            </div>
          ) : (
            data.buyers.map((b) => (
              <div
                key={b.name}
                className="flex items-center justify-between rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs"
              >
                <span className="truncate font-semibold text-amber-950">{b.name}</span>
                <span className="ml-2 shrink-0 font-bold text-amber-700">
                  {formatRupeesCompact(b.valueRupees, sym)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
