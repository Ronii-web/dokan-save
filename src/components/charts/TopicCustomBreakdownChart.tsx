import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWarehouse } from '../../store/WarehouseContext';
import { formatRupeesCompact } from '../../types/warehouse';

export const TopicCustomBreakdownChart: React.FC = () => {
  const { repo, customFields, t, profile, version } = useWarehouse();
  const [dimension, setDimension] = useState<string>('topic');
  const sym = profile?.currencySymbol ?? '₹';

  const groupableFields = useMemo(
    () =>
      customFields.filter(
        (f) => f.entityType === 'item' && f.fieldType === 'dropdown' && f.chartGroupable,
      ),
    [customFields],
  );

  const slices = useMemo(() => {
    void version;
    if (!repo) return [];
    return repo.getBreakdownByDimension(dimension);
  }, [repo, dimension, version]);

  return (
    <div className="card-surface p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900">{t.chartBreakdown}</h3>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-medium text-slate-500">{t.groupBy}:</span>
          <select
            value={dimension}
            onChange={(e) => setDimension(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="topic">{t.topics}</option>
            {groupableFields.map((f) => (
              <option key={f.id} value={`custom:${f.fieldKey}`}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-sm text-slate-400">
          {t.noDataYet}
        </div>
      ) : (
        <div className="h-60">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={slices}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(v) => formatRupeesCompact(Number(v), sym)}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={120}
                tick={{ fontSize: 11, fill: '#334155' }}
              />
              <Tooltip
                formatter={(v) => [`${sym}${Number(v).toLocaleString('en-IN')}`, t.stockValue]}
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
              />
              <Bar dataKey="totalValueRupees" radius={[0, 6, 6, 0]}>
                {slices.map((s) => (
                  <Cell key={s.key} fill={s.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
