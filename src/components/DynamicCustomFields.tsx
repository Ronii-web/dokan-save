import React from 'react';
import type { CustomFieldDefinition } from '../types/warehouse';

interface DynamicCustomFieldsProps {
  fields: CustomFieldDefinition[];
  values: Record<string, string | number | boolean | null>;
  onChange: (key: string, value: string | number | boolean | null) => void;
}

export const DynamicCustomFields: React.FC<DynamicCustomFieldsProps> = ({
  fields,
  values,
  onChange,
}) => {
  if (fields.length === 0) return null;

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-teal-200 bg-teal-50/40 p-3.5">
      <div className="text-xs font-semibold uppercase tracking-wide text-teal-800">
        Custom Fields
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((field) => {
          const val = values[field.fieldKey];

          if (field.fieldType === 'boolean') {
            return (
              <label
                key={field.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700"
              >
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  onChange={(e) => onChange(field.fieldKey, e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                <span>
                  {field.label}
                  {field.isRequired ? <span className="ml-0.5 text-rose-500">*</span> : null}
                </span>
              </label>
            );
          }

          return (
            <label key={field.id} className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">
                {field.label}
                {field.isRequired ? <span className="ml-0.5 text-rose-500">*</span> : null}
              </span>

              {field.fieldType === 'dropdown' ? (
                <select
                  className="input-field"
                  required={field.isRequired}
                  value={val !== null && val !== undefined ? String(val) : ''}
                  onChange={(e) => onChange(field.fieldKey, e.target.value || null)}
                >
                  <option value="">-- Select --</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.fieldType === 'number' ? (
                <input
                  type="number"
                  step="any"
                  className="input-field"
                  required={field.isRequired}
                  value={val !== null && val !== undefined ? String(val) : ''}
                  onChange={(e) =>
                    onChange(field.fieldKey, e.target.value === '' ? null : Number(e.target.value))
                  }
                />
              ) : field.fieldType === 'date' ? (
                <input
                  type="date"
                  className="input-field"
                  required={field.isRequired}
                  value={val !== null && val !== undefined ? String(val) : ''}
                  onChange={(e) => onChange(field.fieldKey, e.target.value || null)}
                />
              ) : (
                <input
                  type="text"
                  className="input-field"
                  required={field.isRequired}
                  value={val !== null && val !== undefined ? String(val) : ''}
                  onChange={(e) => onChange(field.fieldKey, e.target.value)}
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
};
