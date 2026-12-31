import { SqliteEngine } from './sqliteEngine';
import {
  type AbcMoverRow,
  type AppLanguage,
  type BackupHistoryRow,
  type BreakdownSlice,
  type CustomFieldDefinition,
  type CustomFieldEntity,
  type CustomFieldType,
  type DashboardWidgetsConfig,
  type InOutTrendPoint,
  type Item,
  type ItemBatch,
  type MovementItemDetail,
  type MovementType,
  type Party,
  type PartyType,
  type RackBin,
  type RackUtilizationRow,
  type RecordMovementInput,
  type ReorderAlertRow,
  type StockHealthStats,
  type StockMovement,
  type SupplyFlowData,
  type Topic,
  type UnitDef,
  type ValuationTrendPoint,
  type WarehouseProfile,
  type WarehouseSettings,
  createId,
  getItemHealthStatus,
  milliToQty,
  paiseToRupees,
  slugifyFieldKey,
} from '../types/warehouse';

const DEFAULT_WIDGETS: DashboardWidgetsConfig = {
  stockHealth: true,
  inOutTrend: true,
  valuationTrend: true,
  topicBreakdown: true,
  abcDeadStock: true,
  reorderAlerts: true,
  supplyFlow: true,
  rackMap: true,
};

const PALETTE = [
  '#0F766E',
  '#2563EB',
  '#D97706',
  '#7C3AED',
  '#E11D48',
  '#059669',
  '#0284C7',
  '#CA8A04',
];

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class WarehouseRepository {
  readonly engine: SqliteEngine;

  constructor(engine: SqliteEngine) {
    this.engine = engine;
  }

  // ---------- Profile & Settings ----------

  getProfile(): WarehouseProfile {
    const row = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM warehouse_profile LIMIT 1;',
    );
    if (!row) {
      throw new Error('Warehouse profile is missing. Run ensureStarterDefaults first.');
    }
    return {
      id: String(row.id),
      name: String(row.name),
      ownerName: String(row.owner_name ?? ''),
      phone: String(row.phone ?? ''),
      address: String(row.address ?? ''),
      currencySymbol: String(row.currency_symbol ?? '₹'),
      defaultLanguage: (row.default_language as AppLanguage) ?? 'en',
      createdAt: Number(row.created_at),
      updatedAt: Number(row.updated_at),
    };
  }

  updateProfile(patch: Partial<Omit<WarehouseProfile, 'id' | 'createdAt' | 'updatedAt'>>): WarehouseProfile {
    const current = this.getProfile();
    const next: WarehouseProfile = {
      ...current,
      ...patch,
      updatedAt: Date.now(),
    };
    this.engine.run(
      `UPDATE warehouse_profile
       SET name = ?, owner_name = ?, phone = ?, address = ?, currency_symbol = ?, default_language = ?, updated_at = ?
       WHERE id = ?;`,
      [
        next.name.trim() || 'My Dokan',
        next.ownerName.trim(),
        next.phone.trim(),
        next.address.trim(),
        next.currencySymbol || '₹',
        next.defaultLanguage,
        next.updatedAt,
        next.id,
      ],
    );
    return next;
  }

  getSettings(): WarehouseSettings {
    const row = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM warehouse_settings LIMIT 1;',
    );
    if (!row) {
      throw new Error('Warehouse settings are missing. Run ensureStarterDefaults first.');
    }
    return {
      id: String(row.id),
      batchExpiryEnabled: Number(row.batch_expiry_enabled) === 1,
      rackBinEnabled: Number(row.rack_bin_enabled) === 1,
      barcodeEnabled: Number(row.barcode_enabled) === 1,
      packConversionEnabled: Number(row.pack_conversion_enabled) === 1,
      allowNegativeStock: Number(row.allow_negative_stock) === 1,
      dailyBackupEnabled: Number(row.daily_backup_enabled) === 1,
      adjustmentReasons: safeJsonParse<string[]>(row.adjustment_reasons_json, []),
      dashboardWidgets: {
        ...DEFAULT_WIDGETS,
        ...safeJsonParse<Partial<DashboardWidgetsConfig>>(row.dashboard_widgets_json, {}),
      },
      defaultChartDays: Number(row.default_chart_days || 30),
      updatedAt: Number(row.updated_at),
    };
  }

  updateSettings(patch: Partial<Omit<WarehouseSettings, 'id' | 'updatedAt'>>): WarehouseSettings {
    const current = this.getSettings();
    const next: WarehouseSettings = {
      ...current,
      ...patch,
      dashboardWidgets: {
        ...current.dashboardWidgets,
        ...(patch.dashboardWidgets ?? {}),
      },
      updatedAt: Date.now(),
    };
    this.engine.run(
      `UPDATE warehouse_settings
       SET batch_expiry_enabled = ?, rack_bin_enabled = ?, barcode_enabled = ?,
           pack_conversion_enabled = ?, allow_negative_stock = ?, daily_backup_enabled = ?,
           adjustment_reasons_json = ?, dashboard_widgets_json = ?, default_chart_days = ?, updated_at = ?
       WHERE id = ?;`,
      [
        next.batchExpiryEnabled ? 1 : 0,
        next.rackBinEnabled ? 1 : 0,
        next.barcodeEnabled ? 1 : 0,
        next.packConversionEnabled ? 1 : 0,
        next.allowNegativeStock ? 1 : 0,
        next.dailyBackupEnabled ? 1 : 0,
        JSON.stringify(next.adjustmentReasons),
        JSON.stringify(next.dashboardWidgets),
        next.defaultChartDays,
        next.updatedAt,
        next.id,
      ],
    );
    return next;
  }

  // ---------- Topics ----------

  listTopics(includeArchived = false): Topic[] {
    const sql = includeArchived
      ? 'SELECT * FROM topics ORDER BY sort_order ASC, name ASC;'
      : 'SELECT * FROM topics WHERE is_active = 1 ORDER BY sort_order ASC, name ASC;';
    return this.engine.queryAll<Record<string, unknown>>(sql).map((r) => ({
      id: String(r.id),
      parentTopicId: r.parent_topic_id ? String(r.parent_topic_id) : null,
      name: String(r.name),
      colorHex: String(r.color_hex),
      iconKey: String(r.icon_key),
      sortOrder: Number(r.sort_order),
      isActive: Number(r.is_active) === 1,
      createdAt: Number(r.created_at),
    }));
  }

  upsertTopic(input: {
    id?: string;
    parentTopicId?: string | null;
    name: string;
    colorHex?: string;
    iconKey?: string;
    sortOrder?: number;
  }): Topic {
    const id = input.id ?? createId('topic');
    const existing = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM topics WHERE id = ?;',
      [id],
    );
    const name = input.name.trim();
    if (!name) throw new Error('Topic name is required.');
    const colorHex = input.colorHex ?? (existing ? String(existing.color_hex) : '#0F766E');
    const iconKey = input.iconKey ?? (existing ? String(existing.icon_key) : 'box');
    const sortOrder = input.sortOrder ?? (existing ? Number(existing.sort_order) : this.listTopics(true).length);
    const parentTopicId = input.parentTopicId ?? null;

    if (existing) {
      this.engine.run(
        'UPDATE topics SET parent_topic_id = ?, name = ?, color_hex = ?, icon_key = ?, sort_order = ?, is_active = 1 WHERE id = ?;',
        [parentTopicId, name, colorHex, iconKey, sortOrder, id],
      );
      return {
        id,
        parentTopicId,
        name,
        colorHex,
        iconKey,
        sortOrder,
        isActive: true,
        createdAt: Number(existing.created_at),
      };
    }

    const createdAt = Date.now();
    this.engine.run(
      'INSERT INTO topics (id, parent_topic_id, name, color_hex, icon_key, sort_order, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?);',
      [id, parentTopicId, name, colorHex, iconKey, sortOrder, createdAt],
    );
    return {
      id,
      parentTopicId,
      name,
      colorHex,
      iconKey,
      sortOrder,
      isActive: true,
      createdAt,
    };
  }

  archiveTopic(id: string): void {
    // Soft-archive only — preserves historical items & charts
    this.engine.run('UPDATE topics SET is_active = 0 WHERE id = ?;', [id]);
  }

  // ---------- Custom Field Definitions ----------

  listCustomFields(entityType?: CustomFieldEntity, includeArchived = false): CustomFieldDefinition[] {
    const clauses: string[] = [];
    const params: (string | number)[] = [];
    if (!includeArchived) clauses.push('is_active = 1');
    if (entityType) {
      clauses.push('entity_type = ?');
      params.push(entityType);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.engine
      .queryAll<Record<string, unknown>>(
        `SELECT * FROM custom_field_definitions ${where} ORDER BY sort_order ASC, label ASC;`,
        params,
      )
      .map((r) => ({
        id: String(r.id),
        entityType: r.entity_type as CustomFieldEntity,
        fieldKey: String(r.field_key),
        label: String(r.label),
        fieldType: r.field_type as CustomFieldType,
        options: safeJsonParse<string[]>(r.options_json, []),
        isRequired: Number(r.is_required) === 1,
        showInList: Number(r.show_in_list) === 1,
        chartGroupable: Number(r.chart_groupable) === 1,
        sortOrder: Number(r.sort_order),
        isActive: Number(r.is_active) === 1,
        createdAt: Number(r.created_at),
      }));
  }

  upsertCustomField(input: {
    id?: string;
    entityType: CustomFieldEntity;
    fieldKey?: string;
    label: string;
    fieldType: CustomFieldType;
    options?: string[];
    isRequired?: boolean;
    showInList?: boolean;
    chartGroupable?: boolean;
    sortOrder?: number;
  }): CustomFieldDefinition {
    const label = input.label.trim();
    if (!label) throw new Error('Custom field label is required.');
    const id = input.id ?? createId('cf');
    const existing = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM custom_field_definitions WHERE id = ?;',
      [id],
    );
    const fieldKey = existing
      ? String(existing.field_key)
      : input.fieldKey
        ? slugifyFieldKey(input.fieldKey)
        : slugifyFieldKey(`${input.entityType}_${label}`);
    const options = input.options?.map((o) => o.trim()).filter(Boolean) ?? [];
    const isRequired = Boolean(input.isRequired);
    const showInList = Boolean(input.showInList);
    const chartGroupable = input.fieldType === 'dropdown' && Boolean(input.chartGroupable);
    const sortOrder = input.sortOrder ?? this.listCustomFields(input.entityType, true).length;

    if (existing) {
      this.engine.run(
        `UPDATE custom_field_definitions
         SET entity_type = ?, label = ?, field_type = ?, options_json = ?,
             is_required = ?, show_in_list = ?, chart_groupable = ?, sort_order = ?, is_active = 1
         WHERE id = ?;`,
        [
          input.entityType,
          label,
          input.fieldType,
          JSON.stringify(options),
          isRequired ? 1 : 0,
          showInList ? 1 : 0,
          chartGroupable ? 1 : 0,
          sortOrder,
          id,
        ],
      );
      return {
        id,
        entityType: input.entityType,
        fieldKey,
        label,
        fieldType: input.fieldType,
        options,
        isRequired,
        showInList,
        chartGroupable,
        sortOrder,
        isActive: true,
        createdAt: Number(existing.created_at),
      };
    }

    const createdAt = Date.now();
    this.engine.run(
      `INSERT INTO custom_field_definitions
        (id, entity_type, field_key, label, field_type, options_json, is_required, show_in_list, chart_groupable, sort_order, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?);`,
      [
        id,
        input.entityType,
        fieldKey,
        label,
        input.fieldType,
        JSON.stringify(options),
        isRequired ? 1 : 0,
        showInList ? 1 : 0,
        chartGroupable ? 1 : 0,
        sortOrder,
        createdAt,
      ],
    );
    return {
      id,
      entityType: input.entityType,
      fieldKey,
      label,
      fieldType: input.fieldType,
      options,
      isRequired,
      showInList,
      chartGroupable,
      sortOrder,
      isActive: true,
      createdAt,
    };
  }

  archiveCustomField(id: string): void {
    this.engine.run('UPDATE custom_field_definitions SET is_active = 0 WHERE id = ?;', [id]);
  }

  // ---------- Units ----------

  listUnits(includeArchived = false): UnitDef[] {
    const sql = includeArchived
      ? 'SELECT * FROM units ORDER BY label ASC;'
      : 'SELECT * FROM units WHERE is_active = 1 ORDER BY label ASC;';
    return this.engine.queryAll<Record<string, unknown>>(sql).map((r) => ({
      id: String(r.id),
      code: String(r.code),
      label: String(r.label),
      isActive: Number(r.is_active) === 1,
    }));
  }

  addUnit(label: string, code?: string): UnitDef {
    const cleanLabel = label.trim();
    if (!cleanLabel) throw new Error('Unit name is required.');
    const cleanCode = slugifyFieldKey(code ?? cleanLabel);
    const existing = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM units WHERE code = ?;',
      [cleanCode],
    );
    if (existing) {
      this.engine.run('UPDATE units SET label = ?, is_active = 1 WHERE id = ?;', [
        cleanLabel,
        String(existing.id),
      ]);
      return {
        id: String(existing.id),
        code: cleanCode,
        label: cleanLabel,
        isActive: true,
      };
    }
    const id = createId('unit');
    this.engine.run(
      'INSERT INTO units (id, code, label, is_active) VALUES (?, ?, ?, 1);',
      [id, cleanCode, cleanLabel],
    );
    return { id, code: cleanCode, label: cleanLabel, isActive: true };
  }

  // ---------- Racks / Shelves ----------

  listRacks(includeArchived = false): RackBin[] {
    const sql = includeArchived
      ? 'SELECT * FROM racks_bins ORDER BY zone ASC, code ASC;'
      : 'SELECT * FROM racks_bins WHERE is_active = 1 ORDER BY zone ASC, code ASC;';
    return this.engine.queryAll<Record<string, unknown>>(sql).map((r) => ({
      id: String(r.id),
      code: String(r.code),
      label: String(r.label),
      zone: String(r.zone),
      capacityQtyMilli: Number(r.capacity_qty_milli),
      isActive: Number(r.is_active) === 1,
    }));
  }

  upsertRack(input: {
    id?: string;
    code: string;
    label: string;
    zone?: string;
    capacityQtyMilli?: number;
  }): RackBin {
    const id = input.id ?? createId('rack');
    const code = input.code.trim().toUpperCase();
    const label = input.label.trim();
    if (!code || !label) throw new Error('Rack code and label are required.');
    const zone = (input.zone ?? 'A').trim().toUpperCase();
    const capacityQtyMilli = Math.max(1000, Math.round(input.capacityQtyMilli ?? 100000));
    const existing = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM racks_bins WHERE id = ?;',
      [id],
    );
    if (existing) {
      this.engine.run(
        'UPDATE racks_bins SET code = ?, label = ?, zone = ?, capacity_qty_milli = ?, is_active = 1 WHERE id = ?;',
        [code, label, zone, capacityQtyMilli, id],
      );
    } else {
      this.engine.run(
        'INSERT INTO racks_bins (id, code, label, zone, capacity_qty_milli, is_active) VALUES (?, ?, ?, ?, ?, 1);',
        [id, code, label, zone, capacityQtyMilli],
      );
    }
    return { id, code, label, zone, capacityQtyMilli, isActive: true };
  }

  archiveRack(id: string): void {
    this.engine.run('UPDATE racks_bins SET is_active = 0 WHERE id = ?;', [id]);
  }

  // ---------- Parties (Suppliers / Buyers) ----------

  listParties(partyType?: PartyType, includeArchived = false): Party[] {
    const clauses: string[] = [];
    const params: string[] = [];
    if (!includeArchived) clauses.push('is_active = 1');
    if (partyType) {
      clauses.push('(party_type = ? OR party_type = ?)');
      params.push(partyType, 'both');
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    return this.engine
      .queryAll<Record<string, unknown>>(`SELECT * FROM parties ${where} ORDER BY name ASC;`, params)
      .map((r) => ({
        id: String(r.id),
        name: String(r.name),
        partyType: r.party_type as PartyType,
        phone: String(r.phone ?? ''),
        address: String(r.address ?? ''),
        notes: String(r.notes ?? ''),
        customValues: safeJsonParse<Record<string, string | number | boolean | null>>(
          r.custom_values_json,
          {},
        ),
        isActive: Number(r.is_active) === 1,
        createdAt: Number(r.created_at),
      }));
  }

  upsertParty(input: {
    id?: string;
    name: string;
    partyType: PartyType;
    phone?: string;
    address?: string;
    notes?: string;
    customValues?: Record<string, string | number | boolean | null>;
  }): Party {
    const name = input.name.trim();
    if (!name) throw new Error('Party name is required.');
    const id = input.id ?? createId('party');
    const existing = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM parties WHERE id = ?;',
      [id],
    );
    const phone = (input.phone ?? '').trim();
    const address = (input.address ?? '').trim();
    const notes = (input.notes ?? '').trim();
    const customValues = input.customValues ?? {};

    if (existing) {
      this.engine.run(
        'UPDATE parties SET name = ?, party_type = ?, phone = ?, address = ?, notes = ?, custom_values_json = ?, is_active = 1 WHERE id = ?;',
        [name, input.partyType, phone, address, notes, JSON.stringify(customValues), id],
      );
      return {
        id,
        name,
        partyType: input.partyType,
        phone,
        address,
        notes,
        customValues,
        isActive: true,
        createdAt: Number(existing.created_at),
      };
    }

    const createdAt = Date.now();
    this.engine.run(
      'INSERT INTO parties (id, name, party_type, phone, address, notes, custom_values_json, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?);',
      [id, name, input.partyType, phone, address, notes, JSON.stringify(customValues), createdAt],
    );
    return {
      id,
      name,
      partyType: input.partyType,
      phone,
      address,
      notes,
      customValues,
      isActive: true,
      createdAt,
    };
  }

  archiveParty(id: string): void {
    this.engine.run('UPDATE parties SET is_active = 0 WHERE id = ?;', [id]);
  }

  // ---------- Items ----------

  private mapItemRow(r: Record<string, unknown>): Item {
    return {
      id: String(r.id),
      sku: r.sku ? String(r.sku) : null,
      barcode: r.barcode ? String(r.barcode) : null,
      name: String(r.name),
      topicId: String(r.topic_id),
      unitId: String(r.unit_id),
      rackId: r.rack_id ? String(r.rack_id) : null,
      currentQtyMilli: Number(r.current_qty_milli),
      reorderQtyMilli: Number(r.reorder_qty_milli),
      maxQtyMilli: r.max_qty_milli !== null && r.max_qty_milli !== undefined ? Number(r.max_qty_milli) : null,
      costPricePaise: Number(r.cost_price_paise),
      supplyPricePaise: Number(r.supply_price_paise),
      packSizeMilli: r.pack_size_milli !== null && r.pack_size_milli !== undefined ? Number(r.pack_size_milli) : null,
      customValues: safeJsonParse<Record<string, string | number | boolean | null>>(
        r.custom_values_json,
        {},
      ),
      notes: String(r.notes ?? ''),
      isActive: Number(r.is_active) === 1,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    };
  }

  listItems(includeArchived = false): Item[] {
    const sql = includeArchived
      ? 'SELECT * FROM items ORDER BY name ASC;'
      : 'SELECT * FROM items WHERE is_active = 1 ORDER BY name ASC;';
    return this.engine.queryAll<Record<string, unknown>>(sql).map((r) => this.mapItemRow(r));
  }

  getItemById(id: string): Item | null {
    const row = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM items WHERE id = ?;',
      [id],
    );
    return row ? this.mapItemRow(row) : null;
  }

  findItemByBarcode(barcode: string): Item | null {
    const clean = barcode.trim();
    if (!clean) return null;
    const row = this.engine.queryOne<Record<string, unknown>>(
      'SELECT * FROM items WHERE barcode = ? AND is_active = 1 LIMIT 1;',
      [clean],
    );
    return row ? this.mapItemRow(row) : null;
  }

  upsertItem(input: {
    id?: string;
    sku?: string | null;
    barcode?: string | null;
    name: string;
    topicId: string;
    unitId: string;
    rackId?: string | null;
    currentQtyMilli?: number;
    reorderQtyMilli?: number;
    maxQtyMilli?: number | null;
    costPricePaise?: number;
    supplyPricePaise?: number;
    packSizeMilli?: number | null;
    customValues?: Record<string, string | number | boolean | null>;
    notes?: string;
  }): Item {
    const name = input.name.trim();
    if (!name) throw new Error('Item name is required.');
    const id = input.id ?? createId('item');
    const existing = this.getItemById(id);
    const now = Date.now();
    const sku = input.sku?.trim() || null;
    const barcode = input.barcode?.trim() || null;
    const rackId = input.rackId || null;
    const reorderQtyMilli = Math.max(0, Math.round(input.reorderQtyMilli ?? 0));
    const maxQtyMilli =
      input.maxQtyMilli !== null && input.maxQtyMilli !== undefined && input.maxQtyMilli > 0
        ? Math.round(input.maxQtyMilli)
        : null;
    const costPricePaise = Math.max(0, Math.round(input.costPricePaise ?? 0));
    const supplyPricePaise = Math.max(0, Math.round(input.supplyPricePaise ?? 0));
    const packSizeMilli =
      input.packSizeMilli !== null && input.packSizeMilli !== undefined && input.packSizeMilli > 0
        ? Math.round(input.packSizeMilli)
        : null;
    const customValues = input.customValues ?? {};
    const notes = (input.notes ?? '').trim();

    if (existing) {
      const nextQty =
        input.currentQtyMilli !== undefined
          ? Math.round(input.currentQtyMilli)
          : existing.currentQtyMilli;
      this.engine.run(
        `UPDATE items
         SET sku = ?, barcode = ?, name = ?, topic_id = ?, unit_id = ?, rack_id = ?,
             current_qty_milli = ?, reorder_qty_milli = ?, max_qty_milli = ?,
             cost_price_paise = ?, supply_price_paise = ?, pack_size_milli = ?,
             custom_values_json = ?, notes = ?, is_active = 1, updated_at = ?
         WHERE id = ?;`,
        [
          sku,
          barcode,
          name,
          input.topicId,
          input.unitId,
          rackId,
          nextQty,
          reorderQtyMilli,
          maxQtyMilli,
          costPricePaise,
          supplyPricePaise,
          packSizeMilli,
          JSON.stringify(customValues),
          notes,
          now,
          id,
        ],
      );
      return this.getItemById(id)!;
    }

    const openingQty = Math.round(input.currentQtyMilli ?? 0);
    this.engine.transaction(() => {
      this.engine.run(
        `INSERT INTO items
          (id, sku, barcode, name, topic_id, unit_id, rack_id, current_qty_milli, reorder_qty_milli, max_qty_milli,
           cost_price_paise, supply_price_paise, pack_size_milli, custom_values_json, notes, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?);`,
        [
          id,
          sku,
          barcode,
          name,
          input.topicId,
          input.unitId,
          rackId,
          0,
          reorderQtyMilli,
          maxQtyMilli,
          costPricePaise,
          supplyPricePaise,
          packSizeMilli,
          JSON.stringify(customValues),
          notes,
          now,
          now,
        ],
      );

      if (openingQty > 0) {
        const movId = createId('mov');
        this.engine.run(
          `INSERT INTO stock_movements
            (id, movement_type, party_id, reference_no, reason_tag, reversal_of_id, custom_values_json, notes, created_at)
           VALUES (?, 'stock_in', NULL, 'OPENING', 'Opening Stock', NULL, '{}', 'Initial opening stock', ?);`,
          [movId, now],
        );
        this.engine.run(
          `INSERT INTO movement_items
            (id, movement_id, item_id, batch_id, qty_delta_milli, unit_cost_paise, unit_price_paise, created_at)
           VALUES (?, ?, ?, NULL, ?, ?, ?, ?);`,
          [createId('mi'), movId, id, openingQty, costPricePaise, supplyPricePaise, now],
        );
        this.engine.run(
          'UPDATE items SET current_qty_milli = ?, updated_at = ? WHERE id = ?;',
          [openingQty, now, id],
        );
      }
    });

    return this.getItemById(id)!;
  }

  archiveItem(id: string): void {
    this.engine.run('UPDATE items SET is_active = 0, updated_at = ? WHERE id = ?;', [
      Date.now(),
      id,
    ]);
  }

  listBatches(itemId?: string): ItemBatch[] {
    const sql = itemId
      ? 'SELECT * FROM item_batches WHERE item_id = ? AND remaining_qty_milli > 0 ORDER BY expiry_date ASC;'
      : 'SELECT * FROM item_batches WHERE remaining_qty_milli > 0 ORDER BY expiry_date ASC;';
    const params = itemId ? [itemId] : [];
    return this.engine.queryAll<Record<string, unknown>>(sql, params).map((r) => ({
      id: String(r.id),
      itemId: String(r.item_id),
      batchNo: String(r.batch_no),
      expiryDate: r.expiry_date ? String(r.expiry_date) : null,
      remainingQtyMilli: Number(r.remaining_qty_milli),
      costPricePaise: Number(r.cost_price_paise),
      createdAt: Number(r.created_at),
    }));
  }

  // ---------- Atomic Stock Movements ----------

  recordStockIn(input: RecordMovementInput): StockMovement {
    return this.recordMovementInternal('stock_in', input);
  }

  recordStockOut(input: RecordMovementInput): StockMovement {
    return this.recordMovementInternal('stock_out', input);
  }

  recordAdjustment(input: RecordMovementInput): StockMovement {
    return this.recordMovementInternal('adjustment', input);
  }

  private recordMovementInternal(
    type: Exclude<MovementType, 'reversal'>,
    input: RecordMovementInput,
  ): StockMovement {
    if (!input.lines || input.lines.length === 0) {
      throw new Error('At least one item line is required.');
    }
    const settings = this.getSettings();
    const now = input.createdAt ?? Date.now();
    const movementId = createId('mov');

    this.engine.transaction(() => {
      this.engine.run(
        `INSERT INTO stock_movements
          (id, movement_type, party_id, reference_no, reason_tag, reversal_of_id, custom_values_json, notes, created_at)
         VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?);`,
        [
          movementId,
          type,
          input.partyId ?? null,
          (input.referenceNo ?? '').trim(),
          (input.reasonTag ?? '').trim(),
          JSON.stringify(input.customValues ?? {}),
          (input.notes ?? '').trim(),
          now,
        ],
      );

      for (const line of input.lines) {
        const item = this.getItemById(line.itemId);
        if (!item) throw new Error(`Item not found: ${line.itemId}`);

        const rawQty = Math.round(line.qtyMilli);
        if (type === 'stock_in' && rawQty <= 0) {
          throw new Error(`Stock-in quantity must be greater than zero for ${item.name}.`);
        }
        if (type === 'stock_out' && rawQty <= 0) {
          throw new Error(`Stock-out quantity must be greater than zero for ${item.name}.`);
        }
        if (type === 'adjustment' && rawQty === 0) {
          throw new Error(`Adjustment quantity cannot be zero for ${item.name}.`);
        }

        const deltaMilli = type === 'stock_out' ? -rawQty : rawQty;
        const nextQty = item.currentQtyMilli + deltaMilli;

        if (!settings.allowNegativeStock && deltaMilli < 0 && nextQty < 0) {
          throw new Error(
            `Insufficient stock for ${item.name}. Available: ${milliToQty(item.currentQtyMilli)}, requested: ${milliToQty(-deltaMilli)}.`,
          );
        }

        const unitCostPaise =
          line.unitCostPaise !== undefined ? Math.round(line.unitCostPaise) : item.costPricePaise;
        const unitPricePaise =
          line.unitPricePaise !== undefined ? Math.round(line.unitPricePaise) : item.supplyPricePaise;

        let batchId: string | null = null;
        if (type === 'stock_in' && (line.batchNo?.trim() || line.expiryDate)) {
          batchId = createId('batch');
          this.engine.run(
            `INSERT INTO item_batches (id, item_id, batch_no, expiry_date, remaining_qty_milli, cost_price_paise, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?);`,
            [
              batchId,
              item.id,
              line.batchNo?.trim() || `B-${new Date(now).toISOString().slice(0, 10)}`,
              line.expiryDate || null,
              deltaMilli,
              unitCostPaise,
              now,
            ],
          );
        } else if (type === 'stock_out' && settings.batchExpiryEnabled) {
          // Deduct FEFO (earliest expiry first)
          let remainingToDeduct = rawQty;
          const batches = this.listBatches(item.id);
          for (const b of batches) {
            if (remainingToDeduct <= 0) break;
            const take = Math.min(b.remainingQtyMilli, remainingToDeduct);
            this.engine.run(
              'UPDATE item_batches SET remaining_qty_milli = remaining_qty_milli - ? WHERE id = ?;',
              [take, b.id],
            );
            if (!batchId) batchId = b.id;
            remainingToDeduct -= take;
          }
        }

        this.engine.run(
          `INSERT INTO movement_items
            (id, movement_id, item_id, batch_id, qty_delta_milli, unit_cost_paise, unit_price_paise, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [createId('mi'), movementId, item.id, batchId, deltaMilli, unitCostPaise, unitPricePaise, now],
        );

        this.engine.run(
          'UPDATE items SET current_qty_milli = ?, updated_at = ? WHERE id = ?;',
          [nextQty, now, item.id],
        );
      }
    });

    const created = this.getMovementById(movementId);
    if (!created) throw new Error('Failed to load created movement.');
    return created;
  }

  reverseMovement(movementId: string, note = 'Reversed by user'): StockMovement {
    const original = this.getMovementById(movementId);
    if (!original) throw new Error('Movement not found.');
    if (original.movementType === 'reversal') {
      throw new Error('Cannot reverse a reversal entry.');
    }
    if (original.isReversed) {
      throw new Error('This movement has already been reversed.');
    }

    const settings = this.getSettings();
    const now = Date.now();
    const reversalId = createId('mov');

    this.engine.transaction(() => {
      this.engine.run(
        `INSERT INTO stock_movements
          (id, movement_type, party_id, reference_no, reason_tag, reversal_of_id, custom_values_json, notes, created_at)
         VALUES (?, 'reversal', ?, ?, 'Reversal', ?, '{}', ?, ?);`,
        [
          reversalId,
          original.partyId,
          original.referenceNo,
          original.id,
          note.trim(),
          now,
        ],
      );

      for (const line of original.items) {
        const item = this.getItemById(line.itemId);
        if (!item) throw new Error(`Item not found: ${line.itemId}`);
        const invertedDelta = -line.qtyDeltaMilli;
        const nextQty = item.currentQtyMilli + invertedDelta;
        if (!settings.allowNegativeStock && invertedDelta < 0 && nextQty < 0) {
          throw new Error(
            `Cannot reverse because ${item.name} only has ${milliToQty(item.currentQtyMilli)} left in stock.`,
          );
        }

        this.engine.run(
          `INSERT INTO movement_items
            (id, movement_id, item_id, batch_id, qty_delta_milli, unit_cost_paise, unit_price_paise, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            createId('mi'),
            reversalId,
            line.itemId,
            line.batchId,
            invertedDelta,
            line.unitCostPaise,
            line.unitPricePaise,
            now,
          ],
        );

        this.engine.run(
          'UPDATE items SET current_qty_milli = ?, updated_at = ? WHERE id = ?;',
          [nextQty, now, line.itemId],
        );
      }
    });

    return this.getMovementById(reversalId)!;
  }

  getMovementById(id: string): StockMovement | null {
    const row = this.engine.queryOne<Record<string, unknown>>(
      `SELECT m.*, p.name AS party_name,
              EXISTS(SELECT 1 FROM stock_movements r WHERE r.reversal_of_id = m.id) AS is_reversed
       FROM stock_movements m
       LEFT JOIN parties p ON p.id = m.party_id
       WHERE m.id = ?;`,
      [id],
    );
    if (!row) return null;
    const items = this.getMovementItemDetails([id]).get(id) ?? [];
    return {
      id: String(row.id),
      movementType: row.movement_type as MovementType,
      partyId: row.party_id ? String(row.party_id) : null,
      partyName: row.party_name ? String(row.party_name) : null,
      referenceNo: String(row.reference_no ?? ''),
      reasonTag: String(row.reason_tag ?? ''),
      reversalOfId: row.reversal_of_id ? String(row.reversal_of_id) : null,
      isReversed: Number(row.is_reversed) === 1,
      customValues: safeJsonParse<Record<string, string | number | boolean | null>>(
        row.custom_values_json,
        {},
      ),
      notes: String(row.notes ?? ''),
      createdAt: Number(row.created_at),
      items,
    };
  }

  private getMovementItemDetails(movementIds: string[]): Map<string, MovementItemDetail[]> {
    const map = new Map<string, MovementItemDetail[]>();
    if (movementIds.length === 0) return map;
    const placeholders = movementIds.map(() => '?').join(',');
    const rows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT mi.*, i.name AS item_name, u.label AS unit_label, b.batch_no
       FROM movement_items mi
       JOIN items i ON i.id = mi.item_id
       JOIN units u ON u.id = i.unit_id
       LEFT JOIN item_batches b ON b.id = mi.batch_id
       WHERE mi.movement_id IN (${placeholders})
       ORDER BY mi.created_at ASC;`,
      movementIds,
    );
    for (const r of rows) {
      const mId = String(r.movement_id);
      const list = map.get(mId) ?? [];
      list.push({
        id: String(r.id),
        movementId: mId,
        itemId: String(r.item_id),
        itemName: String(r.item_name),
        unitLabel: String(r.unit_label),
        batchId: r.batch_id ? String(r.batch_id) : null,
        batchNo: r.batch_no ? String(r.batch_no) : null,
        qtyDeltaMilli: Number(r.qty_delta_milli),
        unitCostPaise: Number(r.unit_cost_paise),
        unitPricePaise: Number(r.unit_price_paise),
        createdAt: Number(r.created_at),
      });
      map.set(mId, list);
    }
    return map;
  }

  listMovements(filter?: {
    movementType?: MovementType;
    limit?: number;
    itemId?: string;
  }): StockMovement[] {
    const clauses: string[] = [];
    const params: (string | number)[] = [];
    if (filter?.movementType) {
      clauses.push('m.movement_type = ?');
      params.push(filter.movementType);
    }
    if (filter?.itemId) {
      clauses.push('EXISTS(SELECT 1 FROM movement_items mi2 WHERE mi2.movement_id = m.id AND mi2.item_id = ?)');
      params.push(filter.itemId);
    }
    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limit = filter?.limit ?? 200;
    params.push(limit);

    const rows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT m.*, p.name AS party_name,
              EXISTS(SELECT 1 FROM stock_movements r WHERE r.reversal_of_id = m.id) AS is_reversed
       FROM stock_movements m
       LEFT JOIN parties p ON p.id = m.party_id
       ${where}
       ORDER BY m.created_at DESC
       LIMIT ?;`,
      params,
    );
    const ids = rows.map((r) => String(r.id));
    const itemsMap = this.getMovementItemDetails(ids);
    return rows.map((row) => ({
      id: String(row.id),
      movementType: row.movement_type as MovementType,
      partyId: row.party_id ? String(row.party_id) : null,
      partyName: row.party_name ? String(row.party_name) : null,
      referenceNo: String(row.reference_no ?? ''),
      reasonTag: String(row.reason_tag ?? ''),
      reversalOfId: row.reversal_of_id ? String(row.reversal_of_id) : null,
      isReversed: Number(row.is_reversed) === 1,
      customValues: safeJsonParse<Record<string, string | number | boolean | null>>(
        row.custom_values_json,
        {},
      ),
      notes: String(row.notes ?? ''),
      createdAt: Number(row.created_at),
      items: itemsMap.get(String(row.id)) ?? [],
    }));
  }

  // ---------- Backup History ----------

  listBackupHistory(limit = 20): BackupHistoryRow[] {
    return this.engine
      .queryAll<Record<string, unknown>>(
        'SELECT * FROM backup_history ORDER BY created_at DESC LIMIT ?;',
        [limit],
      )
      .map((r) => ({
        id: String(r.id),
        storagePath: String(r.storage_path),
        sha256Hash: String(r.sha256_hash),
        sizeBytes: Number(r.size_bytes),
        itemCount: Number(r.item_count),
        movementCount: Number(r.movement_count),
        source: (r.source as 'cloud' | 'local_file') ?? 'cloud',
        status: r.status as 'ok' | 'pending' | 'failed',
        errorMessage: r.error_message ? String(r.error_message) : null,
        createdAt: Number(r.created_at),
      }));
  }

  recordBackupLog(entry: Omit<BackupHistoryRow, 'id' | 'createdAt'> & { createdAt?: number }): void {
    this.engine.run(
      `INSERT INTO backup_history
        (id, storage_path, sha256_hash, size_bytes, item_count, movement_count, source, status, error_message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        createId('bak'),
        entry.storagePath,
        entry.sha256Hash,
        entry.sizeBytes,
        entry.itemCount,
        entry.movementCount,
        entry.source,
        entry.status,
        entry.errorMessage,
        entry.createdAt ?? Date.now(),
      ],
    );
  }

  getSummaryCounts(): { items: number; movements: number; parties: number; topics: number } {
    const items = Number(
      this.engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM items WHERE is_active = 1;')?.c ?? 0,
    );
    const movements = Number(
      this.engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM stock_movements;')?.c ?? 0,
    );
    const parties = Number(
      this.engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM parties WHERE is_active = 1;')?.c ?? 0,
    );
    const topics = Number(
      this.engine.queryOne<{ c: number }>('SELECT COUNT(*) AS c FROM topics WHERE is_active = 1;')?.c ?? 0,
    );
    return { items, movements, parties, topics };
  }

  // ---------- Analytics Queries (All 8 Live Charts & Diagrams) ----------

  private getExpiringItemIds(withinDays = 30): Set<string> {
    const settings = this.getSettings();
    if (!settings.batchExpiryEnabled) return new Set();
    const cutoff = new Date(Date.now() + withinDays * 86400000).toISOString().slice(0, 10);
    const rows = this.engine.queryAll<{ item_id: string }>(
      `SELECT DISTINCT item_id FROM item_batches
       WHERE remaining_qty_milli > 0 AND expiry_date IS NOT NULL AND expiry_date <= ?;`,
      [cutoff],
    );
    return new Set(rows.map((r) => String(r.item_id)));
  }

  getStockHealthStats(): StockHealthStats {
    const items = this.listItems(false);
    const expiring = this.getExpiringItemIds(30);
    const stats: StockHealthStats = {
      totalActive: items.length,
      healthy: 0,
      lowStock: 0,
      outOfStock: 0,
      overstock: 0,
      expiringSoon: 0,
      totalValuationPaise: 0,
    };
    for (const item of items) {
      stats.totalValuationPaise += Math.round(
        (Math.max(0, item.currentQtyMilli) * item.costPricePaise) / 1000,
      );
      const status = getItemHealthStatus(item, expiring.has(item.id));
      if (status === 'healthy') stats.healthy += 1;
      else if (status === 'low_stock') stats.lowStock += 1;
      else if (status === 'out_of_stock') stats.outOfStock += 1;
      else if (status === 'overstock') stats.overstock += 1;
      else if (status === 'expiring_soon') stats.expiringSoon += 1;
    }
    return stats;
  }

  getInOutTrends(days = 30): InOutTrendPoint[] {
    const buckets = new Map<string, InOutTrendPoint>();
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 86400000);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      buckets.set(dateKey, {
        dateKey,
        label,
        inUnits: 0,
        outUnits: 0,
        inValueRupees: 0,
        outValueRupees: 0,
        netUnits: 0,
      });
    }

    const startMs = now.getTime() - (days - 1) * 86400000;
    const rows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT m.movement_type, m.created_at, mi.qty_delta_milli, mi.unit_cost_paise, mi.unit_price_paise
       FROM movement_items mi
       JOIN stock_movements m ON m.id = mi.movement_id
       WHERE m.created_at >= ? AND m.movement_type IN ('stock_in', 'stock_out');`,
      [startMs],
    );

    for (const r of rows) {
      const key = new Date(Number(r.created_at)).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      const units = milliToQty(Math.abs(Number(r.qty_delta_milli)));
      if (r.movement_type === 'stock_in') {
        bucket.inUnits += units;
        bucket.inValueRupees += units * paiseToRupees(Number(r.unit_cost_paise));
      } else {
        bucket.outUnits += units;
        bucket.outValueRupees += units * paiseToRupees(Number(r.unit_price_paise));
      }
      bucket.netUnits = Number((bucket.inUnits - bucket.outUnits).toFixed(2));
    }

    return Array.from(buckets.values()).map((b) => ({
      ...b,
      inUnits: Number(b.inUnits.toFixed(2)),
      outUnits: Number(b.outUnits.toFixed(2)),
      inValueRupees: Math.round(b.inValueRupees),
      outValueRupees: Math.round(b.outValueRupees),
    }));
  }

  getValuationTrend(days = 30): ValuationTrendPoint[] {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const startMs = now.getTime() - (days - 1) * 86400000;

    const currentTotal = paiseToRupees(this.getStockHealthStats().totalValuationPaise);

    // Compute daily net cost value delta to walk backwards accurately from current valuation
    const rows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT m.created_at, mi.qty_delta_milli, mi.unit_cost_paise
       FROM movement_items mi
       JOIN stock_movements m ON m.id = mi.movement_id
       WHERE m.created_at >= ?;`,
      [startMs],
    );

    const deltaByDay = new Map<string, number>();
    for (const r of rows) {
      const key = new Date(Number(r.created_at)).toISOString().slice(0, 10);
      const val = milliToQty(Number(r.qty_delta_milli)) * paiseToRupees(Number(r.unit_cost_paise));
      deltaByDay.set(key, (deltaByDay.get(key) ?? 0) + val);
    }

    const keys: { dateKey: string; label: string }[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now.getTime() - i * 86400000);
      keys.push({
        dateKey: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      });
    }

    const points: ValuationTrendPoint[] = new Array(keys.length);
    let running = currentTotal;
    for (let i = keys.length - 1; i >= 0; i -= 1) {
      points[i] = {
        dateKey: keys[i].dateKey,
        label: keys[i].label,
        valuationRupees: Math.max(0, Math.round(running)),
      };
      running -= deltaByDay.get(keys[i].dateKey) ?? 0;
    }

    return points;
  }

  getBreakdownByDimension(dimension: string): BreakdownSlice[] {
    const items = this.listItems(false);
    const topics = new Map(this.listTopics(true).map((t) => [t.id, t]));
    const groups = new Map<string, BreakdownSlice>();
    let colorIdx = 0;

    const isCustom = dimension.startsWith('custom:');
    const fieldKey = isCustom ? dimension.slice('custom:'.length) : '';

    for (const item of items) {
      let key = 'unassigned';
      let label = 'Unassigned';
      let color = PALETTE[colorIdx % PALETTE.length];

      if (!isCustom) {
        const topic = topics.get(item.topicId);
        key = item.topicId;
        label = topic?.name ?? 'Archived Topic';
        color = topic?.colorHex ?? color;
      } else {
        const rawVal = item.customValues[fieldKey];
        const strVal = rawVal !== null && rawVal !== undefined && String(rawVal).trim() !== ''
          ? String(rawVal).trim()
          : 'Not Set';
        key = strVal;
        label = strVal;
      }

      if (!groups.has(key)) {
        groups.set(key, {
          key,
          label,
          color: isCustom ? PALETTE[colorIdx % PALETTE.length] : color,
          itemCount: 0,
          totalUnits: 0,
          totalValueRupees: 0,
        });
        colorIdx += 1;
      }

      const g = groups.get(key)!;
      g.itemCount += 1;
      const units = Math.max(0, milliToQty(item.currentQtyMilli));
      g.totalUnits = Number((g.totalUnits + units).toFixed(2));
      g.totalValueRupees += Math.round(units * paiseToRupees(item.costPricePaise));
    }

    return Array.from(groups.values()).sort((a, b) => b.totalValueRupees - a.totalValueRupees);
  }

  getAbcAndDeadStock(deadDays = 30): {
    fastMovers: AbcMoverRow[];
    deadStock: AbcMoverRow[];
  } {
    const items = this.listItems(false);
    const topics = new Map(this.listTopics(true).map((t) => [t.id, t.name]));
    const units = new Map(this.listUnits(true).map((u) => [u.id, u.label]));
    const now = Date.now();
    const cutoff = now - deadDays * 86400000;

    const outRows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT mi.item_id,
              SUM(ABS(mi.qty_delta_milli)) AS total_milli,
              SUM(ABS(mi.qty_delta_milli) * mi.unit_price_paise) AS total_val_scaled,
              MAX(m.created_at) AS last_out_at
       FROM movement_items mi
       JOIN stock_movements m ON m.id = mi.movement_id
       WHERE m.movement_type = 'stock_out' AND m.created_at >= ?
       GROUP BY mi.item_id;`,
      [cutoff],
    );

    const outMap = new Map<string, { qty: number; val: number; lastOut: number }>();
    for (const r of outRows) {
      outMap.set(String(r.item_id), {
        qty: milliToQty(Number(r.total_milli)),
        val: Number(r.total_val_scaled) / 100000,
        lastOut: Number(r.last_out_at),
      });
    }

    const totalDispatchedVal = Array.from(outMap.values()).reduce((s, x) => s + x.val, 0);

    const enriched: AbcMoverRow[] = items.map((item) => {
      const stat = outMap.get(item.id);
      const dispatchedUnits = stat ? Number(stat.qty.toFixed(2)) : 0;
      const dispatchedValueRupees = stat ? Math.round(stat.val) : 0;
      const daysSinceLastOut = stat ? Math.floor((now - stat.lastOut) / 86400000) : null;
      return {
        itemId: item.id,
        name: item.name,
        topicName: topics.get(item.topicId) ?? 'General',
        unitLabel: units.get(item.unitId) ?? 'pcs',
        dispatchedUnits,
        dispatchedValueRupees,
        currentUnits: milliToQty(item.currentQtyMilli),
        tier: dispatchedUnits === 0 ? 'DEAD' : 'C',
        daysSinceLastOut,
      };
    });

    const movers = enriched
      .filter((r) => r.dispatchedUnits > 0)
      .sort((a, b) => b.dispatchedValueRupees - a.dispatchedValueRupees);

    let cumulative = 0;
    for (const m of movers) {
      const share = totalDispatchedVal > 0 ? m.dispatchedValueRupees / totalDispatchedVal : 0;
      cumulative += share;
      if (cumulative <= 0.7 || m === movers[0]) m.tier = 'A';
      else if (cumulative <= 0.9) m.tier = 'B';
      else m.tier = 'C';
    }

    const deadStock = enriched
      .filter((r) => r.dispatchedUnits === 0 && r.currentUnits > 0)
      .sort((a, b) => b.currentUnits - a.currentUnits);

    return {
      fastMovers: movers.slice(0, 10),
      deadStock,
    };
  }

  getReorderAlerts(): ReorderAlertRow[] {
    const items = this.listItems(false);
    const topics = new Map(this.listTopics(true).map((t) => [t.id, t.name]));
    const units = new Map(this.listUnits(true).map((u) => [u.id, u.label]));

    const alerts: ReorderAlertRow[] = [];
    for (const item of items) {
      const isOut = item.currentQtyMilli <= 0;
      const isLow = item.reorderQtyMilli > 0 && item.currentQtyMilli <= item.reorderQtyMilli;
      if (!isOut && !isLow) continue;
      const target = Math.max(1, item.reorderQtyMilli * 2);
      const ratio = isOut ? 0 : Math.min(1, item.currentQtyMilli / target);
      alerts.push({
        itemId: item.id,
        name: item.name,
        topicName: topics.get(item.topicId) ?? 'General',
        unitLabel: units.get(item.unitId) ?? 'pcs',
        currentQtyMilli: item.currentQtyMilli,
        reorderQtyMilli: item.reorderQtyMilli,
        ratio,
        status: isOut ? 'out_of_stock' : 'low_stock',
      });
    }

    return alerts.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'out_of_stock' ? -1 : 1;
      return a.ratio - b.ratio;
    });
  }

  getSupplyFlowData(days = 30): SupplyFlowData {
    const cutoff = Date.now() - days * 86400000;
    const supRows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT m.party_id, COALESCE(p.name, 'Direct / Walk-In') AS party_name,
              SUM(ABS(mi.qty_delta_milli)) AS units_milli,
              SUM(ABS(mi.qty_delta_milli) * mi.unit_cost_paise) AS val_scaled
       FROM movement_items mi
       JOIN stock_movements m ON m.id = mi.movement_id
       LEFT JOIN parties p ON p.id = m.party_id
       WHERE m.movement_type = 'stock_in' AND m.created_at >= ?
       GROUP BY m.party_id
       ORDER BY val_scaled DESC
       LIMIT 5;`,
      [cutoff],
    );

    const buyRows = this.engine.queryAll<Record<string, unknown>>(
      `SELECT m.party_id, COALESCE(p.name, 'Retail / Counter') AS party_name,
              SUM(ABS(mi.qty_delta_milli)) AS units_milli,
              SUM(ABS(mi.qty_delta_milli) * mi.unit_price_paise) AS val_scaled
       FROM movement_items mi
       JOIN stock_movements m ON m.id = mi.movement_id
       LEFT JOIN parties p ON p.id = m.party_id
       WHERE m.movement_type = 'stock_out' AND m.created_at >= ?
       GROUP BY m.party_id
       ORDER BY val_scaled DESC
       LIMIT 5;`,
      [cutoff],
    );

    const suppliers = supRows.map((r) => ({
      partyId: r.party_id ? String(r.party_id) : null,
      name: String(r.party_name),
      units: Number(milliToQty(Number(r.units_milli)).toFixed(1)),
      valueRupees: Math.round(Number(r.val_scaled) / 100000),
    }));

    const buyers = buyRows.map((r) => ({
      partyId: r.party_id ? String(r.party_id) : null,
      name: String(r.party_name),
      units: Number(milliToQty(Number(r.units_milli)).toFixed(1)),
      valueRupees: Math.round(Number(r.val_scaled) / 100000),
    }));

    return {
      suppliers,
      buyers,
      totalInValueRupees: suppliers.reduce((s, x) => s + x.valueRupees, 0),
      totalOutValueRupees: buyers.reduce((s, x) => s + x.valueRupees, 0),
    };
  }

  getRackUtilization(): RackUtilizationRow[] {
    const racks = this.listRacks(false);
    const items = this.listItems(false);
    return racks.map((rack) => {
      const rackItems = items.filter((i) => i.rackId === rack.id);
      const usedMilli = rackItems.reduce((s, i) => s + Math.max(0, i.currentQtyMilli), 0);
      const fillPercent = Math.min(100, Math.round((usedMilli / Math.max(1, rack.capacityQtyMilli)) * 100));
      const hasLowStock = rackItems.some(
        (i) => i.currentQtyMilli <= 0 || (i.reorderQtyMilli > 0 && i.currentQtyMilli <= i.reorderQtyMilli),
      );
      let status: RackUtilizationRow['status'] = 'normal';
      if (rackItems.length === 0 || usedMilli === 0) status = 'empty';
      else if (hasLowStock) status = 'alert';
      else if (fillPercent >= 80) status = 'near_full';

      return {
        rackId: rack.id,
        code: rack.code,
        label: rack.label,
        zone: rack.zone,
        capacityUnits: Number(milliToQty(rack.capacityQtyMilli).toFixed(1)),
        usedUnits: Number(milliToQty(usedMilli).toFixed(1)),
        fillPercent,
        itemCount: rackItems.length,
        hasLowStock,
        status,
      };
    });
  }
}
