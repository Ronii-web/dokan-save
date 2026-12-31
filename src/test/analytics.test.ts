import { describe, expect, it } from 'vitest';
import { SqliteEngine } from '../db/sqliteEngine';
import { WarehouseRepository } from '../db/repository';
import { ensureStarterDefaults, seedDemoWarehouseData } from '../db/seed';

describe('Live Offline Analytics (All 8 Charts & Diagrams)', () => {
  it('computes stock health, trends, valuation, ABC, reorder alerts, supply flow, and rack utilization', async () => {
    const engine = await SqliteEngine.create({ persist: false });
    ensureStarterDefaults(engine);
    const repo = new WarehouseRepository(engine);
    seedDemoWarehouseData(repo);

    const health = repo.getStockHealthStats();
    expect(health.totalActive).toBe(10);
    expect(health.outOfStock).toBe(1);
    expect(health.lowStock).toBe(2);
    expect(health.overstock).toBe(1);
    expect(health.totalValuationPaise).toBeGreaterThan(0);

    const inOut = repo.getInOutTrends(30);
    expect(inOut).toHaveLength(30);
    expect(inOut.some((p) => p.inUnits > 0)).toBe(true);
    expect(inOut.some((p) => p.outUnits > 0)).toBe(true);

    const val = repo.getValuationTrend(30);
    expect(val).toHaveLength(30);
    expect(val[val.length - 1].valuationRupees).toBeGreaterThan(0);

    const byTopic = repo.getBreakdownByDimension('topic');
    expect(byTopic.length).toBeGreaterThanOrEqual(4);

    const byCustom = repo.getBreakdownByDimension('custom:brand_tier');
    expect(byCustom.some((s) => s.label === 'Premium')).toBe(true);

    const abc = repo.getAbcAndDeadStock(30);
    expect(abc.fastMovers.length).toBeGreaterThan(0);
    expect(abc.deadStock.some((d) => d.name.includes('Packing Tape'))).toBe(true);

    const reorder = repo.getReorderAlerts();
    expect(reorder.length).toBe(3);
    expect(reorder[0].status).toBe('out_of_stock');

    const flow = repo.getSupplyFlowData(30);
    expect(flow.suppliers.length).toBeGreaterThan(0);
    expect(flow.buyers.length).toBeGreaterThan(0);

    const racks = repo.getRackUtilization();
    expect(racks).toHaveLength(5);
    expect(racks.some((r) => r.status === 'alert')).toBe(true);
  });
});
