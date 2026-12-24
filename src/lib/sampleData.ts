import { insertRow } from "./backend";
import { encryptSecret } from "./crypto";
import type {
  CredentialRecord,
  DomainRecord,
  ItNoteRecord,
  ServerRecord,
  ServiceRecord,
  SslKeyRecord,
  WebsiteRecord,
} from "./types";

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function loadSampleItData(): Promise<void> {
  const dom1 = await insertRow<DomainRecord>("domains", {
    domain_name: "aition.io",
    registrar: "Cloudflare Registrar",
    status: "active",
    auto_renew: true,
    registration_date: daysFromNow(-340),
    renewal_date: daysFromNow(14),
    cost_amount: 34.0,
    currency: "USD",
    billing_cycle: "yearly",
    nameservers: "ns1.cloudflare.com, ns2.cloudflare.com",
    dns_provider: "Cloudflare",
    notes: "Primary company domain",
  });

  const dom2 = await insertRow<DomainRecord>("domains", {
    domain_name: "abtmalik.com",
    registrar: "Namecheap",
    status: "expiring",
    auto_renew: false,
    registration_date: daysFromNow(-360),
    renewal_date: daysFromNow(5),
    cost_amount: 14.98,
    currency: "USD",
    billing_cycle: "yearly",
    nameservers: "dns1.registrar-servers.com",
    dns_provider: "Route 53",
    notes: "Portfolio & Amplify app domain",
  });

  const srv1 = await insertRow<ServerRecord>("servers", {
    name: "Sydney Prod API",
    provider: "AWS Lightsail",
    ip_address: "54.206.112.48",
    ssh_port: 22,
    region: "ap-southeast-2",
    os: "Ubuntu 24.04 LTS",
    specs: "2 vCPU · 4 GB RAM · 80 GB SSD",
    status: "running",
    monthly_cost: 20.0,
    currency: "USD",
    renewal_date: daysFromNow(18),
    notes: "Runs background workers & webhooks",
  });

  const web1 = await insertRow<WebsiteRecord>("websites", {
    name: "Aition Main Platform",
    url: "https://aition.io",
    hosting_provider: "AWS Amplify Gen 3",
    hosting_plan: "Basic",
    domain_id: dom1.data?.id ?? null,
    server_id: srv1.data?.id ?? null,
    tech_stack: "Next.js 16 · Tailwind · Postgres",
    ssl_status: "valid",
    status: "live",
    environment: "production",
    notes: "Auto-deploys from main branch",
  });

  await insertRow<WebsiteRecord>("websites", {
    name: "ABT Malik Portal",
    url: "https://abtmalik.com",
    hosting_provider: "AWS Amplify",
    hosting_plan: "Standard",
    domain_id: dom2.data?.id ?? null,
    server_id: null,
    tech_stack: "React · TypeScript",
    ssl_status: "expiring",
    status: "live",
    environment: "production",
    notes: "Hosted in ap-southeast-2",
  });

  await insertRow<ServiceRecord>("services", {
    name: "Google Workspace Business",
    category: "email",
    provider: "Google",
    plan_name: "Business Standard",
    status: "active",
    cost_amount: 14.0,
    currency: "USD",
    billing_cycle: "monthly",
    next_payment_date: daysFromNow(9),
    auto_renew: true,
    payment_method_hint: "Visa •••• 4242",
    account_email: "admin@aition.io",
    portal_url: "https://admin.google.com",
    notes: "Custom domain email & Drive",
  });

  await insertRow<ServiceRecord>("services", {
    name: "Cloudflare Pro CDN & WAF",
    category: "cdn",
    provider: "Cloudflare",
    plan_name: "Pro",
    status: "active",
    cost_amount: 25.0,
    currency: "USD",
    billing_cycle: "monthly",
    next_payment_date: daysFromNow(22),
    auto_renew: true,
    payment_method_hint: "Visa •••• 4242",
    account_email: "ops@aition.io",
    portal_url: "https://dash.cloudflare.com",
    notes: "Edge caching and DDoS rules",
  });

  await insertRow<ServiceRecord>("services", {
    name: "PTCL Fiber Business",
    category: "other",
    provider: "PTCL",
    plan_name: "100 Mbps Office",
    status: "active",
    cost_amount: 12500,
    currency: "PKR",
    billing_cycle: "monthly",
    next_payment_date: daysFromNow(3),
    auto_renew: false,
    payment_method_hint: "Bank Transfer",
    account_email: "billing@aition.io",
    portal_url: "",
    notes: "Office primary internet line",
  });

  await insertRow<SslKeyRecord>("ssl_and_keys", {
    title: "Wildcard SSL (*.aition.io)",
    item_type: "ssl_cert",
    provider: "AWS Certificate Manager",
    key_hint: "SHA256:9f2a...4c11",
    associated_target: "*.aition.io",
    issued_date: daysFromNow(-300),
    expiry_date: daysFromNow(28),
    status: "expiring",
    notes: "Auto-renewing via DNS validation",
  });

  const enc = await encryptSecret("Sup3rS3cur3#Cloud2026!", "demo1234");
  await insertRow<CredentialRecord>("credentials", {
    title: "Cloudflare Admin Console",
    category: "domain",
    username: "ops@aition.io",
    login_url: "https://dash.cloudflare.com",
    encrypted_password: enc.ciphertext,
    encryption_iv: enc.iv,
    encryption_salt: enc.salt,
    kdf_iterations: enc.iterations,
    linked_entity_type: web1.data?.id ? "website" : "none",
    linked_entity_id: web1.data?.id ?? null,
    two_fa_notes: "Authenticator App (Primary Phone)",
    notes: "Demo entry encrypted with passphrase: demo1234",
  });

  await insertRow<ItNoteRecord>("it_notes", {
    title: "DNS Cutover & Rollback Checklist",
    note_type: "runbook",
    severity: "low",
    tags: "dns, amplify, production",
    content:
      "1. Lower TTL to 300s 24 hours before cutover.\n2. Verify ACM CNAME validation records.\n3. Smoke test HTTPS + /health endpoint after propagation.",
    linked_entity_type: "none",
    linked_entity_id: null,
  });
}
