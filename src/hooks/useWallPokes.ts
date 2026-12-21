"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPokeCount, pokeWall } from "@/lib/supabase/postsApi";
import { subscribeToWallPokes } from "@/lib/supabase/realtimeSub";

export interface UseWallPokesResult {
  pokeCount: number;
  isPoking: boolean;
  hasPoked: boolean;
  pokeError: string | null;
  sendPoke: () => Promise<void>;
}

export function useWallPokes(): UseWallPokesResult {
  const [pokeCount, setPokeCount] = useState(0);
  const [isPoking, setIsPoking] = useState(false);
  const [hasPoked, setHasPoked] = useState(false);
  const [pokeError, setPokeError] = useState<string | null>(null);

  const isPokingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchPokeCount()
      .then((count) => {
        if (!cancelled) {
          setPokeCount(count);
        }
      })
      .catch(() => {
        // Keep initial count if metadata is temporarily unreachable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return subscribeToWallPokes((count) => {
      setPokeCount(count);
    });
  }, []);

  const sendPoke = useCallback(async (): Promise<void> => {
    if (isPokingRef.current) {
      return;
    }

    isPokingRef.current = true;
    setIsPoking(true);
    setPokeError(null);

    try {
      const nextCount = await pokeWall();
      if (isMountedRef.current) {
        setPokeCount(nextCount);
        setHasPoked(true);
      }
    } catch (err: unknown) {
      if (isMountedRef.current) {
        const message =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : "Could not send poke right now.";
        setPokeError(message);
      }
    } finally {
      isPokingRef.current = false;
      if (isMountedRef.current) {
        setIsPoking(false);
      }
    }
  }, []);

  return {
    pokeCount,
    isPoking,
    hasPoked,
    pokeError,
    sendPoke,
  };
}
