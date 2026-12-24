import type {
  AllItData,
  BillingCycle,
  Currency,
  RenewalItem,
  UrgencyLevel,
} from "./types";

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  USD: "$",
  PKR: "Rs ",
  EUR: "€",
  GBP: "£",
  AUD: "A$",
};

export function formatMoney(amount: number, currency: Currency): string {
  const sym = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
  const formatted = Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sym}${formatted}`;
}

export function daysUntilDate(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function classifyUrgency(days: number): UrgencyLevel {
  if (days < 0) return "overdue";
  if (days <= 7) return "due-7d";
  if (days <= 30) return "due-30d";
  if (days <= 90) return "due-90d";
  return "healthy";
}

export function formatDaysLabel(days: number): string {
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `In ${days} days`;
}

export function collectUpcomingRenewals(data: AllItData): RenewalItem[] {
  const items: RenewalItem[] = [];

  for (const d of data.domains) {
    if (d.status === "transferred") continue;
    const days = daysUntilDate(d.renewal_date);
    if (days === null || !d.renewal_date) continue;
    items.push({
      key: `domain-${d.id}`,
      sourceType: "domain",
      sourceId: d.id,
      title: d.domain_name,
      subtitle: d.registrar || "Domain Renewal",
      dueDate: d.renewal_date,
      daysUntil: days,
      urgency: classifyUrgency(days),
      costAmount: Number(d.cost_amount || 0),
      currency: d.currency,
      billingCycle: d.billing_cycle,
      autoRenew: d.auto_renew,
      status: d.status,
    });
  }

  for (const s of data.services) {
    if (s.status === "cancelled") continue;
    const days = daysUntilDate(s.next_payment_date);
    if (days === null || !s.next_payment_date) continue;
    items.push({
      key: `service-${s.id}`,
      sourceType: "service",
      sourceId: s.id,
      title: s.name,
      subtitle: [s.provider, s.plan_name].filter(Boolean).join(" · ") || s.category,
      dueDate: s.next_payment_date,
      daysUntil: days,
      urgency: classifyUrgency(days),
      costAmount: Number(s.cost_amount || 0),
      currency: s.currency,
      billingCycle: s.billing_cycle,
      autoRenew: s.auto_renew,
      status: s.status,
    });
  }

  for (const srv of data.servers) {
    const days = daysUntilDate(srv.renewal_date);
    if (days === null || !srv.renewal_date) continue;
    items.push({
      key: `server-${srv.id}`,
      sourceType: "server",
      sourceId: srv.id,
      title: srv.name,
      subtitle: [srv.provider, srv.ip_address].filter(Boolean).join(" · ") || "Server",
      dueDate: srv.renewal_date,
      daysUntil: days,
      urgency: classifyUrgency(days),
      costAmount: Number(srv.monthly_cost || 0),
      currency: srv.currency,
      billingCycle: "monthly",
      autoRenew: null,
      status: srv.status,
    });
  }

  for (const k of data.sslKeys) {
    if (k.status === "revoked") continue;
    const days = daysUntilDate(k.expiry_date);
    if (days === null || !k.expiry_date) continue;
    items.push({
      key: `ssl_key-${k.id}`,
      sourceType: "ssl_key",
      sourceId: k.id,
      title: k.title,
      subtitle:
        [k.provider, k.associated_target].filter(Boolean).join(" · ") ||
        k.item_type.replace("_", " "),
      dueDate: k.expiry_date,
      daysUntil: days,
      urgency: classifyUrgency(days),
      costAmount: 0,
      currency: null,
      billingCycle: null,
      autoRenew: null,
      status: k.status,
    });
  }

  return items.sort((a, b) => a.daysUntil - b.daysUntil);
}

function toMonthlyNormalized(amount: number, cycle: BillingCycle): number {
  const val = Number(amount || 0);
  switch (cycle) {
    case "monthly":
      return val;
    case "quarterly":
      return val / 3;
    case "yearly":
      return val / 12;
    case "one-time":
      return 0;
  }
}

export interface CurrencySpendSummary {
  currency: Currency;
  monthlyNormalized: number;
  annualNormalized: number;
  dueNext30Days: number;
}

export function calculateSpendByCurrency(data: AllItData): CurrencySpendSummary[] {
  const map = new Map<Currency, CurrencySpendSummary>();

  const ensure = (currency: Currency): CurrencySpendSummary => {
    let entry = map.get(currency);
    if (!entry) {
      entry = {
        currency,
        monthlyNormalized: 0,
        annualNormalized: 0,
        dueNext30Days: 0,
      };
      map.set(currency, entry);
    }
    return entry;
  };

  for (const d of data.domains) {
    if (d.status === "transferred" || d.status === "expired") continue;
    const amt = Number(d.cost_amount || 0);
    if (amt <= 0) continue;
    const s = ensure(d.currency);
    const m = toMonthlyNormalized(amt, d.billing_cycle);
    s.monthlyNormalized += m;
    s.annualNormalized += m * 12;
    const days = daysUntilDate(d.renewal_date);
    if (days !== null && days >= -30 && days <= 30) {
      s.dueNext30Days += amt;
    }
  }

  for (const svc of data.services) {
    if (svc.status === "cancelled" || svc.status === "paused") continue;
    const amt = Number(svc.cost_amount || 0);
    if (amt <= 0) continue;
    const s = ensure(svc.currency);
    const m = toMonthlyNormalized(amt, svc.billing_cycle);
    s.monthlyNormalized += m;
    s.annualNormalized += m * 12;
    const days = daysUntilDate(svc.next_payment_date);
    if (days !== null && days >= -30 && days <= 30) {
      s.dueNext30Days += amt;
    }
  }

  for (const srv of data.servers) {
    if (srv.status === "stopped") continue;
    const amt = Number(srv.monthly_cost || 0);
    if (amt <= 0) continue;
    const s = ensure(srv.currency);
    s.monthlyNormalized += amt;
    s.annualNormalized += amt * 12;
    const days = daysUntilDate(srv.renewal_date);
    if (days !== null && days >= -30 && days <= 30) {
      s.dueNext30Days += amt;
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => b.annualNormalized - a.annualNormalized
  );
}
