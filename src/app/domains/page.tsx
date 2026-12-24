"use client";

import React, { useMemo, useState } from "react";
import { AtSign, Pencil, Trash2 } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import {
  CURRENCIES,
  type BillingCycle,
  type Currency,
  type DomainRecord,
  type DomainStatus,
} from "@/lib/types";
import { classifyUrgency, daysUntilDate, formatMoney } from "@/lib/renewals";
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

type FormState = Omit<DomainRecord, "id" | "owner_id" | "created_at" | "updated_at">;

const EMPTY_FORM: FormState = {
  domain_name: "",
  registrar: "",
  status: "active",
  auto_renew: true,
  registration_date: null,
  renewal_date: null,
  cost_amount: 0,
  currency: "USD",
  billing_cycle: "yearly",
  nameservers: "",
  dns_provider: "",
  notes: "",
};

export default function DomainsPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.domains;
    return data.domains.filter(
      (d) =>
        d.domain_name.toLowerCase().includes(q) ||
        d.registrar.toLowerCase().includes(q) ||
        d.dns_provider.toLowerCase().includes(q)
    );
  }, [data.domains, search]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (d: DomainRecord) => {
    setEditingId(d.id);
    setForm({
      domain_name: d.domain_name,
      registrar: d.registrar,
      status: d.status,
      auto_renew: d.auto_renew,
      registration_date: d.registration_date,
      renewal_date: d.renewal_date,
      cost_amount: Number(d.cost_amount || 0),
      currency: d.currency,
      billing_cycle: d.billing_cycle,
      nameservers: d.nameservers,
      dns_provider: d.dns_provider,
      notes: d.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: FormState = {
        ...form,
        registration_date: form.registration_date || null,
        renewal_date: form.renewal_date || null,
        cost_amount: Number(form.cost_amount || 0),
      };
      const res = editingId
        ? await updateRow<DomainRecord>("domains", editingId, payload)
        : await insertRow<DomainRecord>("domains", payload);
      if (res.error) showToast(res.error, "error");
      else {
        showToast(editingId ? "Domain updated" : "Domain added");
        setModalOpen(false);
        await refreshData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this domain?")) return;
    const { error } = await deleteRow("domains", id);
    if (error) showToast(error, "error");
    else {
      showToast("Domain deleted", "info");
      await refreshData();
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Domains & DNS Tracker"
        description="Monitor domain registrars, renewal dates, auto-renew settings, DNS providers, and nameservers."
        actionLabel="Add Domain"
        onAction={openNew}
      />

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter domains by name, registrar, or DNS provider..."
        className={`${inputClass} max-w-md`}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<AtSign className="w-6 h-6" />}
          title="No domains tracked yet"
          description="Add your domains with renewal dates and costs to get automatic urgency alerts."
          actionLabel="Add First Domain"
          onAction={openNew}
        />
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Domain</th>
                <th className="px-4 py-3 font-medium">Registrar / DNS</th>
                <th className="px-4 py-3 font-medium">Renewal Date</th>
                <th className="px-4 py-3 font-medium">Cost</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.map((d) => {
                const days = daysUntilDate(d.renewal_date);
                return (
                  <tr
                    key={d.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {d.domain_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Auto-renew: {d.auto_renew ? "On" : "Off"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-800 dark:text-slate-200">
                        {d.registrar || "—"}
                      </p>
                      {d.dns_provider && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          DNS: {d.dns_provider}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="tabular-nums text-slate-700 dark:text-slate-300">
                          {d.renewal_date || "—"}
                        </span>
                        {days !== null && (
                          <UrgencyBadge
                            urgency={classifyUrgency(days)}
                            daysUntil={days}
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium text-slate-800 dark:text-slate-200">
                      {Number(d.cost_amount) > 0
                        ? `${formatMoney(d.cost_amount, d.currency)} / ${d.billing_cycle}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(d)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(d.id)}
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
        title={editingId ? "Edit Domain" : "Add Domain"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Domain Name *</label>
              <input
                required
                value={form.domain_name}
                onChange={(e) =>
                  setForm({ ...form, domain_name: e.target.value })
                }
                placeholder="example.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Registrar</label>
              <input
                value={form.registrar}
                onChange={(e) =>
                  setForm({ ...form, registrar: e.target.value })
                }
                placeholder="Namecheap, Cloudflare, Route 53..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Renewal Date</label>
              <input
                type="date"
                value={form.renewal_date ?? ""}
                onChange={(e) =>
                  setForm({ ...form, renewal_date: e.target.value || null })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as DomainStatus })
                }
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="expiring">Expiring</option>
                <option value="expired">Expired</option>
                <option value="transferred">Transferred</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.auto_renew}
                  onChange={(e) =>
                    setForm({ ...form, auto_renew: e.target.checked })
                  }
                  className="rounded border-slate-300"
                />
                Auto-renew enabled
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Renewal Cost</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.cost_amount}
                onChange={(e) =>
                  setForm({ ...form, cost_amount: Number(e.target.value) })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Currency</label>
              <select
                value={form.currency}
                onChange={(e) =>
                  setForm({ ...form, currency: e.target.value as Currency })
                }
                className={inputClass}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Billing Cycle</label>
              <select
                value={form.billing_cycle}
                onChange={(e) =>
                  setForm({
                    ...form,
                    billing_cycle: e.target.value as BillingCycle,
                  })
                }
                className={inputClass}
              >
                <option value="yearly">Yearly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="one-time">One-time</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>DNS Provider</label>
              <input
                value={form.dns_provider}
                onChange={(e) =>
                  setForm({ ...form, dns_provider: e.target.value })
                }
                placeholder="Cloudflare, Route 53..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Nameservers</label>
              <input
                value={form.nameservers}
                onChange={(e) =>
                  setForm({ ...form, nameservers: e.target.value })
                }
                placeholder="ns1.cloudflare.com, ns2.cloudflare.com"
                className={inputClass}
              />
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
              {saving ? "Saving..." : editingId ? "Save Changes" : "Add Domain"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
