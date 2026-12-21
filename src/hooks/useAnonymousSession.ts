"use client";

import { useEffect, useState } from "react";
import { ensureAnonymousSession } from "@/lib/supabase/authSession";
import { getSupabaseClient } from "@/lib/supabase/client";

export interface UseAnonymousSessionResult {
  userId: string | null;
  isSessionReady: boolean;
}

export function useAnonymousSession(): UseAnonymousSessionResult {
  const [userId, setUserId] = useState<string | null>(null);
  const [isSessionReady, setIsSessionReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    ensureAnonymousSession()
      .then((resolvedUserId) => {
        if (cancelled) return;
        setUserId(resolvedUserId);
        setIsSessionReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setIsSessionReady(true);
      });

    const supabase = getSupabaseClient();
    const subscription = supabase?.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === "INITIAL_SESSION" && session === null) return;
      const nextId = session?.user?.id?.trim() ?? "";
      setUserId(nextId.length > 0 ? nextId : null);
      setIsSessionReady(true);
    }).data.subscription;

    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, []);

  return { userId, isSessionReady };
}
