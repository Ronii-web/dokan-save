import React, { useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { InOutTrendPoint } from '../../types/warehouse';
import { useWarehouse } from '../../store/WarehouseContext';

export const InOutTrendChart: React.FC<{ data: InOutTrendPoint[] }> = ({ data }) => {
  const { t } = useWarehouse();
  const [mode, setMode] = useState<'units' | 'value'>('units');

  const chartData = data.map((d) => ({
    label: d.label,
    inMetric: mode === 'units' ? d.inUnits : d.inValueRupees,
    outMetric: mode === 'units' ? d.outUnits : d.outValueRupees,
    netMetric:
      mode === 'units' ? d.netUnits : Math.round(d.inValueRupees - d.outValueRupees),
  }));

  const hasActivity = chartData.some((d) => d.inMetric > 0 || d.outMetric > 0);

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{t.chartInOut}</h3>
        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('units')}
            className={`rounded-md px-2.5 py-1 font-semibold ${
              mode === 'units' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            {t.unitsLabel}
          </button>
          <button
            type="button"
            onClick={() => setMode('value')}
            className={`rounded-md px-2.5 py-1 font-semibold ${
              mode === 'value' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500'
            }`}
          >
            {t.valueLabel}
          </button>
        </div>
      </div>

      {!hasActivity ? (
        <div className="flex h-56 items-center justify-center text-sm text-slate-400">
          {t.noDataYet}
        </div>
      ) : (
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #e2e8f0',
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="inMetric" name={t.stockIn} fill="#0F766E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="outMetric" name={t.stockOut} fill="#D97706" radius={[4, 4, 0, 0]} />
              <Line
                type="monotone"
                dataKey="netMetric"
                name="Net"
                stroke="#2563EB"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
