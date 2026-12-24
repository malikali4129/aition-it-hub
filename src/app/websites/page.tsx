"use client";

import React, { useMemo, useState } from "react";
import { Globe, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import type { SslStatus, WebsiteRecord, WebsiteStatus } from "@/lib/types";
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

type FormState = Omit<WebsiteRecord, "id" | "owner_id" | "created_at" | "updated_at">;

const EMPTY_FORM: FormState = {
  name: "",
  url: "",
  hosting_provider: "",
  hosting_plan: "",
  domain_id: null,
  server_id: null,
  tech_stack: "",
  ssl_status: "valid",
  status: "live",
  environment: "production",
  notes: "",
};

export default function WebsitesPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const domainMap = useMemo(
    () => new Map(data.domains.map((d) => [d.id, d])),
    [data.domains]
  );
  const serverMap = useMemo(
    () => new Map(data.servers.map((s) => [s.id, s])),
    [data.servers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.websites;
    return data.websites.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        w.url.toLowerCase().includes(q) ||
        w.hosting_provider.toLowerCase().includes(q) ||
        w.tech_stack.toLowerCase().includes(q)
    );
  }, [data.websites, search]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (w: WebsiteRecord) => {
    setEditingId(w.id);
    setForm({
      name: w.name,
      url: w.url,
      hosting_provider: w.hosting_provider,
      hosting_plan: w.hosting_plan,
      domain_id: w.domain_id,
      server_id: w.server_id,
      tech_stack: w.tech_stack,
      ssl_status: w.ssl_status,
      status: w.status,
      environment: w.environment,
      notes: w.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = editingId
        ? await updateRow<WebsiteRecord>("websites", editingId, form)
        : await insertRow<WebsiteRecord>("websites", form);
      if (res.error) {
        showToast(res.error, "error");
      } else {
        showToast(editingId ? "Website updated" : "Website added");
        setModalOpen(false);
        await refreshData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this website?")) return;
    const { error } = await deleteRow("websites", id);
    if (error) showToast(error, "error");
    else {
      showToast("Website deleted", "info");
      await refreshData();
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Websites & Hosting Map"
        description="Track every website, where it is hosted, its linked domain, server, tech stack, and SSL status."
        actionLabel="Add Website"
        onAction={openNew}
      />

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Filter websites by name, URL, hosting provider, or tech stack..."
        className={`${inputClass} max-w-md`}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Globe className="w-6 h-6" />}
          title="No websites saved yet"
          description="Add your websites to track where each one is hosted, its domain, server, and live status."
          actionLabel="Add First Website"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((w) => {
            const dom = w.domain_id ? domainMap.get(w.domain_id) : null;
            const srv = w.server_id ? serverMap.get(w.server_id) : null;
            return (
              <div key={w.id} className={`${cardClass} p-5 flex flex-col justify-between`}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                        {w.name}
                      </h3>
                      {w.url && (
                        <a
                          href={w.url.startsWith("http") ? w.url : `https://${w.url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 mt-0.5 break-all"
                        >
                          {w.url} <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>
                    <StatusBadge status={w.status} />
                  </div>

                  <dl className="mt-4 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Hosted On</dt>
                      <dd className="font-medium text-slate-800 dark:text-slate-200 text-right">
                        {w.hosting_provider || "—"}
                        {w.hosting_plan ? ` (${w.hosting_plan})` : ""}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Linked Domain</dt>
                      <dd className="font-medium text-slate-800 dark:text-slate-200">
                        {dom ? dom.domain_name : "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Server / VPS</dt>
                      <dd className="font-medium text-slate-800 dark:text-slate-200">
                        {srv ? srv.name : "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">Tech Stack</dt>
                      <dd className="text-slate-700 dark:text-slate-300">
                        {w.tech_stack || "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between items-center gap-2">
                      <dt className="text-slate-500 dark:text-slate-400">SSL</dt>
                      <dd>
                        <StatusBadge status={w.ssl_status} />
                      </dd>
                    </div>
                  </dl>

                  {w.notes && (
                    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                      {w.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(w)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(w.id)}
                    className={btnDanger}
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Website" : "Add Website"}
        subtitle="Record where this website is hosted and link its domain or server."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Website Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aition Main Site"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>URL</label>
              <input
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://example.com"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Hosting Provider</label>
              <input
                value={form.hosting_provider}
                onChange={(e) =>
                  setForm({ ...form, hosting_provider: e.target.value })
                }
                placeholder="AWS Amplify, Vercel, Hostinger, EC2..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Hosting Plan / Tier</label>
              <input
                value={form.hosting_plan}
                onChange={(e) =>
                  setForm({ ...form, hosting_plan: e.target.value })
                }
                placeholder="Basic, Pro, t3.small..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Linked Domain</label>
              <select
                value={form.domain_id ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    domain_id: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className={inputClass}
              >
                <option value="">None</option>
                {data.domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.domain_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Linked Server / VPS</label>
              <select
                value={form.server_id ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    server_id: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className={inputClass}
              >
                <option value="">None</option>
                {data.servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.ip_address ? `(${s.ip_address})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as WebsiteStatus })
                }
                className={inputClass}
              >
                <option value="live">Live</option>
                <option value="maintenance">Maintenance</option>
                <option value="down">Down</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>SSL Status</label>
              <select
                value={form.ssl_status}
                onChange={(e) =>
                  setForm({ ...form, ssl_status: e.target.value as SslStatus })
                }
                className={inputClass}
              >
                <option value="valid">Valid</option>
                <option value="expiring">Expiring</option>
                <option value="expired">Expired</option>
                <option value="none">None</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Tech Stack</label>
              <input
                value={form.tech_stack}
                onChange={(e) =>
                  setForm({ ...form, tech_stack: e.target.value })
                }
                placeholder="Next.js, WordPress..."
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
              placeholder="Deployment branch, CDN details, owner notes..."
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
              {saving ? "Saving..." : editingId ? "Save Changes" : "Add Website"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
