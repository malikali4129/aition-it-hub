"use client";

import React, { useMemo, useState } from "react";
import { ShieldCheck, Pencil, Trash2 } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import type { SslKeyRecord, SslKeyStatus, SslKeyType } from "@/lib/types";
import { classifyUrgency, daysUntilDate } from "@/lib/renewals";
import {
  btnDanger,
  btnPrimary,
  btnSecondary,
  cardClass,
  EmptyState,
  inputClass,
  labelClass,
  Modal,
  SectionHeader,
  StatusBadge,
  UrgencyBadge,
} from "@/components/ui";

type FormState = Omit<SslKeyRecord, "id" | "owner_id" | "created_at" | "updated_at">;

const EMPTY_FORM: FormState = {
  title: "",
  item_type: "ssl_cert",
  provider: "",
  key_hint: "",
  associated_target: "",
  issued_date: null,
  expiry_date: null,
  status: "valid",
  notes: "",
};

export default function CertificatesPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.sslKeys;
    return data.sslKeys.filter(
      (k) =>
        k.title.toLowerCase().includes(q) ||
        k.provider.toLowerCase().includes(q) ||
        k.associated_target.toLowerCase().includes(q)
    );
  }, [data.sslKeys, search]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (k: SslKeyRecord) => {
    setEditingId(k.id);
    setForm({
      title: k.title,
      item_type: k.item_type,
      provider: k.provider,
      key_hint: k.key_hint,
      associated_target: k.associated_target,
      issued_date: k.issued_date,
      expiry_date: k.expiry_date,
      status: k.status,
      notes: k.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: FormState = {
        ...form,
        issued_date: form.issued_date || null,
        expiry_date: form.expiry_date || null,
      };
      const res = editingId
        ? await updateRow<SslKeyRecord>("ssl_and_keys", editingId, payload)
        : await insertRow<SslKeyRecord>("ssl_and_keys", payload);
      if (res.error) showToast(res.error, "error");
      else {
        showToast(editingId ? "Item updated" : "Item added");
        setModalOpen(false);
        await refreshData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this certificate/key record?")) return;
    const { error } = await deleteRow("ssl_and_keys", id);
    if (error) showToast(error, "error");
    else {
      showToast("Record deleted", "info");
      await refreshData();
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="SSL Certificates, API Keys & Licenses"
        description="Track expiration dates, providers, and key hints (store sensitive secret values in the encrypted Password Vault)."
        actionLabel="Add Certificate / Key"
        onAction={openNew}
      />

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter by title, provider, or target domain/app..."
        className={`${inputClass} max-w-md`}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="w-6 h-6" />}
          title="No SSL certificates or API keys tracked"
          description="Track SSL certs, third-party API tokens, and software licenses so none expire unexpectedly."
          actionLabel="Add First Record"
          onAction={openNew}
        />
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Target / Hint</th>
                <th className="px-4 py-3 font-medium">Expiry</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.map((k) => {
                const days = daysUntilDate(k.expiry_date);
                return (
                  <tr
                    key={k.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {k.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {k.provider || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium uppercase text-slate-600 dark:text-slate-300">
                      {k.item_type.replace("_", " ")}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="text-slate-800 dark:text-slate-200">
                        {k.associated_target || "—"}
                      </p>
                      {k.key_hint && (
                        <p className="font-mono text-slate-500 dark:text-slate-400">
                          Hint: {k.key_hint}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="tabular-nums text-slate-700 dark:text-slate-300">
                          {k.expiry_date || "—"}
                        </span>
                        {days !== null && (
                          <UrgencyBadge
                            urgency={classifyUrgency(days)}
                            daysUntil={days}
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={k.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(k)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(k.id)}
                          className={btnDanger}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Certificate / Key" : "Add Certificate, API Key or License"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Wildcard SSL, Stripe Live Key"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Type</label>
              <select
                value={form.item_type}
                onChange={(e) =>
                  setForm({ ...form, item_type: e.target.value as SslKeyType })
                }
                className={inputClass}
              >
                <option value="ssl_cert">SSL Certificate</option>
                <option value="api_key">API Key / Token</option>
                <option value="license">Software License</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Provider / Issuer</label>
              <input
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                placeholder="ACM, Let's Encrypt, OpenAI..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Associated Domain / App</label>
              <input
                value={form.associated_target}
                onChange={(e) =>
                  setForm({ ...form, associated_target: e.target.value })
                }
                placeholder="*.example.com"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Key Hint (last 4 chars)</label>
              <input
                value={form.key_hint}
                onChange={(e) => setForm({ ...form, key_hint: e.target.value })}
                placeholder="sk_live_...9a2f"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Expiry Date</label>
              <input
                type="date"
                value={form.expiry_date ?? ""}
                onChange={(e) =>
                  setForm({ ...form, expiry_date: e.target.value || null })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as SslKeyStatus })
                }
                className={inputClass}
              >
                <option value="valid">Valid</option>
                <option value="expiring">Expiring</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Add Record"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
