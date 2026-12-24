"use client";

import React from "react";
import { X, Plus } from "lucide-react";
import type { UrgencyLevel } from "@/lib/types";
import { formatDaysLabel } from "@/lib/renewals";

export const inputClass =
  "w-full px-3 py-2 text-sm rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#111214] text-[#181816] dark:text-[#ECEBE6] placeholder:text-[#8E8D86] focus:outline-none focus:border-[#E85D04] dark:focus:border-[#FF6B1A] transition-colors";

export const labelClass =
  "block font-mono text-[11px] uppercase tracking-wider font-medium text-[#6C6960] dark:text-[#8E8D86] mb-1.5";

export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#E85D04] hover:bg-[#D14F00] dark:bg-[#FF6B1A] dark:hover:bg-[#E85D04] text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50";

export const btnSecondary =
  "inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C] hover:bg-[#EAE8E2] dark:hover:bg-[#222428] text-[#181816] dark:text-[#ECEBE6] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50";

export const btnDanger =
  "inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#C1121F]/30 dark:border-[#E63946]/30 bg-[#C1121F]/8 dark:bg-[#E63946]/10 hover:bg-[#C1121F]/15 text-[#C1121F] dark:text-[#FF6B6B] font-mono text-[11px] uppercase tracking-wider font-medium transition-colors cursor-pointer";

export const cardClass =
  "rounded-lg border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C]";

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  let dot = "bg-[#8E8D86]";
  let text = "text-[#6C6960] dark:text-[#8E8D86]";

  if (["live", "active", "running", "valid"].includes(s)) {
    dot = "bg-[#2D6A4F] dark:bg-[#40916C]";
    text = "text-[#2D6A4F] dark:text-[#52B788]";
  } else if (["expiring", "maintenance", "trial", "paused", "medium"].includes(s)) {
    dot = "bg-[#E85D04] dark:bg-[#FF6B1A]";
    text = "text-[#B45309] dark:text-[#F4A261]";
  } else if (["down", "expired", "revoked", "stopped", "cancelled", "high"].includes(s)) {
    dot = "bg-[#C1121F] dark:bg-[#E63946]";
    text = "text-[#C1121F] dark:text-[#FF6B6B]";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#EAE8E2]/60 dark:bg-[#222428] font-mono text-[11px] uppercase tracking-wider font-medium ${text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {status.replace("_", " ")}
    </span>
  );
}

export function UrgencyBadge({
  urgency,
  daysUntil,
}: {
  urgency: UrgencyLevel;
  daysUntil: number;
}) {
  const styles: Record<UrgencyLevel, string> = {
    overdue:
      "bg-[#C1121F] text-white border-[#C1121F] dark:bg-[#E63946] dark:border-[#E63946]",
    "due-7d":
      "bg-[#E85D04] text-white border-[#E85D04] dark:bg-[#FF6B1A] dark:border-[#FF6B1A]",
    "due-30d":
      "bg-[#EAE8E2] text-[#B45309] border-[#D5D2C9] dark:bg-[#222428] dark:text-[#F4A261] dark:border-[#2B2D32]",
    "due-90d":
      "bg-[#EAE8E2] text-[#181816] border-[#D5D2C9] dark:bg-[#222428] dark:text-[#ECEBE6] dark:border-[#2B2D32]",
    healthy:
      "bg-[#EAE8E2]/60 text-[#2D6A4F] border-[#D5D2C9] dark:bg-[#222428] dark:text-[#52B788] dark:border-[#2B2D32]",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[11px] font-medium tabular-nums uppercase tracking-wide ${styles[urgency]}`}
    >
      {formatDaysLabel(daysUntil)}
    </span>
  );
}

export function SectionHeader({
  title,
  description,
  actionLabel,
  onAction,
  extra,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-6 border-b border-[#D5D2C9] dark:border-[#2B2D32]">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#181816] dark:text-[#ECEBE6]">
          {title}
        </h1>
        <p className="text-sm text-[#6C6960] dark:text-[#8E8D86] mt-1">
          {description}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {extra}
        {actionLabel && onAction && (
          <button type="button" onClick={onAction} className={btnPrimary}>
            <Plus className="w-4 h-4" />
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div
      className={`${cardClass} p-12 flex flex-col items-center justify-center text-center`}
    >
      <div className="w-11 h-11 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#EAE8E2] dark:bg-[#222428] text-[#6C6960] dark:text-[#8E8D86] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#181816] dark:text-[#ECEBE6]">
        {title}
      </h3>
      <p className="text-sm text-[#6C6960] dark:text-[#8E8D86] max-w-md mt-1">
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className={`${btnPrimary} mt-5`}>
          <Plus className="w-4 h-4" />
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} rounded-lg border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C] overflow-hidden my-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214]">
          <div>
            <h2 className="text-base font-semibold text-[#181816] dark:text-[#ECEBE6]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#6C6960] dark:text-[#8E8D86] mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[#6C6960] hover:text-[#181816] dark:hover:text-[#ECEBE6] hover:bg-[#EAE8E2] dark:hover:bg-[#222428] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
