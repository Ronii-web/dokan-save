import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatRupeesCompact, type ValuationTrendPoint } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

export const ValuationAreaChart: React.FC<{ data: ValuationTrendPoint[] }> = ({ data }) => {
  const { t, profile } = useWarehouse();
  const sym = profile?.currencySymbol ?? '₹';

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">{t.chartValuation}</h3>
        <span className="text-xs font-semibold text-teal-700">
          {data.length > 0 ? formatRupeesCompact(data[data.length - 1].valuationRupees, sym) : `${sym}0`}
        </span>
      </div>

      {data.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-sm text-slate-400">
          {t.noDataYet}
        </div>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id="valGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F766E" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0F766E" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(v) => formatRupeesCompact(Number(v), sym)}
              />
              <Tooltip
                formatter={(v) => [`${sym}${Number(v).toLocaleString('en-IN')}`, t.stockValue]}
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="valuationRupees"
                stroke="#0F766E"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#valGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
