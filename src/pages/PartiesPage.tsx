import React, { useMemo, useState } from 'react';
import { Archive, Edit3, Plus, Store, Truck, X } from 'lucide-react';
import { useWarehouse } from '../store/WarehouseContext';
import type { Party, PartyType } from '../types/warehouse';
import { DynamicCustomFields } from '../components/DynamicCustomFields';

export const PartiesPage: React.FC = () => {
  const { repo, parties, customFields, refresh, showToast, t } = useWarehouse();
  const [filter, setFilter] = useState<'all' | PartyType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Party | null>(null);
  const [name, setName] = useState('');
  const [partyType, setPartyType] = useState<PartyType>('supplier');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string | number | boolean | null>>({});

  const partyFields = useMemo(
    () => customFields.filter((f) => f.entityType === 'party'),
    [customFields],
  );

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? parties
        : parties.filter((p) => p.partyType === filter || p.partyType === 'both'),
    [parties, filter],
  );

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPartyType('supplier');
    setPhone('');
    setAddress('');
    setNotes('');
    setCustomValues({});
    setModalOpen(true);
  };

  const openEdit = (p: Party) => {
    setEditing(p);
    setName(p.name);
    setPartyType(p.partyType);
    setPhone(p.phone);
    setAddress(p.address);
    setNotes(p.notes);
    setCustomValues({ ...p.customValues });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repo) return;
    repo.upsertParty({
      id: editing?.id,
      name,
      partyType,
      phone,
      address,
      notes,
      customValues,
    });
    refresh();
    setModalOpen(false);
    showToast(editing ? 'Party updated' : 'Party added');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{t.navParties}</h1>
          <p className="text-xs text-slate-500">Manage suppliers feeding your stock and buyers/shops</p>
        </div>
        <button type="button" onClick={openAdd} className="btn-primary">
          <Plus className="h-4 w-4" />
          {t.addParty}
        </button>
      </div>

      <div className="card-surface flex gap-1.5 p-2">
        {(['all', 'supplier', 'buyer'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              filter === f ? 'bg-teal-700 text-white' : 'bg-slate-50 text-slate-600'
            }`}
          >
            {f === 'all' ? t.all : f === 'supplier' ? t.suppliers : t.buyers}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.length === 0 ? (
          <div className="card-surface col-span-full py-12 text-center text-sm text-slate-400">
            {t.noDataYet}
          </div>
        ) : (
          filtered.map((p) => (
            <div key={p.id} className="card-surface flex flex-col justify-between p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        p.partyType === 'supplier'
                          ? 'bg-teal-50 text-teal-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {p.partyType === 'supplier' ? (
                        <Truck className="h-4 w-4" />
                      ) : (
                        <Store className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] font-semibold uppercase text-slate-400">
                        {p.partyType}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        repo?.archiveParty(p.id);
                        refresh();
                        showToast(`Archived ${p.name}`);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  {p.phone ? <div>Phone: {p.phone}</div> : null}
                  {p.address ? <div>Address: {p.address}</div> : null}
                  {p.notes ? <div className="text-slate-400">{p.notes}</div> : null}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Party' : t.addParty}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Party Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
              <select
                value={partyType}
                onChange={(e) => setPartyType(e.target.value as PartyType)}
                className="input-field"
              >
                <option value="supplier">Supplier</option>
                <option value="buyer">Buyer / Shop</option>
                <option value="both">Both Supplier &amp; Buyer</option>
              </select>
              <input
                type="text"
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Address / Area"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="input-field"
              />
              <DynamicCustomFields
                fields={partyFields}
                values={customValues}
                onChange={(k, v) => setCustomValues((prev) => ({ ...prev, [k]: v }))}
              />
              <input
                type="text"
                placeholder={t.notes}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="input-field"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                  {t.cancel}
                </button>
                <button type="submit" className="btn-primary">
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
