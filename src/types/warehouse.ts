export type AppLanguage = 'en' | 'bn' | 'hi';

export type MovementType = 'stock_in' | 'stock_out' | 'adjustment' | 'reversal';

export type PartyType = 'supplier' | 'buyer' | 'both';

export type CustomFieldEntity = 'item' | 'movement' | 'party';

export type CustomFieldType = 'text' | 'number' | 'dropdown' | 'date' | 'boolean';

export type StockHealthStatus =
  | 'healthy'
  | 'low_stock'
  | 'out_of_stock'
  | 'overstock'
  | 'expiring_soon';

export interface WarehouseProfile {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  address: string;
  currencySymbol: string;
  defaultLanguage: AppLanguage;
  createdAt: number;
  updatedAt: number;
}

export interface DashboardWidgetsConfig {
  stockHealth: boolean;
  inOutTrend: boolean;
  valuationTrend: boolean;
  topicBreakdown: boolean;
  abcDeadStock: boolean;
  reorderAlerts: boolean;
  supplyFlow: boolean;
  rackMap: boolean;
}

export interface WarehouseSettings {
  id: string;
  batchExpiryEnabled: boolean;
  rackBinEnabled: boolean;
  barcodeEnabled: boolean;
  packConversionEnabled: boolean;
  allowNegativeStock: boolean;
  dailyBackupEnabled: boolean;
  adjustmentReasons: string[];
  dashboardWidgets: DashboardWidgetsConfig;
  defaultChartDays: number;
  updatedAt: number;
}

export interface Topic {
  id: string;
  parentTopicId: string | null;
  name: string;
  colorHex: string;
  iconKey: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: number;
}

export interface CustomFieldDefinition {
  id: string;
  entityType: CustomFieldEntity;
  fieldKey: string;
  label: string;
  fieldType: CustomFieldType;
  options: string[];
  isRequired: boolean;
  showInList: boolean;
  chartGroupable: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: number;
}

export interface UnitDef {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
}

export interface RackBin {
  id: string;
  code: string;
  label: string;
  zone: string;
  capacityQtyMilli: number;
  isActive: boolean;
}

export interface Item {
  id: string;
  sku: string | null;
  barcode: string | null;
  name: string;
  topicId: string;
  unitId: string;
  rackId: string | null;
  currentQtyMilli: number;
  reorderQtyMilli: number;
  maxQtyMilli: number | null;
  costPricePaise: number;
  supplyPricePaise: number;
  packSizeMilli: number | null;
  customValues: Record<string, string | number | boolean | null>;
  notes: string;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ItemBatch {
  id: string;
  itemId: string;
  batchNo: string;
  expiryDate: string | null; // YYYY-MM-DD
  remainingQtyMilli: number;
  costPricePaise: number;
  createdAt: number;
}

export interface Party {
  id: string;
  name: string;
  partyType: PartyType;
  phone: string;
  address: string;
  notes: string;
  customValues: Record<string, string | number | boolean | null>;
  isActive: boolean;
  createdAt: number;
}

export interface MovementItemDetail {
  id: string;
  movementId: string;
  itemId: string;
  itemName: string;
  unitLabel: string;
  batchId: string | null;
  batchNo: string | null;
  qtyDeltaMilli: number;
  unitCostPaise: number;
  unitPricePaise: number;
  createdAt: number;
}

export interface StockMovement {
  id: string;
  movementType: MovementType;
  partyId: string | null;
  partyName: string | null;
  referenceNo: string;
  reasonTag: string;
  reversalOfId: string | null;
  isReversed: boolean;
  customValues: Record<string, string | number | boolean | null>;
  notes: string;
  createdAt: number;
  items: MovementItemDetail[];
}

export interface BackupHistoryRow {
  id: string;
  storagePath: string;
  sha256Hash: string;
  sizeBytes: number;
  itemCount: number;
  movementCount: number;
  source: 'cloud' | 'local_file';
  status: 'ok' | 'pending' | 'failed';
  errorMessage: string | null;
  createdAt: number;
}

export interface StockHealthStats {
  totalActive: number;
  healthy: number;
  lowStock: number;
  outOfStock: number;
  overstock: number;
  expiringSoon: number;
  totalValuationPaise: number;
}

export interface InOutTrendPoint {
  dateKey: string;
  label: string;
  inUnits: number;
  outUnits: number;
  inValueRupees: number;
  outValueRupees: number;
  netUnits: number;
}

export interface ValuationTrendPoint {
  dateKey: string;
  label: string;
  valuationRupees: number;
}

export interface BreakdownSlice {
  key: string;
  label: string;
  color: string;
  itemCount: number;
  totalUnits: number;
  totalValueRupees: number;
}

export interface AbcMoverRow {
  itemId: string;
  name: string;
  topicName: string;
  unitLabel: string;
  dispatchedUnits: number;
  dispatchedValueRupees: number;
  currentUnits: number;
  tier: 'A' | 'B' | 'C' | 'DEAD';
  daysSinceLastOut: number | null;
}

export interface ReorderAlertRow {
  itemId: string;
  name: string;
  topicName: string;
  unitLabel: string;
  currentQtyMilli: number;
  reorderQtyMilli: number;
  ratio: number;
  status: 'out_of_stock' | 'low_stock';
}

export interface SupplyFlowNode {
  partyId: string | null;
  name: string;
  units: number;
  valueRupees: number;
}

export interface SupplyFlowData {
  suppliers: SupplyFlowNode[];
  buyers: SupplyFlowNode[];
  totalInValueRupees: number;
  totalOutValueRupees: number;
}

export interface RackUtilizationRow {
  rackId: string;
  code: string;
  label: string;
  zone: string;
  capacityUnits: number;
  usedUnits: number;
  fillPercent: number;
  itemCount: number;
  hasLowStock: boolean;
  status: 'empty' | 'normal' | 'near_full' | 'alert';
}

export interface MovementLineInput {
  itemId: string;
  qtyMilli: number; // positive for stock_in/stock_out; signed for adjustment
  unitCostPaise?: number;
  unitPricePaise?: number;
  batchNo?: string;
  expiryDate?: string | null;
}

export interface RecordMovementInput {
  partyId?: string | null;
  referenceNo?: string;
  reasonTag?: string;
  notes?: string;
  customValues?: Record<string, string | number | boolean | null>;
  createdAt?: number;
  lines: MovementLineInput[];
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function qtyToMilli(qty: number): number {
  if (!Number.isFinite(qty)) return 0;
  return Math.round(qty * 1000);
}

export function milliToQty(milli: number): number {
  return milli / 1000;
}

export function formatCurrency(paise: number, symbol = '₹'): string {
  const value = paise / 100;
  return `${symbol}${value.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatRupeesCompact(rupees: number, symbol = '₹'): string {
  if (Math.abs(rupees) >= 100000) {
    return `${symbol}${(rupees / 100000).toFixed(1)}L`;
  }
  if (Math.abs(rupees) >= 1000) {
    return `${symbol}${(rupees / 1000).toFixed(1)}k`;
  }
  return `${symbol}${Math.round(rupees).toLocaleString('en-IN')}`;
}

export function formatQty(milli: number): string {
  const val = milli / 1000;
  if (Number.isInteger(val)) return String(val);
  return val.toFixed(3).replace(/\.?0+$/, '');
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function slugifyFieldKey(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || `field_${Date.now().toString(36)}`;
}

export function getItemHealthStatus(
  item: Item,
  hasExpiringBatch = false,
): StockHealthStatus {
  if (item.currentQtyMilli <= 0) return 'out_of_stock';
  if (hasExpiringBatch) return 'expiring_soon';
  if (item.reorderQtyMilli > 0 && item.currentQtyMilli <= item.reorderQtyMilli) {
    return 'low_stock';
  }
  if (item.maxQtyMilli !== null && item.maxQtyMilli > 0 && item.currentQtyMilli > item.maxQtyMilli) {
    return 'overstock';
  }
  return 'healthy';
}
