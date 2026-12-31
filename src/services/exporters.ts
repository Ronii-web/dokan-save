import {
  type Item,
  type StockMovement,
  type Topic,
  type UnitDef,
  type WarehouseProfile,
  formatCurrency,
  formatQty,
} from '../types/warehouse';

function escapeCsv(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function triggerFileDownload(filename: string, content: BlobPart, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportItemsCsv(items: Item[], topics: Topic[], units: UnitDef[]): void {
  const topicMap = new Map(topics.map((t) => [t.id, t.name]));
  const unitMap = new Map(units.map((u) => [u.id, u.label]));
  const header = [
    'Name',
    'SKU',
    'Barcode',
    'Topic',
    'Unit',
    'Current Qty',
    'Reorder Level',
    'Cost Price',
    'Supply Price',
    'Notes',
  ];
  const rows = items.map((i) => [
    i.name,
    i.sku ?? '',
    i.barcode ?? '',
    topicMap.get(i.topicId) ?? '',
    unitMap.get(i.unitId) ?? '',
    formatQty(i.currentQtyMilli),
    formatQty(i.reorderQtyMilli),
    (i.costPricePaise / 100).toFixed(2),
    (i.supplyPricePaise / 100).toFixed(2),
    i.notes,
  ]);
  const csv = [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
  triggerFileDownload(`dokan-save-items-${new Date().toISOString().slice(0, 10)}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8;');
}

export function exportMovementsCsv(movements: StockMovement[]): void {
  const header = ['Date', 'Type', 'Party', 'Reference', 'Reason', 'Item', 'Qty Delta', 'Unit', 'Notes'];
  const rows: string[][] = [];
  for (const m of movements) {
    const dateStr = new Date(m.createdAt).toLocaleString('en-IN');
    for (const line of m.items) {
      rows.push([
        dateStr,
        m.movementType,
        m.partyName ?? '',
        m.referenceNo,
        m.reasonTag,
        line.itemName,
        formatQty(line.qtyDeltaMilli),
        line.unitLabel,
        m.notes,
      ].map(escapeCsv));
    }
  }
  const csv = [header.map(escapeCsv), ...rows].map((r) => r.join(',')).join('\n');
  triggerFileDownload(`dokan-save-movements-${new Date().toISOString().slice(0, 10)}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8;');
}

function openPrintableHtml(title: string, bodyHtml: string): void {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: system-ui, "Noto Sans Bengali", "Noto Sans Devanagari", sans-serif; color: #0f172a; padding: 28px; }
  h1 { margin: 0 0 4px; font-size: 22px; color: #0f766e; }
  .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; }
  th { background: #f1f5f9; font-weight: 600; }
  .num { text-align: right; }
  .total { font-weight: 700; background: #f0fdfa; }
  @media print { button { display: none; } }
</style>
</head>
<body>
<button onclick="window.print()" style="float:right;padding:8px 14px;background:#0f766e;color:white;border:none;border-radius:6px;cursor:pointer;">Print / Save PDF</button>
${bodyHtml}
</body>
</html>`);
  win.document.close();
}

export function printStockSheet(
  profile: WarehouseProfile,
  items: Item[],
  topics: Topic[],
  units: UnitDef[],
): void {
  const topicMap = new Map(topics.map((t) => [t.id, t.name]));
  const unitMap = new Map(units.map((u) => [u.id, u.label]));
  let totalPaise = 0;

  const rowsHtml = items
    .map((i) => {
      const valPaise = Math.round((Math.max(0, i.currentQtyMilli) * i.costPricePaise) / 1000);
      totalPaise += valPaise;
      return `<tr>
        <td>${i.name}</td>
        <td>${topicMap.get(i.topicId) ?? ''}</td>
        <td class="num">${formatQty(i.currentQtyMilli)} ${unitMap.get(i.unitId) ?? ''}</td>
        <td class="num">${formatCurrency(i.costPricePaise, profile.currencySymbol)}</td>
        <td class="num">${formatCurrency(valPaise, profile.currencySymbol)}</td>
      </tr>`;
    })
    .join('');

  openPrintableHtml(
    `Stock Sheet - ${profile.name}`,
    `<h1>${profile.name} — Stock Sheet</h1>
     <div class="meta">${profile.address || 'Offline Inventory Snapshot'} • Generated ${new Date().toLocaleString('en-IN')}</div>
     <table>
       <thead><tr><th>Item</th><th>Topic</th><th class="num">Stock</th><th class="num">Cost</th><th class="num">Valuation</th></tr></thead>
       <tbody>${rowsHtml}
         <tr class="total"><td colspan="4" class="num">Total Valuation</td><td class="num">${formatCurrency(totalPaise, profile.currencySymbol)}</td></tr>
       </tbody>
     </table>`,
  );
}

export function printDispatchChallan(profile: WarehouseProfile, movement: StockMovement): void {
  let totalPaise = 0;
  const rowsHtml = movement.items
    .map((line) => {
      const absQty = Math.abs(line.qtyDeltaMilli);
      const ratePaise = movement.movementType === 'stock_in' ? line.unitCostPaise : line.unitPricePaise;
      const linePaise = Math.round((absQty * ratePaise) / 1000);
      totalPaise += linePaise;
      return `<tr>
        <td>${line.itemName}</td>
        <td class="num">${formatQty(absQty)} ${line.unitLabel}</td>
        <td class="num">${formatCurrency(ratePaise, profile.currencySymbol)}</td>
        <td class="num">${formatCurrency(linePaise, profile.currencySymbol)}</td>
      </tr>`;
    })
    .join('');

  openPrintableHtml(
    `Challan - ${movement.referenceNo || movement.id}`,
    `<h1>${profile.name} — ${movement.movementType.replace('_', ' ').toUpperCase()} CHALLAN</h1>
     <div class="meta">Ref: ${movement.referenceNo || movement.id} • Party: ${movement.partyName || 'Counter / Direct'} • Date: ${new Date(movement.createdAt).toLocaleString('en-IN')}</div>
     <table>
       <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
       <tbody>${rowsHtml}
         <tr class="total"><td colspan="3" class="num">Total</td><td class="num">${formatCurrency(totalPaise, profile.currencySymbol)}</td></tr>
       </tbody>
     </table>
     ${movement.notes ? `<p style="margin-top:16px;font-size:12px;"><strong>Notes:</strong> ${movement.notes}</p>` : ''}`,
  );
}
