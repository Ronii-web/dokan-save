import { describe, expect, it } from 'vitest';
import { SqliteEngine } from '../db/sqliteEngine';
import { WarehouseRepository } from '../db/repository';
import { ensureStarterDefaults } from '../db/seed';
import { qtyToMilli, rupeesToPaise } from '../types/warehouse';

async function setupRepo(): Promise<WarehouseRepository> {
  const engine = await SqliteEngine.create({ persist: false });
  ensureStarterDefaults(engine);
  return new WarehouseRepository(engine);
}

describe('SQLite Database Integrity & Atomic Stock Ledger', () => {
  it('handles exact integer paise & milli-unit arithmetic with Stock In/Out/Adjust', async () => {
    const repo = await setupRepo();
    const item = repo.upsertItem({
      name: 'Sugar (চিনি / चीनी)',
      topicId: 'topic_general',
      unitId: 'unit_kg',
      currentQtyMilli: qtyToMilli(10.5),
      reorderQtyMilli: qtyToMilli(2),
      costPricePaise: rupeesToPaise(42.5),
      supplyPricePaise: rupeesToPaise(48.75),
    });

    expect(item.currentQtyMilli).toBe(10500);
    expect(item.costPricePaise).toBe(4250);

    repo.recordStockIn({
      lines: [{ itemId: item.id, qtyMilli: qtyToMilli(4.25) }],
    });
    expect(repo.getItemById(item.id)!.currentQtyMilli).toBe(14750);

    repo.recordStockOut({
      lines: [{ itemId: item.id, qtyMilli: qtyToMilli(3.125) }],
    });
    expect(repo.getItemById(item.id)!.currentQtyMilli).toBe(11625);

    repo.recordAdjustment({
      reasonTag: 'Damaged',
      lines: [{ itemId: item.id, qtyMilli: -qtyToMilli(0.625) }],
    });
    expect(repo.getItemById(item.id)!.currentQtyMilli).toBe(11000);
  });

  it('blocks negative stock by default and rolls back atomically', async () => {
    const repo = await setupRepo();
    const a = repo.upsertItem({
      name: 'Rice Bag',
      topicId: 'topic_general',
      unitId: 'unit_bag',
      currentQtyMilli: qtyToMilli(5),
      costPricePaise: rupeesToPaise(250),
    });
    const b = repo.upsertItem({
      name: 'Oil Bottle',
      topicId: 'topic_general',
      unitId: 'unit_litre',
      currentQtyMilli: qtyToMilli(2),
      costPricePaise: rupeesToPaise(150),
    });

    expect(() =>
      repo.recordStockOut({
        lines: [
          { itemId: a.id, qtyMilli: qtyToMilli(3) },
          { itemId: b.id, qtyMilli: qtyToMilli(5) }, // fails!
        ],
      }),
    ).toThrow(/Insufficient stock/i);

    // Atomic rollback: item a must still be 5!
    expect(repo.getItemById(a.id)!.currentQtyMilli).toBe(qtyToMilli(5));
    expect(repo.getItemById(b.id)!.currentQtyMilli).toBe(qtyToMilli(2));
  });

  it('supports auditable reversal and prevents double reversal', async () => {
    const repo = await setupRepo();
    const item = repo.upsertItem({
      name: 'Maggi Carton',
      topicId: 'topic_general',
      unitId: 'unit_carton',
      currentQtyMilli: qtyToMilli(10),
    });

    const outMov = repo.recordStockOut({
      referenceNo: 'CH-1',
      lines: [{ itemId: item.id, qtyMilli: qtyToMilli(4) }],
    });
    expect(repo.getItemById(item.id)!.currentQtyMilli).toBe(qtyToMilli(6));

    const rev = repo.reverseMovement(outMov.id, 'Entered wrong qty');
    expect(rev.movementType).toBe('reversal');
    expect(repo.getItemById(item.id)!.currentQtyMilli).toBe(qtyToMilli(10));

    expect(() => repo.reverseMovement(outMov.id)).toThrow(/already been reversed/i);
    expect(() => repo.reverseMovement(rev.id)).toThrow(/Cannot reverse a reversal/i);
  });

  it('soft-archives topics without breaking historical items', async () => {
    const repo = await setupRepo();
    const customTopic = repo.upsertTopic({ name: 'Cold Drinks', colorHex: '#2563EB' });
    const item = repo.upsertItem({
      name: 'Cola Bottle',
      topicId: customTopic.id,
      unitId: 'unit_pcs',
      currentQtyMilli: qtyToMilli(24),
    });

    repo.archiveTopic(customTopic.id);
    expect(repo.listTopics(false).some((t) => t.id === customTopic.id)).toBe(false);
    expect(repo.listTopics(true).some((t) => t.id === customTopic.id)).toBe(true);
    expect(repo.getItemById(item.id)?.topicId).toBe(customTopic.id);
  });
});
