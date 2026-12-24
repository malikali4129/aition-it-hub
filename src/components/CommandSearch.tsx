"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Globe,
  AtSign,
  CreditCard,
  Server,
  KeyRound,
  ShieldCheck,
  FileText,
  X,
} from "lucide-react";
import { useItData } from "./ItDataContext";

interface SearchHit {
  key: string;
  label: string;
  sub: string;
  module: string;
  href: string;
  icon: React.ReactNode;
}

export function CommandSearch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { data } = useItData();
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const allItems = useMemo<SearchHit[]>(() => {
    const hits: SearchHit[] = [];
    for (const w of data.websites) {
      hits.push({
        key: `w-${w.id}`,
        label: w.name,
        sub: [w.url, w.hosting_provider].filter(Boolean).join(" · "),
        module: "Websites",
        href: "/websites",
        icon: <Globe className="w-4 h-4 text-blue-500" />,
      });
    }
    for (const d of data.domains) {
      hits.push({
        key: `d-${d.id}`,
        label: d.domain_name,
        sub: [d.registrar, d.renewal_date ? `Renews ${d.renewal_date}` : ""]
          .filter(Boolean)
          .join(" · "),
        module: "Domains",
        href: "/domains",
        icon: <AtSign className="w-4 h-4 text-indigo-500" />,
      });
    }
    for (const s of data.services) {
      hits.push({
        key: `s-${s.id}`,
        label: s.name,
        sub: [s.provider, s.category, s.next_payment_date || ""]
          .filter(Boolean)
          .join(" · "),
        module: "Services",
        href: "/services",
        icon: <CreditCard className="w-4 h-4 text-emerald-500" />,
      });
    }
    for (const srv of data.servers) {
      hits.push({
        key: `srv-${srv.id}`,
        label: srv.name,
        sub: [srv.provider, srv.ip_address, srv.region]
          .filter(Boolean)
          .join(" · "),
        module: "Servers",
        href: "/servers",
        icon: <Server className="w-4 h-4 text-cyan-500" />,
      });
    }
    for (const c of data.credentials) {
      hits.push({
        key: `c-${c.id}`,
        label: c.title,
        sub: [c.username, c.login_url].filter(Boolean).join(" · "),
        module: "Vault",
        href: "/vault",
        icon: <KeyRound className="w-4 h-4 text-amber-500" />,
      });
    }
    for (const k of data.sslKeys) {
      hits.push({
        key: `k-${k.id}`,
        label: k.title,
        sub: [k.provider, k.associated_target, k.expiry_date || ""]
          .filter(Boolean)
          .join(" · "),
        module: "SSL & Keys",
        href: "/certificates",
        icon: <ShieldCheck className="w-4 h-4 text-violet-500" />,
      });
    }
    for (const n of data.notes) {
      hits.push({
        key: `n-${n.id}`,
        label: n.title,
        sub: [n.note_type, n.tags].filter(Boolean).join(" · "),
        module: "IT Notes",
        href: "/notes",
        icon: <FileText className="w-4 h-4 text-rose-500" />,
      });
    }
    return hits;
  }, [data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          i.sub.toLowerCase().includes(q) ||
          i.module.toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search websites, domains, services, servers, vault, notes..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-slate-500 dark:text-slate-400 py-8">
              No matching IT assets found.
            </p>
          ) : (
            filtered.map((hit) => (
              <button
                key={hit.key}
                type="button"
                onClick={() => {
                  router.push(hit.href);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="shrink-0">{hit.icon}</div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {hit.label}
                    </p>
                    {hit.sub && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {hit.sub}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                  {hit.module}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
