import React from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { AbcMoverRow } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

const TIER_COLORS: Record<AbcMoverRow['tier'], string> = {
  A: '#0F766E',
  B: '#2563EB',
  C: '#D97706',
  DEAD: '#E11D48',
};

export const AbcDeadStockChart: React.FC<{
  fastMovers: AbcMoverRow[];
  deadStock: AbcMoverRow[];
}> = ({ fastMovers, deadStock }) => {
  const { t, profile } = useWarehouse();
  const sym = profile?.currencySymbol ?? '₹';

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{t.chartAbc}</h3>
        <div className="flex items-center gap-2 text-[11px] font-semibold">
          <span className="rounded bg-teal-50 px-1.5 py-0.5 text-teal-800">A: Top 70%</span>
          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-800">B: Next 20%</span>
          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">C: Slow</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 text-xs font-semibold text-slate-500">{t.fastMovers}</div>
          {fastMovers.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
              {t.noDataYet}
            </div>
          ) : (
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fastMovers.slice(0, 6)} layout="vertical" margin={{ left: 4, right: 12 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    tick={{ fontSize: 10, fill: '#334155' }}
                  />
                  <Tooltip
                    formatter={(v) => [`${sym}${Number(v).toLocaleString('en-IN')}`, 'Dispatched']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Bar dataKey="dispatchedValueRupees" radius={[0, 5, 5, 0]}>
                    {fastMovers.slice(0, 6).map((m) => (
                      <Cell key={m.itemId} fill={TIER_COLORS[m.tier]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold text-rose-600">
            {t.deadStock} ({deadStock.length})
          </div>
          {deadStock.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 text-xs font-medium text-emerald-700">
              Great! No idle dead stock found.
            </div>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {deadStock.map((item) => (
                <div
                  key={item.itemId}
                  className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/50 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-slate-800">{item.name}</div>
                    <div className="text-[11px] text-slate-500">{item.topicName}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-bold text-rose-700">
                      {item.currentUnits} {item.unitLabel}
                    </div>
                    <div className="text-[10px] text-rose-500">0 out</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
