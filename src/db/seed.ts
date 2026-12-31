import { SqliteEngine } from './sqliteEngine';
import { WarehouseRepository } from './repository';
import { qtyToMilli, rupeesToPaise } from '../types/warehouse';

const DEFAULT_REASONS = [
  'Physical Recount',
  'Damaged',
  'Expired',
  'Returned to Supplier',
  'Customer Return',
  'Sample Issued',
];

const DEFAULT_TOPICS = [
  { id: 'topic_general', name: 'General Goods', colorHex: '#0F766E', iconKey: 'box', sortOrder: 0 },
  { id: 'topic_raw', name: 'Raw Materials', colorHex: '#2563EB', iconKey: 'layers', sortOrder: 1 },
  { id: 'topic_finished', name: 'Finished Goods', colorHex: '#059669', iconKey: 'package', sortOrder: 2 },
  { id: 'topic_packaging', name: 'Packaging', colorHex: '#D97706', iconKey: 'archive', sortOrder: 3 },
  { id: 'topic_returns', name: 'Damaged / Returns', colorHex: '#E11D48', iconKey: 'alert', sortOrder: 4 },
];

const DEFAULT_UNITS = [
  { code: 'pcs', label: 'pcs' },
  { code: 'box', label: 'box' },
  { code: 'carton', label: 'carton' },
  { code: 'kg', label: 'kg' },
  { code: 'g', label: 'g' },
  { code: 'litre', label: 'litre' },
  { code: 'ml', label: 'ml' },
  { code: 'bag', label: 'bag' },
  { code: 'roll', label: 'roll' },
];

export function ensureStarterDefaults(engine: SqliteEngine): void {
  const now = Date.now();
  const hasProfile = engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM warehouse_profile;');
  if (!hasProfile || Number(hasProfile.c) === 0) {
    engine.run(
      `INSERT INTO warehouse_profile
        (id, name, owner_name, phone, address, currency_symbol, default_language, created_at, updated_at)
       VALUES ('default_warehouse', 'My Dokan & Godown', '', '', '', '₹', 'en', ?, ?);`,
      [now, now],
    );
  }

  const hasSettings = engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM warehouse_settings;');
  if (!hasSettings || Number(hasSettings.c) === 0) {
    const defaultWidgets = {
      stockHealth: true,
      inOutTrend: true,
      valuationTrend: true,
      topicBreakdown: true,
      abcDeadStock: true,
      reorderAlerts: true,
      supplyFlow: true,
      rackMap: true,
    };
    engine.run(
      `INSERT INTO warehouse_settings
        (id, batch_expiry_enabled, rack_bin_enabled, barcode_enabled, pack_conversion_enabled,
         allow_negative_stock, daily_backup_enabled, adjustment_reasons_json, dashboard_widgets_json, default_chart_days, updated_at)
       VALUES ('default_settings', 0, 1, 1, 0, 0, 1, ?, ?, 30, ?);`,
      [JSON.stringify(DEFAULT_REASONS), JSON.stringify(defaultWidgets), now],
    );
  }

  const hasTopics = engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM topics;');
  if (!hasTopics || Number(hasTopics.c) === 0) {
    for (const t of DEFAULT_TOPICS) {
      engine.run(
        `INSERT INTO topics (id, parent_topic_id, name, color_hex, icon_key, sort_order, is_active, created_at)
         VALUES (?, NULL, ?, ?, ?, ?, 1, ?);`,
        [t.id, t.name, t.colorHex, t.iconKey, t.sortOrder, now],
      );
    }
  }

  const hasUnits = engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM units;');
  if (!hasUnits || Number(hasUnits.c) === 0) {
    for (const u of DEFAULT_UNITS) {
      engine.run(
        'INSERT INTO units (id, code, label, is_active) VALUES (?, ?, ?, 1);',
        [`unit_${u.code}`, u.code, u.label],
      );
    }
  }
}

export function seedDemoWarehouseData(repo: WarehouseRepository): void {
  const existingItems = repo.listItems(true);
  if (existingItems.length > 0) return;

  repo.updateProfile({
    name: 'Maity Supply Dokan & Godown',
    ownerName: 'Rounik Maiti',
    phone: '+91 98300 12345',
    address: 'Station Road, Kolkata',
  });

  // Add custom topics
  const tGrocery = repo.upsertTopic({ name: 'Grocery & Staples', colorHex: '#0F766E', iconKey: 'shopping-bag' });
  const tOil = repo.upsertTopic({ name: 'Edible Oil & Dairy', colorHex: '#D97706', iconKey: 'droplet' });
  const tElectrical = repo.upsertTopic({ name: 'Electrical Supplies', colorHex: '#2563EB', iconKey: 'zap' });
  const tPack = repo.upsertTopic({ name: 'Packaging Material', colorHex: '#7C3AED', iconKey: 'archive' });

  // Add custom fields (including a chart-groupable dropdown!)
  repo.upsertCustomField({
    entityType: 'item',
    fieldKey: 'brand_tier',
    label: 'Brand Tier',
    fieldType: 'dropdown',
    options: ['Premium', 'Regular', 'Economy'],
    showInList: true,
    chartGroupable: true,
  });
  repo.upsertCustomField({
    entityType: 'item',
    fieldKey: 'storage_type',
    label: 'Storage Condition',
    fieldType: 'dropdown',
    options: ['Dry Shelf', 'Cool Corner', 'Heavy Floor'],
    chartGroupable: true,
  });

  // Add racks / shelves
  const rA1 = repo.upsertRack({ code: 'A1', label: 'Staples Floor Bay', zone: 'A', capacityQtyMilli: qtyToMilli(220) });
  const rA2 = repo.upsertRack({ code: 'A2', label: 'Oil & Liquid Shelf', zone: 'A', capacityQtyMilli: qtyToMilli(140) });
  const rB1 = repo.upsertRack({ code: 'B1', label: 'Packaged FMCG Rack', zone: 'B', capacityQtyMilli: qtyToMilli(200) });
  const rB2 = repo.upsertRack({ code: 'B2', label: 'Electrical Cabinet', zone: 'B', capacityQtyMilli: qtyToMilli(120) });
  const rC1 = repo.upsertRack({ code: 'C1', label: 'Cartons & Tape Bay', zone: 'C', capacityQtyMilli: qtyToMilli(180) });

  // Suppliers & Buyers
  const sBengal = repo.upsertParty({ name: 'Bengal Agro Distributors', partyType: 'supplier', phone: '98310 11111', address: 'Burrabazar' });
  const sShree = repo.upsertParty({ name: 'Shree Oil Mills', partyType: 'supplier', phone: '98310 22222', address: 'Howrah' });
  const sLumen = repo.upsertParty({ name: 'Eastern Electricals', partyType: 'supplier', phone: '98310 33333', address: 'Chandni Chowk' });

  const bDas = repo.upsertParty({ name: 'Das Variety Store', partyType: 'buyer', phone: '98320 44444', address: 'Sector 2' });
  const bSen = repo.upsertParty({ name: 'Sen Mini Mart', partyType: 'buyer', phone: '98320 55555', address: 'Salt Lake' });
  const bKiran = repo.upsertParty({ name: 'Kiran General Dokan', partyType: 'buyer', phone: '98320 66666', address: 'Dum Dum' });

  // Items
  const iRice = repo.upsertItem({
    name: 'Miniket Rice 5kg (মিনিকেট চাল)',
    sku: 'RIC-005',
    barcode: '890100100101',
    topicId: tGrocery.id,
    unitId: 'unit_bag',
    rackId: rA1.id,
    currentQtyMilli: qtyToMilli(48),
    reorderQtyMilli: qtyToMilli(15),
    maxQtyMilli: qtyToMilli(100),
    costPricePaise: rupeesToPaise(285),
    supplyPricePaise: rupeesToPaise(320),
    customValues: { brand_tier: 'Premium', storage_type: 'Heavy Floor' },
  });

  const iAtta = repo.upsertItem({
    name: 'Aashirvaad Atta 5kg',
    sku: 'ATT-005',
    barcode: '890100100102',
    topicId: tGrocery.id,
    unitId: 'unit_bag',
    rackId: rA1.id,
    currentQtyMilli: qtyToMilli(10), // Low stock!
    reorderQtyMilli: qtyToMilli(16),
    maxQtyMilli: qtyToMilli(80),
    costPricePaise: rupeesToPaise(215),
    supplyPricePaise: rupeesToPaise(245),
    customValues: { brand_tier: 'Premium', storage_type: 'Heavy Floor' },
  });

  const iSugar = repo.upsertItem({
    name: 'Refined Sugar (চিনি / चीनी)',
    sku: 'SUG-001',
    barcode: '890100100103',
    topicId: tGrocery.id,
    unitId: 'unit_kg',
    rackId: rA1.id,
    currentQtyMilli: qtyToMilli(85),
    reorderQtyMilli: qtyToMilli(25),
    maxQtyMilli: qtyToMilli(120),
    costPricePaise: rupeesToPaise(42),
    supplyPricePaise: rupeesToPaise(48),
    customValues: { brand_tier: 'Economy', storage_type: 'Dry Shelf' },
  });

  const iMustard = repo.upsertItem({
    name: 'Mustard Oil 1L (সরষের তেল)',
    sku: 'OIL-001',
    barcode: '890100100201',
    topicId: tOil.id,
    unitId: 'unit_litre',
    rackId: rA2.id,
    currentQtyMilli: qtyToMilli(11), // Low stock!
    reorderQtyMilli: qtyToMilli(20),
    maxQtyMilli: qtyToMilli(90),
    costPricePaise: rupeesToPaise(142),
    supplyPricePaise: rupeesToPaise(165),
    customValues: { brand_tier: 'Premium', storage_type: 'Cool Corner' },
  });

  const iSoy = repo.upsertItem({
    name: 'Soyabean Oil 1L',
    sku: 'OIL-002',
    barcode: '890100100202',
    topicId: tOil.id,
    unitId: 'unit_litre',
    rackId: rA2.id,
    currentQtyMilli: qtyToMilli(62),
    reorderQtyMilli: qtyToMilli(20),
    maxQtyMilli: qtyToMilli(100),
    costPricePaise: rupeesToPaise(118),
    supplyPricePaise: rupeesToPaise(135),
    customValues: { brand_tier: 'Regular', storage_type: 'Cool Corner' },
  });

  const iMaggi = repo.upsertItem({
    name: 'Maggi Noodles Pack',
    sku: 'FMC-001',
    barcode: '890100100301',
    topicId: tGrocery.id,
    unitId: 'unit_carton',
    rackId: rB1.id,
    currentQtyMilli: qtyToMilli(32),
    reorderQtyMilli: qtyToMilli(10),
    maxQtyMilli: qtyToMilli(60),
    costPricePaise: rupeesToPaise(310),
    supplyPricePaise: rupeesToPaise(348),
    customValues: { brand_tier: 'Regular', storage_type: 'Dry Shelf' },
  });

  const iSalt = repo.upsertItem({
    name: 'Tata Salt 1kg',
    sku: 'FMC-002',
    barcode: '890100100302',
    topicId: tGrocery.id,
    unitId: 'unit_pcs',
    rackId: rB1.id,
    currentQtyMilli: qtyToMilli(0), // Out of stock!
    reorderQtyMilli: qtyToMilli(30),
    maxQtyMilli: qtyToMilli(120),
    costPricePaise: rupeesToPaise(24),
    supplyPricePaise: rupeesToPaise(28),
    customValues: { brand_tier: 'Regular', storage_type: 'Dry Shelf' },
  });

  const iLed = repo.upsertItem({
    name: 'LED Bulb 9W (Cool White)',
    sku: 'ELC-009',
    barcode: '890100100401',
    topicId: tElectrical.id,
    unitId: 'unit_pcs',
    rackId: rB2.id,
    currentQtyMilli: qtyToMilli(54),
    reorderQtyMilli: qtyToMilli(20),
    maxQtyMilli: qtyToMilli(100),
    costPricePaise: rupeesToPaise(68),
    supplyPricePaise: rupeesToPaise(95),
    customValues: { brand_tier: 'Premium', storage_type: 'Dry Shelf' },
  });

  const iTape = repo.upsertItem({
    name: 'Packing Tape 2-inch',
    sku: 'PAK-002',
    barcode: '890100100501',
    topicId: tPack.id,
    unitId: 'unit_roll',
    rackId: rC1.id,
    currentQtyMilli: qtyToMilli(42), // Dead stock (no outgoing movements)
    reorderQtyMilli: qtyToMilli(15),
    maxQtyMilli: qtyToMilli(80),
    costPricePaise: rupeesToPaise(38),
    supplyPricePaise: rupeesToPaise(50),
    customValues: { brand_tier: 'Economy', storage_type: 'Dry Shelf' },
  });

  const iBox = repo.upsertItem({
    name: 'Corrugated Carton (Medium)',
    sku: 'PAK-010',
    barcode: '890100100502',
    topicId: tPack.id,
    unitId: 'unit_pcs',
    rackId: rC1.id,
    currentQtyMilli: qtyToMilli(95), // Overstock example
    reorderQtyMilli: qtyToMilli(25),
    maxQtyMilli: qtyToMilli(80),
    costPricePaise: rupeesToPaise(22),
    supplyPricePaise: rupeesToPaise(30),
    customValues: { brand_tier: 'Economy', storage_type: 'Heavy Floor' },
  });

  // Historical movements across last 28 days (so all charts show realistic trends)
  const day = 86400000;
  const now = Date.now();

  const hist: Array<() => void> = [
    () =>
      repo.recordStockIn({
        partyId: sBengal.id,
        referenceNo: 'INV-1001',
        createdAt: now - 24 * day,
        lines: [
          { itemId: iRice.id, qtyMilli: qtyToMilli(30) },
          { itemId: iAtta.id, qtyMilli: qtyToMilli(20) },
          { itemId: iSugar.id, qtyMilli: qtyToMilli(40) },
        ],
      }),
    () =>
      repo.recordStockIn({
        partyId: sShree.id,
        referenceNo: 'INV-1002',
        createdAt: now - 20 * day,
        lines: [
          { itemId: iMustard.id, qtyMilli: qtyToMilli(25) },
          { itemId: iSoy.id, qtyMilli: qtyToMilli(30) },
        ],
      }),
    () =>
      repo.recordStockOut({
        partyId: bDas.id,
        referenceNo: 'CH-201',
        createdAt: now - 18 * day,
        lines: [
          { itemId: iRice.id, qtyMilli: qtyToMilli(10) },
          { itemId: iMustard.id, qtyMilli: qtyToMilli(8) },
          { itemId: iMaggi.id, qtyMilli: qtyToMilli(6) },
        ],
      }),
    () =>
      repo.recordStockIn({
        partyId: sLumen.id,
        referenceNo: 'INV-1008',
        createdAt: now - 14 * day,
        lines: [{ itemId: iLed.id, qtyMilli: qtyToMilli(30) }],
      }),
    () =>
      repo.recordStockOut({
        partyId: bSen.id,
        referenceNo: 'CH-209',
        createdAt: now - 11 * day,
        lines: [
          { itemId: iAtta.id, qtyMilli: qtyToMilli(8) },
          { itemId: iSoy.id, qtyMilli: qtyToMilli(12) },
          { itemId: iLed.id, qtyMilli: qtyToMilli(10) },
        ],
      }),
    () =>
      repo.recordStockOut({
        partyId: bKiran.id,
        referenceNo: 'CH-215',
        createdAt: now - 7 * day,
        lines: [
          { itemId: iRice.id, qtyMilli: qtyToMilli(8) },
          { itemId: iSugar.id, qtyMilli: qtyToMilli(18) },
          { itemId: iMaggi.id, qtyMilli: qtyToMilli(5) },
        ],
      }),
    () =>
      repo.recordStockIn({
        partyId: sBengal.id,
        referenceNo: 'INV-1019',
        createdAt: now - 5 * day,
        lines: [{ itemId: iMaggi.id, qtyMilli: qtyToMilli(12) }],
      }),
    () =>
      repo.recordStockOut({
        partyId: bDas.id,
        referenceNo: 'CH-224',
        createdAt: now - 2 * day,
        lines: [
          { itemId: iMustard.id, qtyMilli: qtyToMilli(6) },
          { itemId: iLed.id, qtyMilli: qtyToMilli(6) },
          { itemId: iBox.id, qtyMilli: qtyToMilli(10) },
        ],
      }),
    () =>
      repo.recordAdjustment({
        reasonTag: 'Damaged',
        notes: '1 bag torn during unloading',
        createdAt: now - 1 * day,
        lines: [{ itemId: iAtta.id, qtyMilli: -qtyToMilli(2) }],
      }),
  ];

  // Temporarily allow negative stock during historical replay, then restore exact current levels
  repo.updateSettings({ allowNegativeStock: true });
  for (const step of hist) {
    step();
  }
  repo.updateSettings({ allowNegativeStock: false });

  // Reset showcase quantities cleanly so low/out/overstock alerts are immediately crisp
  const targets: Array<[string, number]> = [
    [iRice.id, qtyToMilli(48)],
    [iAtta.id, qtyToMilli(10)],
    [iSugar.id, qtyToMilli(85)],
    [iMustard.id, qtyToMilli(11)],
    [iSoy.id, qtyToMilli(62)],
    [iMaggi.id, qtyToMilli(32)],
    [iSalt.id, qtyToMilli(0)],
    [iLed.id, qtyToMilli(54)],
    [iTape.id, qtyToMilli(42)],
    [iBox.id, qtyToMilli(95)],
  ];
  for (const [id, qty] of targets) {
    repo.engine.run('UPDATE items SET current_qty_milli = ? WHERE id = ?;', [qty, id]);
  }
}
