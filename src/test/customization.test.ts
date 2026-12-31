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

describe('Customization Studio (Topics, Modules & Custom Fields)', () => {
  it('supports toggling optional modules and adding custom units', async () => {
    const repo = await setupRepo();
    repo.updateSettings({
      batchExpiryEnabled: true,
      packConversionEnabled: true,
      allowNegativeStock: true,
    });
    const s = repo.getSettings();
    expect(s.batchExpiryEnabled).toBe(true);
    expect(s.packConversionEnabled).toBe(true);
    expect(s.allowNegativeStock).toBe(true);

    const drum = repo.addUnit('Drum');
    expect(repo.listUnits().some((u) => u.id === drum.id && u.label === 'Drum')).toBe(true);
  });

  it('creates chart-groupable dropdown custom fields and slices analytics by them', async () => {
    const repo = await setupRepo();
    const field = repo.upsertCustomField({
      entityType: 'item',
      fieldKey: 'quality_grade',
      label: 'Quality Grade',
      fieldType: 'dropdown',
      options: ['A-Grade', 'B-Grade'],
      chartGroupable: true,
      showInList: true,
    });

    repo.upsertItem({
      name: 'Basmati Rice',
      topicId: 'topic_general',
      unitId: 'unit_kg',
      currentQtyMilli: qtyToMilli(20),
      costPricePaise: rupeesToPaise(100),
      customValues: { [field.fieldKey]: 'A-Grade' },
    });

    repo.upsertItem({
      name: 'Sona Masoori',
      topicId: 'topic_general',
      unitId: 'unit_kg',
      currentQtyMilli: qtyToMilli(10),
      costPricePaise: rupeesToPaise(50),
      customValues: { [field.fieldKey]: 'B-Grade' },
    });

    const slices = repo.getBreakdownByDimension(`custom:${field.fieldKey}`);
    const gradeA = slices.find((s) => s.label === 'A-Grade');
    const gradeB = slices.find((s) => s.label === 'B-Grade');

    expect(gradeA?.totalValueRupees).toBe(2000);
    expect(gradeB?.totalValueRupees).toBe(500);
  });
});
