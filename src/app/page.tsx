"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ExternalLink,
  Plus,
  KeyRound,
  AlertTriangle,
  Database,
} from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import {
  calculateSpendByCurrency,
  collectUpcomingRenewals,
  formatMoney,
} from "@/lib/renewals";
import { loadSampleItData } from "@/lib/sampleData";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  StatusBadge,
  UrgencyBadge,
} from "@/components/ui";

export default function OverviewPage() {
  const { data, refreshData, showToast } = useItData();
  const [windowFilter, setWindowFilter] = useState<"30" | "90" | "all">("30");
  const [seeding, setSeeding] = useState(false);

  const renewals = useMemo(() => collectUpcomingRenewals(data), [data]);
  const spendByCurrency = useMemo(() => calculateSpendByCurrency(data), [data]);

  const filteredRenewals = useMemo(() => {
    if (windowFilter === "all") return renewals.slice(0, 8);
    const maxDays = Number(windowFilter);
    return renewals.filter((r) => r.daysUntil <= maxDays).slice(0, 8);
  }, [renewals, windowFilter]);

  const overdueCount = renewals.filter((r) => r.daysUntil < 0).length;
  const due7Count = renewals.filter(
    (r) => r.daysUntil >= 0 && r.daysUntil <= 7
  ).length;
  const due30Count = renewals.filter((r) => r.daysUntil <= 30).length;
  const healthyCount = renewals.filter((r) => r.daysUntil > 30).length;
  const totalRenewals = Math.max(renewals.length, 1);

  const liveWebsites = data.websites.filter((w) => w.status === "live").length;
  const runningServers = data.servers.filter((s) => s.status === "running").length;

  const isEmpty =
    data.websites.length === 0 &&
    data.domains.length === 0 &&
    data.services.length === 0 &&
    data.servers.length === 0 &&
    data.credentials.length === 0;

  const domainById = useMemo(
    () => new Map(data.domains.map((d) => [d.id, d])),
    [data.domains]
  );
  const serverById = useMemo(
    () => new Map(data.servers.map((s) => [s.id, s])),
    [data.servers]
  );

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      await loadSampleItData();
      await refreshData();
      showToast('Sample IT setup loaded. Vault passphrase: "demo1234"');
    } finally {
      setSeeding(false);
    }
  };

  const kpiCells = [
    {
      label: "WEBSITES",
      value: data.websites.length,
      meta: `${liveWebsites} live`,
      href: "/websites",
      signal: false,
    },
    {
      label: "DOMAINS",
      value: data.domains.length,
      meta: `${data.domains.filter((d) => d.auto_renew).length} auto-renew`,
      href: "/domains",
      signal: false,
    },
    {
      label: "SERVICES",
      value: data.services.length,
      meta: `${data.services.filter((s) => s.status === "active").length} active`,
      href: "/services",
      signal: false,
    },
    {
      label: "DUE ≤ 30D",
      value: due30Count,
      meta: overdueCount > 0 ? `${overdueCount} overdue` : `${due7Count} within 7d`,
      href: "/renewals",
      signal: due30Count > 0,
    },
    {
      label: "SERVERS",
      value: data.servers.length,
      meta: `${runningServers} running`,
      href: "/servers",
      signal: false,
    },
    {
      label: "VAULT",
      value: data.credentials.length,
      meta: "AES-256-GCM",
      href: "/vault",
      signal: false,
    },
  ];

  return (
    <div className="space-y-7">
      {/* Top Instrument Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#D5D2C9] dark:border-[#2B2D32]">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#6C6960] dark:text-[#8E8D86] mb-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                overdueCount > 0
                  ? "bg-[#C1121F] dark:bg-[#E63946]"
                  : "bg-[#2D6A4F] dark:bg-[#40916C]"
              }`}
            />
            <span>
              {overdueCount > 0
                ? `${overdueCount} Overdue Item${overdueCount > 1 ? "s" : ""} Flagged`
                : "System Status: Nominal"}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#181816] dark:text-[#ECEBE6]">
            Infrastructure Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEmpty && (
            <button
              type="button"
              onClick={handleLoadSample}
              disabled={seeding}
              className={btnPrimary}
            >
              <Database className="w-4 h-4" />
              {seeding ? "Loading..." : "Load Sample Setup"}
            </button>
          )}
          <Link href="/websites" className={isEmpty ? btnSecondary : btnPrimary}>
            <Plus className="w-4 h-4" /> Add Website
          </Link>
          <Link href="/vault" className={btnSecondary}>
            <KeyRound className="w-4 h-4" /> Vault
          </Link>
        </div>
      </div>

      {/* Overdue Warning Bar */}
      {overdueCount > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-md border border-[#C1121F]/40 bg-[#C1121F]/8 text-[#C1121F] dark:text-[#FF6B6B]">
          <div className="flex items-center gap-2 text-sm font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {overdueCount} renewal or payment item{overdueCount > 1 ? "s are" : " is"} overdue.
            </span>
          </div>
          <Link
            href="/renewals"
            className="font-mono text-xs uppercase tracking-wider underline underline-offset-4 shrink-0"
          >
            Inspect →
          </Link>
        </div>
      )}

      {/* Dieter Rams Hairline KPI Instrument Strip (6 joined cells) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 rounded-lg border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#FAF9F6] dark:bg-[#18191C] overflow-hidden">
        {kpiCells.map((cell, idx) => (
          <Link
            key={cell.label}
            href={cell.href}
            className={`p-4 sm:p-5 hover:bg-[#EAE8E2]/70 dark:hover:bg-[#222428] transition-colors group border-[#D5D2C9] dark:border-[#2B2D32] ${
              idx !== 0 ? "border-l" : ""
            } border-b xl:border-b-0`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6C6960] dark:text-[#8E8D86]">
                {cell.label}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#8E8D86] opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p
              className={`text-3xl font-semibold tracking-tight tabular-nums mt-2.5 ${
                cell.signal
                  ? "text-[#E85D04] dark:text-[#FF6B1A]"
                  : "text-[#181816] dark:text-[#ECEBE6]"
              }`}
            >
              {cell.value}
            </p>
            <p className="font-mono text-[11px] text-[#6C6960] dark:text-[#8E8D86] mt-1">
              {cell.meta}
            </p>
          </Link>
        ))}
      </div>

      {/* Main 2-Column Instrument Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 01 / Upcoming Payments & Renewal Radar */}
        <div className={`${cardClass} lg:col-span-2 overflow-hidden flex flex-col`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-[#D5D2C9] dark:border-[#2B2D32]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C6960] dark:text-[#8E8D86]">
                01 / Renewal Schedule
              </p>
              <h2 className="text-base font-semibold text-[#181816] dark:text-[#ECEBE6] mt-0.5">
                Upcoming Payments &amp; Expiries
              </h2>
            </div>

            <div className="inline-flex rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214] p-0.5">
              {(["30", "90", "all"] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWindowFilter(w)}
                  className={`px-2.5 py-1 rounded font-mono text-[11px] uppercase transition-colors cursor-pointer ${
                    windowFilter === w
                      ? "bg-[#181816] text-[#FAF9F6] dark:bg-[#ECEBE6] dark:text-[#111214]"
                      : "text-[#6C6960] dark:text-[#8E8D86] hover:text-[#181816] dark:hover:text-[#ECEBE6]"
                  }`}
                >
                  {w === "all" ? "All" : `≤${w}d`}
                </button>
              ))}
            </div>
          </div>

          {/* Precision Linear Meter */}
          {renewals.length > 0 && (
            <div className="px-5 py-3 border-b border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE]/60 dark:bg-[#111214]/60">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#6C6960] dark:text-[#8E8D86] mb-1.5">
                <span>Distribution ({renewals.length} tracked)</span>
                <span className="flex gap-3">
                  <span>{overdueCount} overdue</span>
                  <span className="text-[#E85D04] dark:text-[#FF6B1A]">
                    {due30Count - overdueCount} ≤30d
                  </span>
                  <span className="text-[#2D6A4F] dark:text-[#52B788]">
                    {healthyCount} &gt;30d
                  </span>
                </span>
              </div>
              <div className="h-1.5 w-full bg-[#D5D2C9] dark:bg-[#2B2D32] flex overflow-hidden">
                {overdueCount > 0 && (
                  <div
                    className="h-full bg-[#C1121F] dark:bg-[#E63946]"
                    style={{ width: `${(overdueCount / totalRenewals) * 100}%` }}
                  />
                )}
                {due30Count - overdueCount > 0 && (
                  <div
                    className="h-full bg-[#E85D04] dark:bg-[#FF6B1A]"
                    style={{
                      width: `${((due30Count - overdueCount) / totalRenewals) * 100}%`,
                    }}
                  />
                )}
                {healthyCount > 0 && (
                  <div
                    className="h-full bg-[#2D6A4F] dark:bg-[#40916C]"
                    style={{ width: `${(healthyCount / totalRenewals) * 100}%` }}
                  />
                )}
              </div>
            </div>
          )}

          {filteredRenewals.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6C6960] dark:text-[#8E8D86]">
              No renewals scheduled in this window.
            </div>
          ) : (
            <div className="divide-y divide-[#D5D2C9] dark:divide-[#2B2D32]">
              {filteredRenewals.map((item) => (
                <div
                  key={item.key}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#EAE8E2]/50 dark:hover:bg-[#222428]/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#181816] dark:text-[#ECEBE6] truncate">
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#EAE8E2] dark:bg-[#222428] text-[#6C6960] dark:text-[#8E8D86]">
                        {item.sourceType.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[#6C6960] dark:text-[#8E8D86] truncate mt-0.5">
                      {item.subtitle} ·{" "}
                      <span className="font-mono">{item.dueDate}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {item.currency && item.costAmount > 0 && (
                      <span className="font-mono text-sm font-medium text-[#181816] dark:text-[#ECEBE6] tabular-nums">
                        {formatMoney(item.costAmount, item.currency)}
                      </span>
                    )}
                    <UrgencyBadge
                      urgency={item.urgency}
                      daysUntil={item.daysUntil}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-auto px-5 py-3 border-t border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE]/50 dark:bg-[#111214]/50 flex justify-end">
            <Link
              href="/renewals"
              className="font-mono text-[11px] uppercase tracking-wider text-[#181816] dark:text-[#ECEBE6] hover:text-[#E85D04] dark:hover:text-[#FF6B1A] inline-flex items-center gap-1"
            >
              Full Renewal Calendar <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* 02 / Multi-Currency Recurring Spend */}
        <div className={`${cardClass} overflow-hidden flex flex-col`}>
          <div className="px-5 py-4 border-b border-[#D5D2C9] dark:border-[#2B2D32]">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C6960] dark:text-[#8E8D86]">
              02 / Cost Ledger
            </p>
            <h2 className="text-base font-semibold text-[#181816] dark:text-[#ECEBE6] mt-0.5">
              Recurring Spend
            </h2>
          </div>

          <div className="p-5 flex-1">
            {spendByCurrency.length === 0 ? (
              <p className="text-sm text-[#6C6960] dark:text-[#8E8D86] py-8 text-center">
                Add costs to domains, services, or servers to calculate monthly &amp; annual totals.
              </p>
            ) : (
              <div className="space-y-3">
                {spendByCurrency.map((row) => (
                  <div
                    key={row.currency}
                    className="p-4 rounded-md border border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE] dark:bg-[#111214]"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-semibold tracking-widest uppercase text-[#181816] dark:text-[#ECEBE6]">
                        {row.currency}
                      </span>
                      <span className="font-mono text-[11px] text-[#E85D04] dark:text-[#FF6B1A] tabular-nums">
                        30d: {formatMoney(row.dueNext30Days, row.currency)}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="font-mono text-2xl font-semibold text-[#181816] dark:text-[#ECEBE6] tabular-nums">
                          {formatMoney(row.monthlyNormalized, row.currency)}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6960] dark:text-[#8E8D86]">
                          avg / month
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-medium text-[#4A4842] dark:text-[#B5B4AC] tabular-nums">
                          {formatMoney(row.annualNormalized, row.currency)}
                        </p>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-[#6C6960] dark:text-[#8E8D86]">
                          / year
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE]/50 dark:bg-[#111214]/50 font-mono text-[10px] uppercase tracking-wider text-[#6C6960] dark:text-[#8E8D86]">
            Vault: Client-side AES-256-GCM · PBKDF2
          </div>
        </div>
      </div>

      {/* 03 / Websites & Hosting Spec Matrix */}
      <div className={`${cardClass} overflow-hidden`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#D5D2C9] dark:border-[#2B2D32]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6C6960] dark:text-[#8E8D86]">
              03 / Hosting Topology
            </p>
            <h2 className="text-base font-semibold text-[#181816] dark:text-[#ECEBE6] mt-0.5">
              Websites &amp; Hosting Map
            </h2>
          </div>
          <Link
            href="/websites"
            className="font-mono text-[11px] uppercase tracking-wider text-[#181816] dark:text-[#ECEBE6] hover:text-[#E85D04] dark:hover:text-[#FF6B1A] inline-flex items-center gap-1"
          >
            Manage All <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data.websites.length === 0 ? (
          <p className="text-sm text-[#6C6960] dark:text-[#8E8D86] text-center py-10">
            No websites mapped yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#D5D2C9] dark:border-[#2B2D32] bg-[#F3F2EE]/70 dark:bg-[#111214]/70 font-mono text-[10px] uppercase tracking-wider text-[#6C6960] dark:text-[#8E8D86]">
                  <th className="px-5 py-2.5 font-medium">Website</th>
                  <th className="px-5 py-2.5 font-medium">Host / Platform</th>
                  <th className="px-5 py-2.5 font-medium">Domain</th>
                  <th className="px-5 py-2.5 font-medium">Server</th>
                  <th className="px-5 py-2.5 font-medium">SSL</th>
                  <th className="px-5 py-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5D2C9] dark:divide-[#2B2D32]">
                {data.websites.slice(0, 6).map((w) => {
                  const dom = w.domain_id ? domainById.get(w.domain_id) : null;
                  const srv = w.server_id ? serverById.get(w.server_id) : null;
                  return (
                    <tr
                      key={w.id}
                      className="hover:bg-[#EAE8E2]/50 dark:hover:bg-[#222428]/60 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="font-medium text-[#181816] dark:text-[#ECEBE6]">
                          {w.name}
                        </div>
                        {w.url && (
                          <a
                            href={
                              w.url.startsWith("http") ? w.url : `https://${w.url}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-[11px] text-[#6C6960] dark:text-[#8E8D86] hover:text-[#E85D04] dark:hover:text-[#FF6B1A] inline-flex items-center gap-1"
                          >
                            {w.url} <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </td>
                      <td className="px-5 py-3 text-[#4A4842] dark:text-[#B5B4AC]">
                        {w.hosting_provider || "—"}
                        {w.hosting_plan && (
                          <span className="block font-mono text-[11px] text-[#8E8D86]">
                            {w.hosting_plan}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#4A4842] dark:text-[#B5B4AC]">
                        {dom ? dom.domain_name : "—"}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#4A4842] dark:text-[#B5B4AC]">
                        {srv ? srv.ip_address || srv.name : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={w.ssl_status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusBadge status={w.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
