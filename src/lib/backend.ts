import { createClient } from "@aws-amplifygen3/backend-client-js";
import type {
  AllItData,
  CredentialRecord,
  DomainRecord,
  ItNoteRecord,
  ServerRecord,
  ServiceRecord,
  SslKeyRecord,
  WebsiteRecord,
} from "./types";

const BACKEND_URL = process.env.AMPLIFY_BACKEND_URL || "";
const PUBLISHABLE_KEY = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY || "";

export function isCloudBackendConfigured(): boolean {
  return Boolean(BACKEND_URL && PUBLISHABLE_KEY);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _client: ReturnType<typeof createClient<any>> | undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getBackend(): ReturnType<typeof createClient<any>> {
  if (!_client) {
    if (!BACKEND_URL || !PUBLISHABLE_KEY) {
      throw new Error("Amplify Gen 3 backend environment variables are not set.");
    }
    _client = createClient(BACKEND_URL, PUBLISHABLE_KEY);
  }
  return _client;
}

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
}

const LOCAL_STORAGE_KEY = "aition_it_hub_local_v1";
const LOCAL_AUTH_KEY = "aition_it_hub_local_user";

export type TableName =
  | "domains"
  | "servers"
  | "websites"
  | "services"
  | "credentials"
  | "ssl_and_keys"
  | "it_notes";

type LocalStoreShape = Record<TableName, Record<string, unknown>[]>;

function emptyLocalStore(): LocalStoreShape {
  return {
    domains: [],
    servers: [],
    websites: [],
    services: [],
    credentials: [],
    ssl_and_keys: [],
    it_notes: [],
  };
}

function readLocalStore(): LocalStoreShape {
  if (typeof window === "undefined") return emptyLocalStore();
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return emptyLocalStore();
    return { ...emptyLocalStore(), ...JSON.parse(raw) };
  } catch {
    return emptyLocalStore();
  }
}

function writeLocalStore(store: LocalStoreShape): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!isCloudBackendConfigured()) {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(LOCAL_AUTH_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }
  const { data, error } = await getBackend().auth.getSession();
  if (error || !data?.session?.user) return null;
  return {
    id: data.session.user.id,
    email: data.session.user.email ?? undefined,
    name: data.session.user.name ?? undefined,
  };
}

export async function signInEmail(
  email: string,
  password: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  if (!isCloudBackendConfigured()) {
    const user: AuthUser = { id: "local-owner", email, name: email.split("@")[0] };
    window.localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(user));
    return { user, error: null };
  }
  const { data, error } = await getBackend().auth.signIn.email({ email, password });
  if (error) {
    return { user: null, error: mapAuthError(error.code, error.message) };
  }
  const session = await getBackend().auth.getSession();
  const u = session.data?.session?.user ?? data?.user;
  return {
    user: u ? { id: u.id, email: u.email ?? email, name: u.name ?? undefined } : null,
    error: null,
  };
}

export async function signUpEmail(
  email: string,
  password: string,
  name: string
): Promise<{ user: AuthUser | null; error: string | null; needsVerification?: boolean }> {
  if (!isCloudBackendConfigured()) {
    const user: AuthUser = { id: "local-owner", email, name: name || email.split("@")[0] };
    window.localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(user));
    return { user, error: null };
  }
  const { data, error } = await getBackend().auth.signUp.email({
    email,
    password,
    name,
  });
  if (error) {
    return { user: null, error: mapAuthError(error.code, error.message) };
  }
  if (!data?.session) {
    return { user: null, error: null, needsVerification: true };
  }
  return {
    user: {
      id: data.user?.id ?? "owner",
      email: data.user?.email ?? email,
      name: data.user?.name ?? name,
    },
    error: null,
  };
}

export async function signOutUser(): Promise<void> {
  if (!isCloudBackendConfigured()) {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(LOCAL_AUTH_KEY);
    }
    return;
  }
  await getBackend().auth.signOut();
}

function mapAuthError(code?: string, fallback?: string): string {
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "Incorrect email or password. Please try again.";
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Try signing in instead.";
    case "PASSWORD_TOO_SHORT":
      return "Password is too short. Please choose a stronger password (8+ characters).";
    default:
      return fallback || "Authentication failed. Please check your connection and try again.";
  }
}

export async function fetchAllItData(): Promise<{ data: AllItData; error: string | null }> {
  if (!isCloudBackendConfigured()) {
    const store = readLocalStore();
    return {
      data: {
        domains: store.domains as unknown as DomainRecord[],
        servers: store.servers as unknown as ServerRecord[],
        websites: store.websites as unknown as WebsiteRecord[],
        services: store.services as unknown as ServiceRecord[],
        credentials: store.credentials as unknown as CredentialRecord[],
        sslKeys: store.ssl_and_keys as unknown as SslKeyRecord[],
        notes: store.it_notes as unknown as ItNoteRecord[],
      },
      error: null,
    };
  }

  const b = getBackend();
  const [domains, servers, websites, services, credentials, sslKeys, notes] =
    await Promise.all([
      b.from("domains").select("*").order("id", { ascending: false }),
      b.from("servers").select("*").order("id", { ascending: false }),
      b.from("websites").select("*").order("id", { ascending: false }),
      b.from("services").select("*").order("id", { ascending: false }),
      b.from("credentials").select("*").order("id", { ascending: false }),
      b.from("ssl_and_keys").select("*").order("id", { ascending: false }),
      b.from("it_notes").select("*").order("id", { ascending: false }),
    ]);

  const firstError = [
    domains.error,
    servers.error,
    websites.error,
    services.error,
    credentials.error,
    sslKeys.error,
    notes.error,
  ].find(Boolean);

  return {
    data: {
      domains: (domains.data ?? []) as DomainRecord[],
      servers: (servers.data ?? []) as ServerRecord[],
      websites: (websites.data ?? []) as WebsiteRecord[],
      services: (services.data ?? []) as ServiceRecord[],
      credentials: (credentials.data ?? []) as CredentialRecord[],
      sslKeys: (sslKeys.data ?? []) as SslKeyRecord[],
      notes: (notes.data ?? []) as ItNoteRecord[],
    },
    error: firstError ? firstError.message : null,
  };
}

export async function insertRow<T extends { id: number }>(
  table: TableName,
  payload: Omit<T, "id" | "owner_id" | "created_at" | "updated_at">
): Promise<{ data: T | null; error: string | null }> {
  if (!isCloudBackendConfigured()) {
    const store = readLocalStore();
    const list = store[table];
    const nextId = list.reduce((max, item) => Math.max(max, Number(item.id || 0)), 0) + 1;
    const now = new Date().toISOString();
    const row = {
      ...payload,
      id: nextId,
      owner_id: "local-owner",
      created_at: now,
      updated_at: now,
    };
    store[table] = [row, ...list];
    writeLocalStore(store);
    return { data: row as unknown as T, error: null };
  }

  const { data, error } = await getBackend()
    .from(table)
    .insert(payload as Record<string, unknown>)
    .select()
    .single();
  if (error) return { data: null, error: error.message };
  return { data: data as T, error: null };
}

export async function updateRow<T extends { id: number }>(
  table: TableName,
  id: number,
  payload: Partial<Omit<T, "id" | "owner_id" | "created_at">>
): Promise<{ data: T | null; error: string | null }> {
  const stamped = { ...payload, updated_at: new Date().toISOString() };
  if (!isCloudBackendConfigured()) {
    const store = readLocalStore();
    let updated: Record<string, unknown> | null = null;
    store[table] = store[table].map((item) => {
      if (Number(item.id) === id) {
        updated = { ...item, ...stamped };
        return updated;
      }
      return item;
    });
    writeLocalStore(store);
    return { data: updated as unknown as T | null, error: null };
  }

  const { data, error } = await getBackend()
    .from(table)
    .update(stamped as Record<string, unknown>)
    .eq("id", id)
    .select()
    .single();
  if (error) return { data: null, error: error.message };
  return { data: data as T, error: null };
}

export async function deleteRow(
  table: TableName,
  id: number
): Promise<{ error: string | null }> {
  if (!isCloudBackendConfigured()) {
    const store = readLocalStore();
    store[table] = store[table].filter((item) => Number(item.id) !== id);
    writeLocalStore(store);
    return { error: null };
  }

  const { error } = await getBackend().from(table).delete().eq("id", id);
  return { error: error ? error.message : null };
}
