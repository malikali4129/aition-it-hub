"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Wallet } from "lucide-react";
import { useItData } from "@/components/ItDataContext";
import {
  calculateSpendByCurrency,
  collectUpcomingRenewals,
  formatMoney,
} from "@/lib/renewals";
import {
  cardClass,
  EmptyState,
  SectionHeader,
  StatusBadge,
  UrgencyBadge,
} from "@/components/ui";

export default function RenewalsPage() {
  const { data } = useItData();
  const [range, setRange] = useState<"all" | "overdue" | "7" | "30" | "60" | "90">("all");
  const [source, setSource] = useState<"all" | "domain" | "service" | "server" | "ssl_key">("all");

  const allRenewals = useMemo(() => collectUpcomingRenewals(data), [data]);
  const spend = useMemo(() => calculateSpendByCurrency(data), [data]);

  const filtered = useMemo(() => {
    return allRenewals.filter((item) => {
      if (source !== "all" && item.sourceType !== source) return false;
      if (range === "overdue") return item.daysUntil < 0;
      if (range !== "all") return item.daysUntil <= Number(range);
      return true;
    });
  }, [allRenewals, range, source]);

  const routeFor = (t: string) => {
    if (t === "domain") return "/domains";
    if (t === "service") return "/services";
    if (t === "server") return "/servers";
    return "/certificates";
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Upcoming Payments & Renewals"
        description="Unified renewal calendar and recurring spend across all domains, subscriptions, servers, and SSL/API keys."
      />

      {spend.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {spend.map((s) => (
            <div key={s.currency} className={`${cardClass} p-4`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {s.currency} Spend
                </span>
                <Wallet className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(s.monthlyNormalized, s.currency)}
                <span className="text-xs font-normal text-slate-400"> /mo</span>
              </p>
              <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Annual: {formatMoney(s.annualNormalized, s.currency)}</span>
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  30d: {formatMoney(s.dueNext30Days, s.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All Dates"],
              ["overdue", "Overdue"],
              ["7", "≤ 7 Days"],
              ["30", "≤ 30 Days"],
              ["60", "≤ 60 Days"],
              ["90", "≤ 90 Days"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setRange(val)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                range === val
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All Types"],
              ["domain", "Domains"],
              ["service", "Services"],
              ["server", "Servers"],
              ["ssl_key", "SSL & Keys"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSource(val)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                source === val
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white"
                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-6 h-6" />}
          title="No upcoming renewals match"
          description="Add renewal dates on your domains, services, servers, or SSL certificates to see them tracked here."
        />
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Due Date</th>
                <th className="px-4 py-3 font-medium">Urgency</th>
                <th className="px-4 py-3 font-medium">Cost</th>
                <th className="px-4 py-3 font-medium">Auto-Renew</th>
                <th className="px-4 py-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.map((item) => (
                <tr
                  key={item.key}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={routeFor(item.sourceType)}
                      className="font-medium text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  </td>
                  <td className="px-4 py-3 capitalize text-xs font-medium text-slate-600 dark:text-slate-300">
                    {item.sourceType.replace("_", " ")}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-700 dark:text-slate-300">
                    {item.dueDate}
                  </td>
                  <td className="px-4 py-3">
                    <UrgencyBadge
                      urgency={item.urgency}
                      daysUntil={item.daysUntil}
                    />
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-slate-900 dark:text-white">
                    {item.currency && item.costAmount > 0
                      ? `${formatMoney(item.costAmount, item.currency)}${
                          item.billingCycle ? ` / ${item.billingCycle}` : ""
                        }`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {item.autoRenew === null
                      ? "—"
                      : item.autoRenew
                      ? "Yes"
                      : "Manual"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge status={item.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
