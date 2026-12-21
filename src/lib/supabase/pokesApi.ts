import { ensureAnonymousSession } from "@/lib/supabase/authSession";
import { requireSupabase } from "@/lib/supabase/client";

function parseNonNegativeInt(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
    return Math.floor(raw);
  }
  if (typeof raw === "object" && raw !== null && "poke_count" in raw) {
    return parseNonNegativeInt((raw as { poke_count: unknown }).poke_count);
  }
  return null;
}

export async function fetchPokeCount(): Promise<number> {
  const { supabase } = requireSupabase();
  const { data, error } = await supabase
    .from("wall_meta")
    .select("poke_count")
    .eq("meta_key", "primary")
    .maybeSingle();

  if (error) throw new Error(error.message || "Could not load poke count.");
  return parseNonNegativeInt(data) ?? 0;
}

export async function pokeWall(): Promise<number> {
  const { supabase } = requireSupabase();
  await ensureAnonymousSession();

  const { data, error } = await supabase.rpc("poke_wall");

  if (error) throw new Error(error.message || "Could not send poke.");
  const raw: unknown = Array.isArray(data) ? data[0] : data;
  const count = parseNonNegativeInt(raw);
  if (count === null) {
    throw new Error("Server returned an unexpected poke count.");
  }
  return count;
}
