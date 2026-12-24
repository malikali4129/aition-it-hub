"use client";

import React, { useMemo, useState } from "react";
import { CreditCard, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import {
  CURRENCIES,
  type BillingCycle,
  type Currency,
  type ServiceCategory,
  type ServiceRecord,
  type ServiceStatus,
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

type FormState = Omit<ServiceRecord, "id" | "owner_id" | "created_at" | "updated_at">;

const EMPTY_FORM: FormState = {
  name: "",
  category: "saas",
  provider: "",
  plan_name: "",
  status: "active",
  cost_amount: 0,
  currency: "USD",
  billing_cycle: "monthly",
  next_payment_date: null,
  auto_renew: true,
  payment_method_hint: "",
  account_email: "",
  portal_url: "",
  notes: "",
};

export default function ServicesPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.services;
    return data.services.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.account_email.toLowerCase().includes(q)
    );
  }, [data.services, search]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (s: ServiceRecord) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      category: s.category,
      provider: s.provider,
      plan_name: s.plan_name,
      status: s.status,
      cost_amount: Number(s.cost_amount || 0),
      currency: s.currency,
      billing_cycle: s.billing_cycle,
      next_payment_date: s.next_payment_date,
      auto_renew: s.auto_renew,
      payment_method_hint: s.payment_method_hint,
      account_email: s.account_email,
      portal_url: s.portal_url,
      notes: s.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: FormState = {
        ...form,
        next_payment_date: form.next_payment_date || null,
        cost_amount: Number(form.cost_amount || 0),
      };
      const res = editingId
        ? await updateRow<ServiceRecord>("services", editingId, payload)
        : await insertRow<ServiceRecord>("services", payload);
      if (res.error) showToast(res.error, "error");
      else {
        showToast(editingId ? "Service updated" : "Service added");
        setModalOpen(false);
        await refreshData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this service?")) return;
    const { error } = await deleteRow("services", id);
    if (error) showToast(error, "error");
    else {
      showToast("Service deleted", "info");
      await refreshData();
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Services & Subscriptions"
        description="Track hosting, cloud, SaaS, email, APIs, and recurring payment schedules."
        actionLabel="Add Service"
        onAction={openNew}
      />

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter services by name, provider, category, or account email..."
        className={`${inputClass} max-w-md`}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-6 h-6" />}
          title="No services tracked yet"
          description="Add your cloud, hosting, email, and SaaS subscriptions to track upcoming payments and recurring spend."
          actionLabel="Add First Service"
          onAction={openNew}
        />
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Cost</th>
                <th className="px-4 py-3 font-medium">Next Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.map((s) => {
                const days = daysUntilDate(s.next_payment_date);
                return (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {s.name}
                        </span>
                        {s.portal_url && (
                          <a
                            href={
                              s.portal_url.startsWith("http")
                                ? s.portal_url
                                : `https://${s.portal_url}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-500 hover:text-blue-600"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {[s.provider, s.plan_name, s.account_email]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-xs font-medium text-slate-600 dark:text-slate-300">
                      {s.category}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatMoney(s.cost_amount, s.currency)}
                      <span className="text-xs font-normal text-slate-400">
                        {" "}
                        / {s.billing_cycle}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="tabular-nums text-slate-700 dark:text-slate-300">
                          {s.next_payment_date || "—"}
                        </span>
                        {days !== null && s.status !== "cancelled" && (
                          <UrgencyBadge
                            urgency={classifyUrgency(days)}
                            daysUntil={days}
                          />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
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
        title={editingId ? "Edit Service" : "Add Service / Subscription"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Service Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Google Workspace, Cloudflare Pro"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Provider</label>
              <input
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                placeholder="AWS, Google, Vercel..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as ServiceCategory })
                }
                className={inputClass}
              >
                <option value="hosting">Hosting</option>
                <option value="cloud">Cloud</option>
                <option value="saas">SaaS</option>
                <option value="email">Email</option>
                <option value="api">API</option>
                <option value="cdn">CDN</option>
                <option value="security">Security</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Plan Name</label>
              <input
                value={form.plan_name}
                onChange={(e) =>
                  setForm({ ...form, plan_name: e.target.value })
                }
                placeholder="Starter, Pro..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ServiceStatus })
                }
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="paused">Paused</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Cost Amount</label>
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
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="one-time">One-time</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Next Payment Date</label>
              <input
                type="date"
                value={form.next_payment_date ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    next_payment_date: e.target.value || null,
                  })
                }
                className={inputClass}
              />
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Account Email</label>
              <input
                value={form.account_email}
                onChange={(e) =>
                  setForm({ ...form, account_email: e.target.value })
                }
                placeholder="billing@domain.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Payment Method Hint</label>
              <input
                value={form.payment_method_hint}
                onChange={(e) =>
                  setForm({ ...form, payment_method_hint: e.target.value })
                }
                placeholder="Visa •••• 4242"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Billing Portal URL</label>
            <input
              value={form.portal_url}
              onChange={(e) => setForm({ ...form, portal_url: e.target.value })}
              placeholder="https://billing.provider.com"
              className={inputClass}
            />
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
              {saving ? "Saving..." : editingId ? "Save Changes" : "Add Service"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
