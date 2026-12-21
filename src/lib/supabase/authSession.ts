import { getSupabaseClient } from "@/lib/supabase/client";

let inFlightSessionPromise: Promise<string> | null = null;

function normalizeUserId(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function getActiveUserId(): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (supabase === null) {
    return null;
  }

  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      return null;
    }
    return normalizeUserId(data.session?.user?.id);
  } catch {
    return null;
  }
}

async function resolveOrCreateAnonymousSession(): Promise<string> {
  const supabase = getSupabaseClient();
  if (supabase === null) {
    throw new Error("Wall connection is not configured yet.");
  }

  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();
  if (!sessionError) {
    const existingId = normalizeUserId(sessionData.session?.user?.id);
    if (existingId !== null) {
      return existingId;
    }
  }

  const { data: signInData, error: signInError } =
    await supabase.auth.signInAnonymously();
  if (signInError) {
    throw new Error(
      signInError.message || "Could not start an anonymous guest session."
    );
  }

  const createdId =
    normalizeUserId(signInData.user?.id) ??
    normalizeUserId(signInData.session?.user?.id);
  if (createdId === null) {
    throw new Error("Guest session did not return a user identifier.");
  }

  return createdId;
}

export async function ensureAnonymousSession(): Promise<string> {
  if (inFlightSessionPromise !== null) {
    return inFlightSessionPromise;
  }

  const promise = resolveOrCreateAnonymousSession().finally(() => {
    if (inFlightSessionPromise === promise) {
      inFlightSessionPromise = null;
    }
  });

  inFlightSessionPromise = promise;
  return promise;
}
