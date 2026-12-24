-- Aition IT Hub — Initial Schema with Strict Per-User Row Level Security (RLS)
-- Tables: domains, servers, websites, services, credentials, ssl_and_keys, it_notes

-- 1. Domains & DNS Tracker
create table public.domains (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  domain_name text not null,
  registrar text not null default '',
  status text not null default 'active' check (status in ('active', 'expiring', 'expired', 'transferred')),
  auto_renew boolean not null default true,
  registration_date date,
  renewal_date date,
  cost_amount numeric(12, 2) not null default 0,
  currency text not null default 'USD' check (currency in ('USD', 'PKR', 'EUR', 'GBP', 'AUD')),
  billing_cycle text not null default 'yearly' check (billing_cycle in ('monthly', 'quarterly', 'yearly', 'one-time')),
  nameservers text not null default '',
  dns_provider text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index domains_owner_id_idx on public.domains (owner_id);
create index domains_renewal_date_idx on public.domains (renewal_date);
alter table public.domains enable row level security;
create policy "domains_own_select" on public.domains for select to authenticated using ((select auth.uid()) = owner_id);
create policy "domains_own_insert" on public.domains for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "domains_own_update" on public.domains for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "domains_own_delete" on public.domains for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.domains to authenticated;

-- 2. Servers / VPS & Cloud Infrastructure
create table public.servers (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  name text not null,
  provider text not null default '',
  ip_address text not null default '',
  ssh_port integer not null default 22,
  region text not null default '',
  os text not null default '',
  specs text not null default '',
  status text not null default 'running' check (status in ('running', 'stopped', 'maintenance')),
  monthly_cost numeric(12, 2) not null default 0,
  currency text not null default 'USD' check (currency in ('USD', 'PKR', 'EUR', 'GBP', 'AUD')),
  renewal_date date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index servers_owner_id_idx on public.servers (owner_id);
alter table public.servers enable row level security;
create policy "servers_own_select" on public.servers for select to authenticated using ((select auth.uid()) = owner_id);
create policy "servers_own_insert" on public.servers for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "servers_own_update" on public.servers for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "servers_own_delete" on public.servers for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.servers to authenticated;

-- 3. Websites & Hosting Map
create table public.websites (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  name text not null,
  url text not null default '',
  hosting_provider text not null default '',
  hosting_plan text not null default '',
  domain_id bigint references public.domains (id) on delete set null,
  server_id bigint references public.servers (id) on delete set null,
  tech_stack text not null default '',
  ssl_status text not null default 'valid' check (ssl_status in ('valid', 'expiring', 'expired', 'none')),
  status text not null default 'live' check (status in ('live', 'maintenance', 'down', 'archived')),
  environment text not null default 'production',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index websites_owner_id_idx on public.websites (owner_id);
alter table public.websites enable row level security;
create policy "websites_own_select" on public.websites for select to authenticated using ((select auth.uid()) = owner_id);
create policy "websites_own_insert" on public.websites for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "websites_own_update" on public.websites for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "websites_own_delete" on public.websites for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.websites to authenticated;

-- 4. Services & Subscriptions
create table public.services (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  name text not null,
  category text not null default 'saas' check (category in ('hosting', 'cloud', 'saas', 'email', 'api', 'cdn', 'security', 'other')),
  provider text not null default '',
  plan_name text not null default '',
  status text not null default 'active' check (status in ('active', 'trial', 'paused', 'cancelled')),
  cost_amount numeric(12, 2) not null default 0,
  currency text not null default 'USD' check (currency in ('USD', 'PKR', 'EUR', 'GBP', 'AUD')),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'quarterly', 'yearly', 'one-time')),
  next_payment_date date,
  auto_renew boolean not null default true,
  payment_method_hint text not null default '',
  account_email text not null default '',
  portal_url text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index services_owner_id_idx on public.services (owner_id);
create index services_next_payment_date_idx on public.services (next_payment_date);
alter table public.services enable row level security;
create policy "services_own_select" on public.services for select to authenticated using ((select auth.uid()) = owner_id);
create policy "services_own_insert" on public.services for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "services_own_update" on public.services for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "services_own_delete" on public.services for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.services to authenticated;

-- 5. Zero-Knowledge Password Vault (AES-256-GCM ciphertext only; passphrase never stored)
create table public.credentials (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  title text not null,
  category text not null default 'website' check (category in ('website', 'domain', 'server', 'service', 'email', 'other')),
  username text not null default '',
  login_url text not null default '',
  encrypted_password text not null,
  encryption_iv text not null,
  encryption_salt text not null,
  kdf_iterations integer not null default 250000,
  linked_entity_type text not null default 'none' check (linked_entity_type in ('none', 'website', 'domain', 'server', 'service')),
  linked_entity_id bigint,
  two_fa_notes text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index credentials_owner_id_idx on public.credentials (owner_id);
alter table public.credentials enable row level security;
create policy "credentials_own_select" on public.credentials for select to authenticated using ((select auth.uid()) = owner_id);
create policy "credentials_own_insert" on public.credentials for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "credentials_own_update" on public.credentials for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "credentials_own_delete" on public.credentials for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.credentials to authenticated;

-- 6. SSL Certificates, API Keys & Licenses
create table public.ssl_and_keys (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  title text not null,
  item_type text not null default 'ssl_cert' check (item_type in ('ssl_cert', 'api_key', 'license')),
  provider text not null default '',
  key_hint text not null default '',
  associated_target text not null default '',
  issued_date date,
  expiry_date date,
  status text not null default 'valid' check (status in ('valid', 'expiring', 'expired', 'revoked')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ssl_and_keys_owner_id_idx on public.ssl_and_keys (owner_id);
create index ssl_and_keys_expiry_date_idx on public.ssl_and_keys (expiry_date);
alter table public.ssl_and_keys enable row level security;
create policy "ssl_and_keys_own_select" on public.ssl_and_keys for select to authenticated using ((select auth.uid()) = owner_id);
create policy "ssl_and_keys_own_insert" on public.ssl_and_keys for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "ssl_and_keys_own_update" on public.ssl_and_keys for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "ssl_and_keys_own_delete" on public.ssl_and_keys for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.ssl_and_keys to authenticated;

-- 7. IT Notes, Runbooks & Incidents
create table public.it_notes (
  id bigint generated always as identity primary key,
  owner_id text not null default auth.uid(),
  title text not null,
  note_type text not null default 'runbook' check (note_type in ('runbook', 'incident', 'vendor', 'general')),
  severity text not null default 'none' check (severity in ('none', 'low', 'medium', 'high')),
  tags text not null default '',
  content text not null default '',
  linked_entity_type text not null default 'none' check (linked_entity_type in ('none', 'website', 'domain', 'server', 'service')),
  linked_entity_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index it_notes_owner_id_idx on public.it_notes (owner_id);
alter table public.it_notes enable row level security;
create policy "it_notes_own_select" on public.it_notes for select to authenticated using ((select auth.uid()) = owner_id);
create policy "it_notes_own_insert" on public.it_notes for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "it_notes_own_update" on public.it_notes for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "it_notes_own_delete" on public.it_notes for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.it_notes to authenticated;
