import React, { useMemo, useState } from 'react';
import { useWarehouse } from '../store/WarehouseContext';
import { StockHealthDonut } from '../components/charts/StockHealthDonut';
import { InOutTrendChart } from '../components/charts/InOutTrendChart';
import { ValuationAreaChart } from '../components/charts/ValuationAreaChart';
import { TopicCustomBreakdownChart } from '../components/charts/TopicCustomBreakdownChart';
import { AbcDeadStockChart } from '../components/charts/AbcDeadStockChart';
import { ReorderProgressList } from '../components/charts/ReorderProgressList';
import { SupplyFlowDiagram } from '../components/charts/SupplyFlowDiagram';
import { RackVisualMap } from '../components/charts/RackVisualMap';

export const AnalyticsPage: React.FC = () => {
  const { repo, version, t, setActiveTab, setItemHealthFilter } = useWarehouse();
  const [days, setDays] = useState<number>(30);

  const analytics = useMemo(() => {
    void version;
    if (!repo) return null;
    return {
      health: repo.getStockHealthStats(),
      inOut: repo.getInOutTrends(days),
      valuation: repo.getValuationTrend(days),
      abc: repo.getAbcAndDeadStock(days),
      reorder: repo.getReorderAlerts(),
      supply: repo.getSupplyFlowData(days),
      racks: repo.getRackUtilization(),
    };
  }, [repo, version, days]);

  if (!analytics) return null;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{t.navAnalytics}</h1>
          <p className="text-xs text-slate-500">
            All 8 live charts &amp; diagrams computed instantaneously offline from SQLite
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-sm">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                days === d ? 'bg-teal-700 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {d}D
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <StockHealthDonut
          stats={analytics.health}
          onSelectStatus={(s) => {
            setItemHealthFilter(s);
            setActiveTab('items');
          }}
        />
        <ReorderProgressList alerts={analytics.reorder} />
        <InOutTrendChart data={analytics.inOut} />
        <ValuationAreaChart data={analytics.valuation} />
      </div>

      <TopicCustomBreakdownChart />
      <SupplyFlowDiagram data={analytics.supply} />
      <AbcDeadStockChart
        fastMovers={analytics.abc.fastMovers}
        deadStock={analytics.abc.deadStock}
      />
      <RackVisualMap racks={analytics.racks} />
    </div>
  );
};
