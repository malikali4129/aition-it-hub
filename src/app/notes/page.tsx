"use client";

import React, { useMemo, useState } from "react";
import { FileText, Pencil, Trash2 } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import type {
  ItNoteRecord,
  LinkedEntityType,
  NoteSeverity,
  NoteType,
} from "@/lib/types";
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

type FormState = Omit<ItNoteRecord, "id" | "owner_id" | "created_at" | "updated_at">;

const EMPTY_FORM: FormState = {
  title: "",
  note_type: "runbook",
  severity: "none",
  tags: "",
  content: "",
  linked_entity_type: "none",
  linked_entity_id: null,
};

export default function NotesPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | NoteType>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.notes.filter((n) => {
      if (typeFilter !== "all" && n.note_type !== typeFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.toLowerCase().includes(q)
      );
    });
  }, [data.notes, search, typeFilter]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (n: ItNoteRecord) => {
    setEditingId(n.id);
    setForm({
      title: n.title,
      note_type: n.note_type,
      severity: n.severity,
      tags: n.tags,
      content: n.content,
      linked_entity_type: n.linked_entity_type,
      linked_entity_id: n.linked_entity_id,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: FormState = {
        ...form,
        linked_entity_id:
          form.linked_entity_type === "none" ? null : form.linked_entity_id,
      };
      const res = editingId
        ? await updateRow<ItNoteRecord>("it_notes", editingId, payload)
        : await insertRow<ItNoteRecord>("it_notes", payload);
      if (res.error) showToast(res.error, "error");
      else {
        showToast(editingId ? "Note updated" : "Note saved");
        setModalOpen(false);
        await refreshData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this IT note?")) return;
    const { error } = await deleteRow("it_notes", id);
    if (error) showToast(error, "error");
    else {
      showToast("Note deleted", "info");
      await refreshData();
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="IT Notes, Runbooks & Incidents"
        description="Keep deployment runbooks, troubleshooting logs, incident reports, and vendor support contacts."
        actionLabel="Add Note"
        onAction={openNew}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search notes, runbooks, or tags..."
          className={`${inputClass} max-w-md`}
        />
        <div className="flex gap-1.5">
          {(["all", "runbook", "incident", "vendor", "general"] as const).map(
            (t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                  typeFilter === t
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {t}
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No IT notes or runbooks yet"
          description="Document DNS migration checklists, server recovery steps, or vendor contacts."
          actionLabel="Create First Note"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((n) => (
            <div key={n.id} className={`${cardClass} p-5 flex flex-col justify-between`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {n.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[11px] font-medium uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {n.note_type}
                      </span>
                      {n.severity !== "none" && <StatusBadge status={n.severity} />}
                      {n.tags &&
                        n.tags
                          .split(",")
                          .map((tag) => tag.trim())
                          .filter(Boolean)
                          .map((tag) => (
                            <span
                              key={tag}
                              className="text-[11px] px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300"
                            >
                              #{tag}
                            </span>
                          ))}
                    </div>
                  </div>
                </div>

                <pre className="mt-3 text-xs font-sans whitespace-pre-wrap text-slate-600 dark:text-slate-300 leading-relaxed max-h-48 overflow-y-auto">
                  {n.content || "No content."}
                </pre>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(n)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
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
        title={editingId ? "Edit IT Note" : "New IT Note / Runbook"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className={labelClass}>Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Zero-downtime DNS cutover checklist"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Type</label>
              <select
                value={form.note_type}
                onChange={(e) =>
                  setForm({ ...form, note_type: e.target.value as NoteType })
                }
                className={inputClass}
              >
                <option value="runbook">Runbook</option>
                <option value="incident">Incident</option>
                <option value="vendor">Vendor Contact</option>
                <option value="general">General</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Severity</label>
              <select
                value={form.severity}
                onChange={(e) =>
                  setForm({ ...form, severity: e.target.value as NoteSeverity })
                }
                className={inputClass}
              >
                <option value="none">None</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Tags (comma separated)</label>
              <input
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="dns, aws, backup"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Content</label>
            <textarea
              rows={6}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write commands, steps, vendor emails, or incident timelines..."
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
              {saving ? "Saving..." : editingId ? "Save Changes" : "Save Note"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
