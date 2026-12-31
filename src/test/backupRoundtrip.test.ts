// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { SqliteEngine } from '../db/sqliteEngine';
import { WarehouseRepository } from '../db/repository';
import { ensureStarterDefaults } from '../db/seed';
import { createEncryptedBackup, decryptAndVerifyBackup } from '../services/cryptoBackup';
import { qtyToMilli, rupeesToPaise } from '../types/warehouse';

describe('Encrypted Backup & Lost-Device Recovery Round-Trip', () => {
  it('encrypts, rejects wrong passphrase, verifies SHA-256 + integrity, and restores Bengali/Hindi data cleanly', async () => {
    const engine1 = await SqliteEngine.create({ persist: false });
    ensureStarterDefaults(engine1);
    const repo1 = new WarehouseRepository(engine1);

    repo1.updateProfile({ name: 'দোকান সেভ স্টোর' });
    const topic = repo1.upsertTopic({ name: 'মুদি ও তেল (किराना)', colorHex: '#0F766E' });
    repo1.upsertItem({
      name: 'মিনিকেট চাল / सरसों का तेल',
      topicId: topic.id,
      unitId: 'unit_kg',
      currentQtyMilli: qtyToMilli(25.5),
      costPricePaise: rupeesToPaise(68.25),
      customValues: { origin: 'Bengal' },
    });

    const rawBytes = engine1.exportBytes();
    const { payload, manifest } = await createEncryptedBackup(rawBytes, 'MySecret@2026', {
      warehouseId: repo1.getProfile().id,
      warehouseName: repo1.getProfile().name,
      itemCount: 1,
      movementCount: 1,
      createdAt: Date.now(),
      osPlatform: 'test',
    });

    expect(payload.byteLength).toBeGreaterThan(0);
    expect(manifest.sha256).toHaveLength(64);

    // Wrong passphrase must fail
    await expect(decryptAndVerifyBackup(payload, 'WrongPass')).rejects.toThrow(/Wrong recovery passphrase/i);

    // Correct passphrase restores into a brand-new empty engine
    const { dbBytes, manifest: outManifest } = await decryptAndVerifyBackup(payload, 'MySecret@2026');
    expect(outManifest.warehouseName).toBe('দোকান সেভ স্টোর');

    const engine2 = await SqliteEngine.create({ persist: false });
    ensureStarterDefaults(engine2);
    expect(engine2.verifyIntegrity(dbBytes)).toBe(true);

    await engine2.replaceDatabase(dbBytes);
    const repo2 = new WarehouseRepository(engine2);

    expect(repo2.getProfile().name).toBe('দোকান সেভ স্টোর');
    const restoredItems = repo2.listItems();
    expect(restoredItems).toHaveLength(1);
    expect(restoredItems[0].name).toBe('মিনিকেট চাল / सरसों का तेल');
    expect(restoredItems[0].currentQtyMilli).toBe(25500);
    expect(restoredItems[0].costPricePaise).toBe(6825);
    expect(restoredItems[0].customValues.origin).toBe('Bengal');
  });
});
