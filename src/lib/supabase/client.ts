import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;

function readSupabaseAnonKey(): string | null {
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  return key.length > 0 ? key : null;
}

export function getSupabaseUrl(): string | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  if (rawUrl.length === 0) {
    return null;
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return rawUrl.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseUrl() !== null && readSupabaseAnonKey() !== null;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient !== null) {
    return cachedClient;
  }

  const url = getSupabaseUrl();
  const anonKey = readSupabaseAnonKey();

  if (url === null || anonKey === null) {
    return null;
  }

  const isBrowser = typeof window !== "undefined";

  cachedClient = createClient(url, anonKey, {
    auth: {
      persistSession: isBrowser,
      autoRefreshToken: isBrowser,
      detectSessionInUrl: false,
    },
  });

  return cachedClient;
}

export function requireSupabase(): {
  supabase: SupabaseClient;
  supabaseUrl: string;
} {
  const supabase = getSupabaseClient();
  const supabaseUrl = getSupabaseUrl();
  if (supabase === null || supabaseUrl === null) {
    throw new Error("Wall connection is not configured yet.");
  }
  return { supabase, supabaseUrl };
}
