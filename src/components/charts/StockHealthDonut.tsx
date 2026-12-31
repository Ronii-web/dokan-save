import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { StockHealthStats, StockHealthStatus } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

interface StockHealthDonutProps {
  stats: StockHealthStats;
  onSelectStatus?: (status: StockHealthStatus) => void;
}

export const StockHealthDonut: React.FC<StockHealthDonutProps> = ({ stats, onSelectStatus }) => {
  const { t } = useWarehouse();

  const allRows: Array<{ name: string; value: number; color: string; status: StockHealthStatus }> = [
    { name: t.healthy, value: stats.healthy, color: '#0F766E', status: 'healthy' },
    { name: t.lowStock, value: stats.lowStock, color: '#D97706', status: 'low_stock' },
    { name: t.outOfStock, value: stats.outOfStock, color: '#E11D48', status: 'out_of_stock' },
    { name: t.overstock, value: stats.overstock, color: '#2563EB', status: 'overstock' },
    { name: t.expiringSoon, value: stats.expiringSoon, color: '#7C3AED', status: 'expiring_soon' },
  ];
  const data = allRows.filter((d) => d.value > 0);

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">{t.chartStockHealth}</h3>
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
          {stats.totalActive} items
        </span>
      </div>

      {data.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-sm text-slate-400">
          {t.noDataYet}
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  onClick={(entry) => {
                    if (onSelectStatus && entry?.status) onSelectStatus(entry.status);
                  }}
                >
                  {data.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={entry.color}
                      className="cursor-pointer outline-none"
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {data.map((d) => (
              <button
                key={d.status}
                type="button"
                onClick={() => onSelectStatus?.(d.status)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-left text-xs transition hover:border-slate-200 hover:bg-slate-100"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  {d.name}
                </span>
                <span className="font-bold text-slate-900">
                  {d.value} ({Math.round((d.value / Math.max(1, stats.totalActive)) * 100)}%)
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
