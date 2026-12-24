"use client";

import React, { useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { Modal, inputClass, labelClass, btnPrimary, btnSecondary } from "./ui";

export function VaultPassphraseModal({
  open,
  title,
  subtitle,
  actionLabel,
  error,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  title: string;
  subtitle: string;
  actionLabel: string;
  error?: string | null;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (passphrase: string) => void | Promise<void>;
}) {
  const [passphrase, setPassphrase] = useState("");
  const [show, setShow] = useState(false);

  const handleClose = () => {
    setPassphrase("");
    setShow(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) return;
    await onSubmit(passphrase);
    setPassphrase("");
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      subtitle={subtitle}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className={labelClass}>Vault Passphrase</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={show ? "text" : "password"}
              autoFocus
              required
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Enter passphrase to decrypt"
              className={`${inputClass} pl-9 pr-10`}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
            Decryption happens strictly in your browser using Web Crypto (AES-256-GCM).
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={handleClose} className={btnSecondary}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !passphrase}
            className={btnPrimary}
          >
            {loading ? "Decrypting..." : actionLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
