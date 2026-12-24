"use client";

import React, { useMemo, useState } from "react";
import { Server, Copy, Pencil, Trash2 } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import {
  CURRENCIES,
  type Currency,
  type ServerRecord,
  type ServerStatus,
} from "@/lib/types";
import { formatMoney } from "@/lib/renewals";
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
} from "@/components/ui";

type FormState = Omit<ServerRecord, "id" | "owner_id" | "created_at" | "updated_at">;

const EMPTY_FORM: FormState = {
  name: "",
  provider: "",
  ip_address: "",
  ssh_port: 22,
  region: "",
  os: "",
  specs: "",
  status: "running",
  monthly_cost: 0,
  currency: "USD",
  renewal_date: null,
  notes: "",
};

export default function ServersPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.servers;
    return data.servers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q) ||
        s.ip_address.toLowerCase().includes(q) ||
        s.region.toLowerCase().includes(q)
    );
  }, [data.servers, search]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (s: ServerRecord) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      provider: s.provider,
      ip_address: s.ip_address,
      ssh_port: s.ssh_port,
      region: s.region,
      os: s.os,
      specs: s.specs,
      status: s.status,
      monthly_cost: Number(s.monthly_cost || 0),
      currency: s.currency,
      renewal_date: s.renewal_date,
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
        ssh_port: Number(form.ssh_port || 22),
        monthly_cost: Number(form.monthly_cost || 0),
        renewal_date: form.renewal_date || null,
      };
      const res = editingId
        ? await updateRow<ServerRecord>("servers", editingId, payload)
        : await insertRow<ServerRecord>("servers", payload);
      if (res.error) showToast(res.error, "error");
      else {
        showToast(editingId ? "Server updated" : "Server added");
        setModalOpen(false);
        await refreshData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this server?")) return;
    const { error } = await deleteRow("servers", id);
    if (error) showToast(error, "error");
    else {
      showToast("Server deleted", "info");
      await refreshData();
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Servers, VPS & Cloud Infrastructure"
        description="Track server IPs, SSH ports, regions, OS, specs, and hosting costs."
        actionLabel="Add Server"
        onAction={openNew}
      />

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter servers by name, provider, IP, or region..."
        className={`${inputClass} max-w-md`}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Server className="w-6 h-6" />}
          title="No servers added yet"
          description="Add your EC2 instances, VPS boxes, or dedicated servers so you can link websites to them."
          actionLabel="Add First Server"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div key={s.id} className={`${cardClass} p-5 flex flex-col justify-between`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {s.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {[s.provider, s.region].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                {s.ip_address && (
                  <div className="mt-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-800 dark:text-slate-200">
                      {s.ip_address}:{s.ssh_port}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(
                          `ssh root@${s.ip_address} -p ${s.ssh_port}`
                        );
                        showToast("SSH command copied");
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> SSH
                    </button>
                  </div>
                )}

                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">OS</dt>
                    <dd className="text-slate-800 dark:text-slate-200">{s.os || "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">Specs</dt>
                    <dd className="text-slate-800 dark:text-slate-200">{s.specs || "—"}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-500 dark:text-slate-400">Monthly Cost</dt>
                    <dd className="font-semibold text-slate-900 dark:text-white tabular-nums">
                      {Number(s.monthly_cost) > 0
                        ? formatMoney(s.monthly_cost, s.currency)
                        : "—"}
                    </dd>
                  </div>
                  {s.renewal_date && (
                    <div className="flex justify-between">
                      <dt className="text-slate-500 dark:text-slate-400">Next Renewal</dt>
                      <dd className="tabular-nums text-slate-800 dark:text-slate-200">
                        {s.renewal_date}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(s)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  className={btnDanger}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Server" : "Add Server / VPS"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Server Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Prod API VPS"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Provider</label>
              <input
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                placeholder="AWS EC2, DigitalOcean, Hetzner..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>IP Address</label>
              <input
                value={form.ip_address}
                onChange={(e) =>
                  setForm({ ...form, ip_address: e.target.value })
                }
                placeholder="203.0.113.10"
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>SSH Port</label>
              <input
                type="number"
                value={form.ssh_port}
                onChange={(e) =>
                  setForm({ ...form, ssh_port: Number(e.target.value) })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Region</label>
              <input
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="ap-southeast-2"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>OS</label>
              <input
                value={form.os}
                onChange={(e) => setForm({ ...form, os: e.target.value })}
                placeholder="Ubuntu 24.04 LTS"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Specs</label>
              <input
                value={form.specs}
                onChange={(e) => setForm({ ...form, specs: e.target.value })}
                placeholder="2 vCPU · 4 GB RAM · 80 GB"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as ServerStatus })
                }
                className={inputClass}
              >
                <option value="running">Running</option>
                <option value="maintenance">Maintenance</option>
                <option value="stopped">Stopped</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Monthly Cost</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.monthly_cost}
                onChange={(e) =>
                  setForm({ ...form, monthly_cost: Number(e.target.value) })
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
              <label className={labelClass}>Next Renewal Date</label>
              <input
                type="date"
                value={form.renewal_date ?? ""}
                onChange={(e) =>
                  setForm({ ...form, renewal_date: e.target.value || null })
                }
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
              {saving ? "Saving..." : editingId ? "Save Changes" : "Add Server"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
