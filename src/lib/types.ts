export type Currency = "USD" | "PKR" | "EUR" | "GBP" | "AUD";

export const CURRENCIES: Currency[] = ["USD", "PKR", "EUR", "GBP", "AUD"];

export type BillingCycle = "monthly" | "quarterly" | "yearly" | "one-time";

export type DomainStatus = "active" | "expiring" | "expired" | "transferred";
export type ServerStatus = "running" | "stopped" | "maintenance";
export type WebsiteStatus = "live" | "maintenance" | "down" | "archived";
export type SslStatus = "valid" | "expiring" | "expired" | "none";
export type ServiceCategory =
  | "hosting"
  | "cloud"
  | "saas"
  | "email"
  | "api"
  | "cdn"
  | "security"
  | "other";
export type ServiceStatus = "active" | "trial" | "paused" | "cancelled";
export type CredentialCategory =
  | "website"
  | "domain"
  | "server"
  | "service"
  | "email"
  | "other";
export type LinkedEntityType =
  | "none"
  | "website"
  | "domain"
  | "server"
  | "service";
export type SslKeyType = "ssl_cert" | "api_key" | "license";
export type SslKeyStatus = "valid" | "expiring" | "expired" | "revoked";
export type NoteType = "runbook" | "incident" | "vendor" | "general";
export type NoteSeverity = "none" | "low" | "medium" | "high";

export interface DomainRecord {
  id: number;
  owner_id?: string;
  domain_name: string;
  registrar: string;
  status: DomainStatus;
  auto_renew: boolean;
  registration_date: string | null;
  renewal_date: string | null;
  cost_amount: number;
  currency: Currency;
  billing_cycle: BillingCycle;
  nameservers: string;
  dns_provider: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface ServerRecord {
  id: number;
  owner_id?: string;
  name: string;
  provider: string;
  ip_address: string;
  ssh_port: number;
  region: string;
  os: string;
  specs: string;
  status: ServerStatus;
  monthly_cost: number;
  currency: Currency;
  renewal_date: string | null;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface WebsiteRecord {
  id: number;
  owner_id?: string;
  name: string;
  url: string;
  hosting_provider: string;
  hosting_plan: string;
  domain_id: number | null;
  server_id: number | null;
  tech_stack: string;
  ssl_status: SslStatus;
  status: WebsiteStatus;
  environment: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceRecord {
  id: number;
  owner_id?: string;
  name: string;
  category: ServiceCategory;
  provider: string;
  plan_name: string;
  status: ServiceStatus;
  cost_amount: number;
  currency: Currency;
  billing_cycle: BillingCycle;
  next_payment_date: string | null;
  auto_renew: boolean;
  payment_method_hint: string;
  account_email: string;
  portal_url: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface CredentialRecord {
  id: number;
  owner_id?: string;
  title: string;
  category: CredentialCategory;
  username: string;
  login_url: string;
  encrypted_password: string;
  encryption_iv: string;
  encryption_salt: string;
  kdf_iterations: number;
  linked_entity_type: LinkedEntityType;
  linked_entity_id: number | null;
  two_fa_notes: string;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface SslKeyRecord {
  id: number;
  owner_id?: string;
  title: string;
  item_type: SslKeyType;
  provider: string;
  key_hint: string;
  associated_target: string;
  issued_date: string | null;
  expiry_date: string | null;
  status: SslKeyStatus;
  notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface ItNoteRecord {
  id: number;
  owner_id?: string;
  title: string;
  note_type: NoteType;
  severity: NoteSeverity;
  tags: string;
  content: string;
  linked_entity_type: LinkedEntityType;
  linked_entity_id: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface AllItData {
  domains: DomainRecord[];
  servers: ServerRecord[];
  websites: WebsiteRecord[];
  services: ServiceRecord[];
  credentials: CredentialRecord[];
  sslKeys: SslKeyRecord[];
  notes: ItNoteRecord[];
}

export type UrgencyLevel = "overdue" | "due-7d" | "due-30d" | "due-90d" | "healthy";

export interface RenewalItem {
  key: string;
  sourceType: "domain" | "service" | "server" | "ssl_key";
  sourceId: number;
  title: string;
  subtitle: string;
  dueDate: string;
  daysUntil: number;
  urgency: UrgencyLevel;
  costAmount: number;
  currency: Currency | null;
  billingCycle: BillingCycle | null;
  autoRenew: boolean | null;
  status: string;
}
