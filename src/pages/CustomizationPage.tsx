import React, { useState } from 'react';
import { Archive, Grid3X3, Plus, SlidersHorizontal, Tag, ToggleRight } from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import {
  type CustomFieldEntity,
  type CustomFieldType,
  type DashboardWidgetsConfig,
  qtyToMilli,
} from '../types/warehouse';

const TOPIC_COLORS = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#E11D48', '#059669', '#0284C7', '#475569'];

export const CustomizationPage: React.FC = () => {
  const {
    repo,
    topics,
    customFields,
    units,
    racks,
    settings,
    refresh,
    showToast,
    t,
  } = useWarehouse();

  // Topic form
  const [topicName, setTopicName] = useState('');
  const [topicColor, setTopicColor] = useState(TOPIC_COLORS[0]);
  const [parentTopicId, setParentTopicId] = useState('');

  // Custom field form
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldEntity, setFieldEntity] = useState<CustomFieldEntity>('item');
  const [fieldType, setFieldType] = useState<CustomFieldType>('dropdown');
  const [fieldOptions, setFieldOptions] = useState('');
  const [fieldChartable, setFieldChartable] = useState(true);
  const [fieldShowInList, setFieldShowInList] = useState(true);
  const [fieldRequired, setFieldRequired] = useState(false);

  // Unit & reason
  const [newUnit, setNewUnit] = useState('');
  const [newReason, setNewReason] = useState('');

  // Rack form
  const [rackCode, setRackCode] = useState('');
  const [rackLabel, setRackLabel] = useState('');
  const [rackZone, setRackZone] = useState('A');
  const [rackCap, setRackCap] = useState('100');

  if (!repo || !settings) return null;

  const widgetLabels: Array<{ key: keyof DashboardWidgetsConfig; label: string }> = [
    { key: 'stockHealth', label: t.chartStockHealth },
    { key: 'inOutTrend', label: t.chartInOut },
    { key: 'valuationTrend', label: t.chartValuation },
    { key: 'topicBreakdown', label: t.chartBreakdown },
    { key: 'abcDeadStock', label: t.chartAbc },
    { key: 'reorderAlerts', label: t.chartReorder },
    { key: 'supplyFlow', label: t.chartSupplyFlow },
    { key: 'rackMap', label: t.chartRackMap },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <SlidersHorizontal className="h-5 w-5 text-teal-700" />
          Customization Studio
        </h1>
        <p className="text-xs text-slate-500">{t.customizeHint}</p>
      </div>

      {/* 1. Optional Module Toggles */}
      <section className="card-surface p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <ToggleRight className="h-4 w-4 text-teal-700" />
          {t.modules}
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              key: 'batchExpiryEnabled' as const,
              title: 'Batch & Expiry Tracking',
              desc: 'Track lot numbers, expiry dates & FEFO stock-out deductions',
              checked: settings.batchExpiryEnabled,
            },
            {
              key: 'rackBinEnabled' as const,
              title: 'Rack / Shelf Locations',
              desc: 'Assign items to racks and enable the interactive Rack Visual Map',
              checked: settings.rackBinEnabled,
            },
            {
              key: 'barcodeEnabled' as const,
              title: 'Barcode / QR Scanning',
              desc: 'Enable phone camera & USB handheld barcode scanner support',
              checked: settings.barcodeEnabled,
            },
            {
              key: 'packConversionEnabled' as const,
              title: 'Pack-to-Unit Conversion',
              desc: 'Store pack/carton sizes (e.g., 1 carton = 24 pcs)',
              checked: settings.packConversionEnabled,
            },
          ].map((mod) => (
            <label
              key={mod.key}
              className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-teal-300"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">{mod.title}</div>
                <div className="text-xs text-slate-500">{mod.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={mod.checked}
                onChange={(e) => {
                  repo.updateSettings({ [mod.key]: e.target.checked });
                  refresh();
                  showToast(`${mod.title} ${e.target.checked ? 'enabled' : 'disabled'}`);
                }}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
            </label>
          ))}
        </div>
      </section>

      {/* 2. Unlimited Custom Topics */}
      <section className="card-surface p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Tag className="h-4 w-4 text-teal-700" />
          {t.topics}
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!topicName.trim()) return;
            repo.upsertTopic({
              name: topicName,
              colorHex: topicColor,
              parentTopicId: parentTopicId || null,
            });
            setTopicName('');
            setParentTopicId('');
            refresh();
            showToast('Custom topic added!');
          }}
          className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-12"
        >
          <input
            type="text"
            placeholder="New topic name (e.g. Cold Storage, Hardware)"
            value={topicName}
            onChange={(e) => setTopicName(e.target.value)}
            className="input-field sm:col-span-5"
          />
          <select
            value={parentTopicId}
            onChange={(e) => setParentTopicId(e.target.value)}
            className="input-field sm:col-span-3"
          >
            <option value="">Top-level topic</option>
            {topics.map((tp) => (
              <option key={tp.id} value={tp.id}>
                Sub of: {tp.name}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-1 sm:col-span-2">
            {TOPIC_COLORS.slice(0, 5).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setTopicColor(c)}
                className={`h-7 w-7 rounded-full border-2 ${
                  topicColor === c ? 'border-slate-900 scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
          <button type="submit" className="btn-primary sm:col-span-2">
            <Plus className="h-4 w-4" />
            {t.addTopic}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {topics.map((tp) => (
            <div
              key={tp.id}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold shadow-sm"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: tp.colorHex }} />
              <span>{tp.name}</span>
              <button
                type="button"
                onClick={() => {
                  repo.archiveTopic(tp.id);
                  refresh();
                  showToast(`Archived topic "${tp.name}" (history preserved)`);
                }}
                className="ml-1 text-slate-400 hover:text-rose-600"
                title="Soft-archive topic"
              >
                <Archive className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Custom Fields Builder */}
      <section className="card-surface p-5">
        <h2 className="mb-1 text-sm font-bold text-slate-900">{t.customFields}</h2>
        <p className="mb-3 text-xs text-slate-500">
          Any <strong>Dropdown</strong> field marked <strong>Chart Groupable</strong> automatically appears in your Analytics breakdown chart!
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!fieldLabel.trim()) return;
            repo.upsertCustomField({
              entityType: fieldEntity,
              label: fieldLabel,
              fieldType,
              options: fieldType === 'dropdown' ? fieldOptions.split(',').map((o) => o.trim()).filter(Boolean) : [],
              chartGroupable: fieldType === 'dropdown' && fieldChartable,
              showInList: fieldShowInList,
              isRequired: fieldRequired,
            });
            setFieldLabel('');
            setFieldOptions('');
            refresh();
            showToast('Custom field created!');
          }}
          className="mb-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Field label (e.g. Brand, Grade, Vehicle No)"
              value={fieldLabel}
              onChange={(e) => setFieldLabel(e.target.value)}
              className="input-field"
            />
            <select
              value={fieldEntity}
              onChange={(e) => setFieldEntity(e.target.value as CustomFieldEntity)}
              className="input-field"
            >
              <option value="item">For Items</option>
              <option value="movement">For Stock Movements</option>
              <option value="party">For Suppliers / Buyers</option>
            </select>
            <select
              value={fieldType}
              onChange={(e) => setFieldType(e.target.value as CustomFieldType)}
              className="input-field"
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="dropdown">Dropdown</option>
              <option value="date">Date</option>
              <option value="boolean">Yes / No</option>
            </select>
          </div>

          {fieldType === 'dropdown' ? (
            <input
              type="text"
              placeholder="Dropdown options separated by commas (e.g. Premium, Regular, Economy)"
              value={fieldOptions}
              onChange={(e) => setFieldOptions(e.target.value)}
              className="input-field"
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
              {fieldType === 'dropdown' ? (
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={fieldChartable}
                    onChange={(e) => setFieldChartable(e.target.checked)}
                    className="rounded text-teal-700"
                  />
                  Chart Groupable
                </label>
              ) : null}
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={fieldShowInList}
                  onChange={(e) => setFieldShowInList(e.target.checked)}
                  className="rounded text-teal-700"
                />
                Show in Table
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={fieldRequired}
                  onChange={(e) => setFieldRequired(e.target.checked)}
                  className="rounded text-teal-700"
                />
                Required
              </label>
            </div>
            <button type="submit" className="btn-primary py-2">
              <Plus className="h-4 w-4" />
              {t.addField}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          {customFields.length === 0 ? (
            <div className="text-xs text-slate-400">No custom fields yet.</div>
          ) : (
            customFields.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{f.label}</span>
                  <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                    {f.entityType} · {f.fieldType}
                  </span>
                  {f.chartGroupable ? (
                    <span className="ml-1.5 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                      Chart Ready
                    </span>
                  ) : null}
                  {f.options.length > 0 ? (
                    <span className="ml-2 text-slate-400">[{f.options.join(', ')}]</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    repo.archiveCustomField(f.id);
                    refresh();
                    showToast(`Archived field "${f.label}"`);
                  }}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Archive className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 4. Rack / Shelf Locations */}
      {settings.rackBinEnabled ? (
        <section className="card-surface p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Grid3X3 className="h-4 w-4 text-teal-700" />
            Rack / Shelf Locations
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!rackCode.trim() || !rackLabel.trim()) return;
              repo.upsertRack({
                code: rackCode,
                label: rackLabel,
                zone: rackZone,
                capacityQtyMilli: qtyToMilli(Number(rackCap) || 100),
              });
              setRackCode('');
              setRackLabel('');
              refresh();
              showToast('Rack / shelf added!');
            }}
            className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-5"
          >
            <input
              type="text"
              placeholder="Code (e.g. D1)"
              value={rackCode}
              onChange={(e) => setRackCode(e.target.value)}
              className="input-field"
            />
            <input
              type="text"
              placeholder="Label (e.g. Top Shelf)"
              value={rackLabel}
              onChange={(e) => setRackLabel(e.target.value)}
              className="input-field sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Zone (A/B)"
              value={rackZone}
              onChange={(e) => setRackZone(e.target.value)}
              className="input-field"
            />
            <div className="flex gap-1">
              <input
                type="number"
                placeholder="Cap"
                value={rackCap}
                onChange={(e) => setRackCap(e.target.value)}
                className="input-field w-20"
              />
              <button type="submit" className="btn-primary px-3">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </form>
          <div className="flex flex-wrap gap-2">
            {racks.map((r) => (
              <div
                key={r.id}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold"
              >
                <span>{r.code}</span>
                <span className="font-normal text-slate-500">{r.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    repo.archiveRack(r.id);
                    refresh();
                  }}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Archive className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 5. Units & Reasons */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="card-surface p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Units</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newUnit.trim()) return;
              repo.addUnit(newUnit);
              setNewUnit('');
              refresh();
              showToast('Unit added');
            }}
            className="mb-3 flex gap-2"
          >
            <input
              type="text"
              placeholder="e.g. drum, crate, packet"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              className="input-field"
            />
            <button type="submit" className="btn-primary whitespace-nowrap">
              {t.addUnit}
            </button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            {units.map((u) => (
              <span
                key={u.id}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                {u.label}
              </span>
            ))}
          </div>
        </section>

        <section className="card-surface p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Adjustment Reasons</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = newReason.trim();
              if (!clean) return;
              if (!settings.adjustmentReasons.includes(clean)) {
                repo.updateSettings({
                  adjustmentReasons: [...settings.adjustmentReasons, clean],
                });
                refresh();
              }
              setNewReason('');
            }}
            className="mb-3 flex gap-2"
          >
            <input
              type="text"
              placeholder="e.g. Rain damage, Free sample"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              className="input-field"
            />
            <button type="submit" className="btn-primary whitespace-nowrap">
              Add
            </button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            {settings.adjustmentReasons.map((r) => (
              <span
                key={r}
                className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"
              >
                {r}
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* 6. Dashboard Layout Customizer */}
      <section className="card-surface p-5">
        <h2 className="mb-3 text-sm font-bold text-slate-900">{t.dashboardLayout}</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {widgetLabels.map((w) => (
            <label
              key={w.key}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700"
            >
              <input
                type="checkbox"
                checked={settings.dashboardWidgets[w.key]}
                onChange={(e) => {
                  repo.updateSettings({
                    dashboardWidgets: {
                      ...settings.dashboardWidgets,
                      [w.key]: e.target.checked,
                    },
                  });
                  refresh();
                }}
                className="rounded text-teal-700"
              />
              <span>{w.label}</span>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
};
