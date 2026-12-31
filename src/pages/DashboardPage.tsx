import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  IndianRupee,
  Package,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import { formatCurrency } from '../types/warehouse';
import { StockHealthDonut } from '../components/charts/StockHealthDonut';
import { InOutTrendChart } from '../components/charts/InOutTrendChart';
import { ValuationAreaChart } from '../components/charts/ValuationAreaChart';
import { TopicCustomBreakdownChart } from '../components/charts/TopicCustomBreakdownChart';
import { AbcDeadStockChart } from '../components/charts/AbcDeadStockChart';
import { ReorderProgressList } from '../components/charts/ReorderProgressList';
import { SupplyFlowDiagram } from '../components/charts/SupplyFlowDiagram';
import { RackVisualMap } from '../components/charts/RackVisualMap';

export const DashboardPage: React.FC = () => {
  const {
    repo,
    version,
    t,
    profile,
    settings,
    items,
    openMovementModal,
    setActiveTab,
    setItemHealthFilter,
    loadDemoData,
  } = useWarehouse();

  const analytics = useMemo(() => {
    void version;
    if (!repo) return null;
    const days = settings?.defaultChartDays ?? 30;
    return {
      health: repo.getStockHealthStats(),
      inOut: repo.getInOutTrends(days),
      valuation: repo.getValuationTrend(days),
      abc: repo.getAbcAndDeadStock(30),
      reorder: repo.getReorderAlerts(),
      supply: repo.getSupplyFlowData(days),
      racks: repo.getRackUtilization(),
    };
  }, [repo, version, settings?.defaultChartDays]);

  if (!analytics || !settings) return null;

  const widgets = settings.dashboardWidgets;
  const sym = profile?.currencySymbol ?? '₹';

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      {/* Empty Starter Banner */}
      {items.length === 0 ? (
        <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-700 to-teal-800 p-6 text-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-extrabold">
                <Sparkles className="h-5 w-5 text-teal-200" />
                {t.demoBannerTitle}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-teal-100">{t.demoBannerDesc}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={loadDemoData}
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-teal-800 shadow-sm transition hover:bg-teal-50"
              >
                {t.loadDemoData}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('items')}
                className="rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
              >
                {t.addItem}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.totalItems}</span>
            <Package className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {analytics.health.totalActive}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {analytics.health.healthy} {t.healthy.toLowerCase()}
          </div>
        </div>

        <div className="card-surface p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>{t.stockValue}</span>
            <IndianRupee className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatCurrency(analytics.health.totalValuationPaise, sym)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Cost valuation</div>
        </div>

        <button
          type="button"
          onClick={() => {
            setItemHealthFilter('low_stock');
            setActiveTab('items');
          }}
          className="card-surface p-4 text-left transition hover:border-amber-300"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
            <span>{t.lowStock}</span>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-700">
            {analytics.health.lowStock}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Needs reorder soon</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setItemHealthFilter('out_of_stock');
            setActiveTab('items');
          }}
          className="card-surface p-4 text-left transition hover:border-rose-300"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
            <span>{t.outOfStock}</span>
            <XCircle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-700">
            {analytics.health.outOfStock}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Urgent restock</div>
        </button>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap gap-2">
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
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-700"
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
        <button
          type="button"
          onClick={() => setActiveTab('customize')}
          className="btn-secondary ml-auto"
        >
          {t.navCustomize}
        </button>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {widgets.stockHealth ? (
          <StockHealthDonut
            stats={analytics.health}
            onSelectStatus={(status) => {
              setItemHealthFilter(status);
              setActiveTab('items');
            }}
          />
        ) : null}

        {widgets.reorderAlerts ? <ReorderProgressList alerts={analytics.reorder} /> : null}
        {widgets.inOutTrend ? <InOutTrendChart data={analytics.inOut} /> : null}
        {widgets.valuationTrend ? <ValuationAreaChart data={analytics.valuation} /> : null}
      </div>

      {widgets.topicBreakdown ? <TopicCustomBreakdownChart /> : null}

      {widgets.supplyFlow ? <SupplyFlowDiagram data={analytics.supply} /> : null}

      {widgets.abcDeadStock ? (
        <AbcDeadStockChart
          fastMovers={analytics.abc.fastMovers}
          deadStock={analytics.abc.deadStock}
        />
      ) : null}

      {settings.rackBinEnabled && widgets.rackMap ? <RackVisualMap racks={analytics.racks} /> : null}
    </div>
  );
};
