export const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS warehouse_profile (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  owner_name       TEXT NOT NULL DEFAULT '',
  phone            TEXT NOT NULL DEFAULT '',
  address          TEXT NOT NULL DEFAULT '',
  currency_symbol  TEXT NOT NULL DEFAULT '₹',
  default_language TEXT NOT NULL DEFAULT 'en',
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS warehouse_settings (
  id                      TEXT PRIMARY KEY,
  batch_expiry_enabled    INTEGER NOT NULL DEFAULT 0,
  rack_bin_enabled        INTEGER NOT NULL DEFAULT 1,
  barcode_enabled         INTEGER NOT NULL DEFAULT 1,
  pack_conversion_enabled INTEGER NOT NULL DEFAULT 0,
  allow_negative_stock    INTEGER NOT NULL DEFAULT 0,
  daily_backup_enabled    INTEGER NOT NULL DEFAULT 1,
  adjustment_reasons_json TEXT NOT NULL DEFAULT '[]',
  dashboard_widgets_json  TEXT NOT NULL DEFAULT '{}',
  default_chart_days      INTEGER NOT NULL DEFAULT 30,
  updated_at              INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS topics (
  id              TEXT PRIMARY KEY,
  parent_topic_id TEXT REFERENCES topics(id),
  name            TEXT NOT NULL,
  color_hex       TEXT NOT NULL DEFAULT '#0F766E',
  icon_key        TEXT NOT NULL DEFAULT 'box',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_field_definitions (
  id              TEXT PRIMARY KEY,
  entity_type     TEXT NOT NULL CHECK (entity_type IN ('item', 'movement', 'party')),
  field_key       TEXT NOT NULL UNIQUE,
  label           TEXT NOT NULL,
  field_type      TEXT NOT NULL CHECK (field_type IN ('text', 'number', 'dropdown', 'date', 'boolean')),
  options_json    TEXT NOT NULL DEFAULT '[]',
  is_required     INTEGER NOT NULL DEFAULT 0,
  show_in_list    INTEGER NOT NULL DEFAULT 0,
  chart_groupable INTEGER NOT NULL DEFAULT 0,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_active       INTEGER NOT NULL DEFAULT 1,
  created_at      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS units (
  id        TEXT PRIMARY KEY,
  code      TEXT NOT NULL UNIQUE,
  label     TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS racks_bins (
  id                 TEXT PRIMARY KEY,
  code               TEXT NOT NULL UNIQUE,
  label              TEXT NOT NULL,
  zone               TEXT NOT NULL DEFAULT 'A',
  capacity_qty_milli INTEGER NOT NULL DEFAULT 100000,
  is_active          INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS items (
  id                 TEXT PRIMARY KEY,
  sku                TEXT,
  barcode            TEXT,
  name               TEXT NOT NULL,
  topic_id           TEXT NOT NULL REFERENCES topics(id),
  unit_id            TEXT NOT NULL REFERENCES units(id),
  rack_id            TEXT REFERENCES racks_bins(id),
  current_qty_milli  INTEGER NOT NULL DEFAULT 0,
  reorder_qty_milli  INTEGER NOT NULL DEFAULT 0,
  max_qty_milli      INTEGER,
  cost_price_paise   INTEGER NOT NULL DEFAULT 0,
  supply_price_paise INTEGER NOT NULL DEFAULT 0,
  pack_size_milli    INTEGER,
  custom_values_json TEXT NOT NULL DEFAULT '{}',
  notes              TEXT NOT NULL DEFAULT '',
  is_active          INTEGER NOT NULL DEFAULT 1,
  created_at         INTEGER NOT NULL,
  updated_at         INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS item_batches (
  id                  TEXT PRIMARY KEY,
  item_id             TEXT NOT NULL REFERENCES items(id),
  batch_no            TEXT NOT NULL,
  expiry_date         TEXT,
  remaining_qty_milli INTEGER NOT NULL DEFAULT 0,
  cost_price_paise    INTEGER NOT NULL DEFAULT 0,
  created_at          INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS parties (
  id                 TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  party_type         TEXT NOT NULL CHECK (party_type IN ('supplier', 'buyer', 'both')),
  phone              TEXT NOT NULL DEFAULT '',
  address            TEXT NOT NULL DEFAULT '',
  notes              TEXT NOT NULL DEFAULT '',
  custom_values_json TEXT NOT NULL DEFAULT '{}',
  is_active          INTEGER NOT NULL DEFAULT 1,
  created_at         INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id                 TEXT PRIMARY KEY,
  movement_type      TEXT NOT NULL CHECK (movement_type IN ('stock_in', 'stock_out', 'adjustment', 'reversal')),
  party_id           TEXT REFERENCES parties(id),
  reference_no       TEXT NOT NULL DEFAULT '',
  reason_tag         TEXT NOT NULL DEFAULT '',
  reversal_of_id     TEXT REFERENCES stock_movements(id),
  custom_values_json TEXT NOT NULL DEFAULT '{}',
  notes              TEXT NOT NULL DEFAULT '',
  created_at         INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS movement_items (
  id               TEXT PRIMARY KEY,
  movement_id      TEXT NOT NULL REFERENCES stock_movements(id),
  item_id          TEXT NOT NULL REFERENCES items(id),
  batch_id         TEXT REFERENCES item_batches(id),
  qty_delta_milli  INTEGER NOT NULL,
  unit_cost_paise  INTEGER NOT NULL DEFAULT 0,
  unit_price_paise INTEGER NOT NULL DEFAULT 0,
  created_at       INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS backup_history (
  id             TEXT PRIMARY KEY,
  storage_path   TEXT NOT NULL,
  sha256_hash    TEXT NOT NULL,
  size_bytes     INTEGER NOT NULL,
  item_count     INTEGER NOT NULL DEFAULT 0,
  movement_count INTEGER NOT NULL DEFAULT 0,
  source         TEXT NOT NULL DEFAULT 'cloud',
  status         TEXT NOT NULL CHECK (status IN ('ok', 'pending', 'failed')),
  error_message  TEXT,
  created_at     INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_items_topic_active  ON items (topic_id, is_active);
CREATE INDEX IF NOT EXISTS idx_items_barcode       ON items (barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_movements_type_time ON stock_movements (movement_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mov_items_item_time ON movement_items (item_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_batches_item_expiry ON item_batches (item_id, expiry_date);
`;
