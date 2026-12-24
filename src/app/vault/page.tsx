"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  KeyRound,
  Eye,
  Lock,
  Copy,
  RefreshCw,
  ExternalLink,
  Trash2,
  ShieldCheck,
  Unlock,
  Pencil,
} from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import { deleteRow, insertRow, updateRow } from "@/lib/backend";
import {
  decryptSecret,
  encryptSecret,
  generateStrongPassword,
} from "@/lib/crypto";
import type {
  CredentialCategory,
  CredentialRecord,
  LinkedEntityType,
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
} from "@/components/ui";
import { VaultPassphraseModal } from "@/components/VaultPassphraseModal";

interface CredentialForm {
  title: string;
  category: CredentialCategory;
  username: string;
  login_url: string;
  plaintextPassword: string;
  passphrase: string;
  linked_entity_type: LinkedEntityType;
  linked_entity_id: number | null;
  two_fa_notes: string;
  notes: string;
}

const EMPTY_FORM: CredentialForm = {
  title: "",
  category: "website",
  username: "",
  login_url: "",
  plaintextPassword: "",
  passphrase: "",
  linked_entity_type: "none",
  linked_entity_id: null,
  two_fa_notes: "",
  notes: "",
};

export default function VaultPage() {
  const { data, refreshData, showToast } = useItData();
  const [search, setSearch] = useState("");
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CredentialRecord | null>(null);
  const [form, setForm] = useState<CredentialForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Decrypted plaintext map kept strictly in React memory (never persisted)
  const [decryptedMap, setDecryptedMap] = useState<Record<number, string>>({});

  // Passphrase prompt state for "View All Passwords" OR single-entry "Copy Password"
  const [promptMode, setPromptMode] = useState<
    | { type: "closed" }
    | { type: "view_all" }
    | { type: "copy_one"; entry: CredentialRecord }
  >({ type: "closed" });
  const [promptError, setPromptError] = useState<string | null>(null);
  const [promptLoading, setPromptLoading] = useState(false);

  const unlockedCount = Object.keys(decryptedMap).length;

  // Auto-lock decrypted passwords after 5 minutes for safety
  useEffect(() => {
    if (unlockedCount === 0) return;
    const timer = setTimeout(() => {
      setDecryptedMap({});
      showToast("Vault auto-locked after 5 minutes", "info");
    }, 5 * 60 * 1000);
    return () => clearTimeout(timer);
  }, [unlockedCount, showToast]);

  const linkedName = (type: LinkedEntityType, id: number | null): string | null => {
    if (!id || type === "none") return null;
    if (type === "website")
      return data.websites.find((w) => w.id === id)?.name ?? null;
    if (type === "domain")
      return data.domains.find((d) => d.id === id)?.domain_name ?? null;
    if (type === "server")
      return data.servers.find((s) => s.id === id)?.name ?? null;
    if (type === "service")
      return data.services.find((s) => s.id === id)?.name ?? null;
    return null;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.credentials;
    return data.credentials.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.login_url.toLowerCase().includes(q)
    );
  }, [data.credentials, search]);

  const openNew = () => {
    setEditingEntry(null);
    setForm(EMPTY_FORM);
    setSaveModalOpen(true);
  };

  const openEdit = (c: CredentialRecord) => {
    setEditingEntry(c);
    setForm({
      title: c.title,
      category: c.category,
      username: c.username,
      login_url: c.login_url,
      plaintextPassword: decryptedMap[c.id] ?? "",
      passphrase: "",
      linked_entity_type: c.linked_entity_type,
      linked_entity_id: c.linked_entity_id,
      two_fa_notes: c.two_fa_notes,
      notes: c.notes,
    });
    setSaveModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let encrypted_password = editingEntry?.encrypted_password ?? "";
      let encryption_iv = editingEntry?.encryption_iv ?? "";
      let encryption_salt = editingEntry?.encryption_salt ?? "";
      let kdf_iterations = editingEntry?.kdf_iterations ?? 250_000;

      if (!editingEntry || form.plaintextPassword) {
        if (!form.plaintextPassword) {
          showToast("Password is required", "error");
          return;
        }
        if (!form.passphrase || form.passphrase.length < 4) {
          showToast("Enter a passphrase (at least 4 characters) to encrypt this password", "error");
          return;
        }
        const enc = await encryptSecret(form.plaintextPassword, form.passphrase);
        encrypted_password = enc.ciphertext;
        encryption_iv = enc.iv;
        encryption_salt = enc.salt;
        kdf_iterations = enc.iterations;
      }

      const payload = {
        title: form.title,
        category: form.category,
        username: form.username,
        login_url: form.login_url,
        encrypted_password,
        encryption_iv,
        encryption_salt,
        kdf_iterations,
        linked_entity_type: form.linked_entity_type,
        linked_entity_id:
          form.linked_entity_type === "none" ? null : form.linked_entity_id,
        two_fa_notes: form.two_fa_notes,
        notes: form.notes,
      };

      const res = editingEntry
        ? await updateRow<CredentialRecord>("credentials", editingEntry.id, payload)
        : await insertRow<CredentialRecord>("credentials", payload);

      if (res.error) {
        showToast(res.error, "error");
      } else {
        showToast(
          editingEntry
            ? "Credential updated & encrypted"
            : "Password encrypted & saved to vault"
        );
        setSaveModalOpen(false);
        setForm(EMPTY_FORM);
        await refreshData();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Encryption failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this saved password permanently?")) return;
    const { error } = await deleteRow("credentials", id);
    if (error) showToast(error, "error");
    else {
      setDecryptedMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      showToast("Credential deleted", "info");
      await refreshData();
    }
  };

  const handleCopyClick = async (entry: CredentialRecord) => {
    const alreadyUnlocked = decryptedMap[entry.id];
    if (alreadyUnlocked !== undefined) {
      await navigator.clipboard.writeText(alreadyUnlocked);
      showToast(`Copied password for ${entry.title}`);
      return;
    }
    setPromptError(null);
    setPromptMode({ type: "copy_one", entry });
  };

  const handlePromptSubmit = async (passphrase: string) => {
    setPromptError(null);
    setPromptLoading(true);
    try {
      if (promptMode.type === "copy_one") {
        const entry = promptMode.entry;
        try {
          const plaintext = await decryptSecret(
            {
              ciphertext: entry.encrypted_password,
              iv: entry.encryption_iv,
              salt: entry.encryption_salt,
              iterations: entry.kdf_iterations,
            },
            passphrase
          );
          await navigator.clipboard.writeText(plaintext);
          showToast(`Copied password for "${entry.title}" to clipboard`);
          setPromptMode({ type: "closed" });
        } catch {
          setPromptError("Incorrect passphrase for this password entry.");
        }
      } else if (promptMode.type === "view_all") {
        const nextMap: Record<number, string> = { ...decryptedMap };
        let matched = 0;
        for (const entry of data.credentials) {
          try {
            const plaintext = await decryptSecret(
              {
                ciphertext: entry.encrypted_password,
                iv: entry.encryption_iv,
                salt: entry.encryption_salt,
                iterations: entry.kdf_iterations,
              },
              passphrase
            );
            nextMap[entry.id] = plaintext;
            matched++;
          } catch {
            // Entry may have been encrypted with a different passphrase — keep locked
          }
        }
        if (matched === 0) {
          setPromptError(
            "No passwords matched this passphrase. Double-check and try again."
          );
        } else {
          setDecryptedMap(nextMap);
          showToast(
            `Unlocked ${matched} of ${data.credentials.length} password${
              data.credentials.length === 1 ? "" : "s"
            }`
          );
          setPromptMode({ type: "closed" });
        }
      }
    } finally {
      setPromptLoading(false);
    }
  };

  const entityOptions = () => {
    if (form.linked_entity_type === "website")
      return data.websites.map((w) => ({ id: w.id, label: w.name }));
    if (form.linked_entity_type === "domain")
      return data.domains.map((d) => ({ id: d.id, label: d.domain_name }));
    if (form.linked_entity_type === "server")
      return data.servers.map((s) => ({ id: s.id, label: s.name }));
    if (form.linked_entity_type === "service")
      return data.services.map((s) => ({ id: s.id, label: s.name }));
    return [];
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Zero-Knowledge Password Vault"
        description="Passwords are encrypted in your browser (AES-256-GCM) with your passphrase before saving."
        actionLabel="Save Password"
        onAction={openNew}
        extra={
          data.credentials.length > 0 && (
            <>
              {unlockedCount > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setDecryptedMap({});
                    showToast("Vault locked", "info");
                  }}
                  className={btnSecondary}
                >
                  <Lock className="w-4 h-4 text-amber-500" />
                  Lock All ({unlockedCount})
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setPromptError(null);
                  setPromptMode({ type: "view_all" });
                }}
                className={btnSecondary}
              >
                <Eye className="w-4 h-4 text-blue-500" />
                View All Passwords
              </button>
            </>
          )
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search credentials by title, username, category, or URL..."
          className={`${inputClass} max-w-md`}
        />
        <div className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-3 py-1.5 rounded-xl">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Client-side AES-256-GCM · Passphrase never leaves your browser</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="w-6 h-6" />}
          title="Your vault is empty"
          description="Save a password with your encryption passphrase. You can unlock all passwords or copy any single password anytime by entering its passphrase."
          actionLabel="Save First Password"
          onAction={openNew}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => {
            const revealed = decryptedMap[c.id];
            const linked = linkedName(c.linked_entity_type, c.linked_entity_id);
            return (
              <div
                key={c.id}
                className={`${cardClass} p-5 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                        {c.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize mt-0.5">
                        {c.category}
                        {linked ? ` · Linked: ${linked}` : ""}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${
                        revealed !== undefined
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {revealed !== undefined ? (
                        <>
                          <Unlock className="w-3 h-3" /> Unlocked
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> Encrypted
                        </>
                      )}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    {c.username && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          Username
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await navigator.clipboard.writeText(c.username);
                            showToast("Username copied");
                          }}
                          className="font-mono text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 truncate cursor-pointer"
                          title="Click to copy username"
                        >
                          {c.username}
                        </button>
                      </div>
                    )}

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-slate-800 dark:text-slate-100 break-all">
                        {revealed !== undefined ? revealed : "••••••••••••••••"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyClick(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium shrink-0 transition-colors cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        Copy Password
                      </button>
                    </div>

                    {c.login_url && (
                      <a
                        href={
                          c.login_url.startsWith("http")
                            ? c.login_url
                            : `https://${c.login_url}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline truncate max-w-full"
                      >
                        {c.login_url} <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}

                    {c.two_fa_notes && (
                      <p className="text-slate-500 dark:text-slate-400">
                        <strong>2FA:</strong> {c.two_fa_notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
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

      {/* Save / Edit Credential Modal */}
      <Modal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title={editingEntry ? "Edit Credential" : "Save Encrypted Password"}
        subtitle="Enter your passphrase below to encrypt the password in your browser before saving."
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Cloudflare Dashboard, cPanel"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as CredentialCategory,
                  })
                }
                className={inputClass}
              >
                <option value="website">Website</option>
                <option value="domain">Domain / Registrar</option>
                <option value="server">Server / SSH</option>
                <option value="service">Service / Cloud</option>
                <option value="email">Email</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Username / Email</label>
              <input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="admin@example.com"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Login URL</label>
              <input
                value={form.login_url}
                onChange={(e) =>
                  setForm({ ...form, login_url: e.target.value })
                }
                placeholder="https://dash.cloudflare.com"
                className={inputClass}
              />
            </div>
          </div>

          {/* Password + Generator */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Password {editingEntry ? "(leave blank to keep existing)" : "*"}
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, plaintextPassword: generateStrongPassword(20) })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Generate Strong Password
              </button>
            </div>
            <input
              type="text"
              required={!editingEntry}
              value={form.plaintextPassword}
              onChange={(e) =>
                setForm({ ...form, plaintextPassword: e.target.value })
              }
              placeholder="Enter or generate password"
              className={`${inputClass} font-mono`}
            />
          </div>

          {/* Passphrase input right inside the save form */}
          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60">
            <label className={labelClass}>
              Encryption Passphrase{" "}
              {editingEntry && !form.plaintextPassword
                ? "(only needed if changing password)"
                : "*"}
            </label>
            <input
              type="password"
              required={!editingEntry || Boolean(form.plaintextPassword)}
              minLength={4}
              value={form.passphrase}
              onChange={(e) => setForm({ ...form, passphrase: e.target.value })}
              placeholder="Write your passphrase to lock this password"
              className={inputClass}
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
              You will enter this passphrase whenever you click <strong>View All Passwords</strong> or <strong>Copy Password</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Link to IT Asset</label>
              <select
                value={form.linked_entity_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    linked_entity_type: e.target.value as LinkedEntityType,
                    linked_entity_id: null,
                  })
                }
                className={inputClass}
              >
                <option value="none">Standalone</option>
                <option value="website">Website</option>
                <option value="domain">Domain</option>
                <option value="server">Server</option>
                <option value="service">Service</option>
              </select>
            </div>
            {form.linked_entity_type !== "none" && (
              <div>
                <label className={labelClass}>Select Asset</label>
                <select
                  value={form.linked_entity_id ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      linked_entity_id: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Select...</option>
                  {entityOptions().map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className={labelClass}>2FA / Recovery Notes</label>
            <input
              value={form.two_fa_notes}
              onChange={(e) =>
                setForm({ ...form, two_fa_notes: e.target.value })
              }
              placeholder="Authenticator app on phone, backup codes saved..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSaveModalOpen(false)}
              className={btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving
                ? "Encrypting & Saving..."
                : editingEntry
                ? "Save Changes"
                : "Encrypt & Save Password"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Passphrase Modal for View All / Copy Single */}
      <VaultPassphraseModal
        open={promptMode.type !== "closed"}
        title={
          promptMode.type === "copy_one"
            ? `Copy Password — ${promptMode.entry.title}`
            : "View All Passwords"
        }
        subtitle={
          promptMode.type === "copy_one"
            ? "Enter your passphrase to decrypt and copy this password to your clipboard."
            : "Enter your passphrase to decrypt and reveal all matching vault entries."
        }
        actionLabel={
          promptMode.type === "copy_one" ? "Decrypt & Copy" : "Unlock Passwords"
        }
        error={promptError}
        loading={promptLoading}
        onClose={() => setPromptMode({ type: "closed" })}
        onSubmit={handlePromptSubmit}
      />
    </div>
  );
}
