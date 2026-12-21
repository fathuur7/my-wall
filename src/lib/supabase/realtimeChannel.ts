import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase/client";

export interface ManagedChannel<TSubscriber> {
  subscribe: (
    subscriber: TSubscriber,
    onAlreadySubscribed?: (subscriber: TSubscriber) => void
  ) => () => void;
}

export function createManagedChannel<TSubscriber>(
  channelName: string,
  configure: (
    channel: RealtimeChannel,
    getSubscribers: () => ReadonlySet<TSubscriber>
  ) => RealtimeChannel,
  onStatusChange?: (
    live: boolean,
    subscribers: ReadonlySet<TSubscriber>
  ) => void
): ManagedChannel<TSubscriber> {
  const subscribers = new Set<TSubscriber>();
  let activeChannel: RealtimeChannel | null = null;
  let isSubscribed = false;
  let pendingTeardown: ReturnType<typeof setTimeout> | null = null;
  let removingPromise: Promise<unknown> | null = null;

  async function ensureStarted(supabase: SupabaseClient): Promise<void> {
    if (removingPromise !== null) {
      await removingPromise;
    }
    if (subscribers.size === 0 || activeChannel !== null) {
      return;
    }

    const baseChannel = supabase.channel(channelName);
    const configured = configure(baseChannel, () => subscribers);

    activeChannel = configured.subscribe((status) => {
      const live = status === "SUBSCRIBED";
      isSubscribed = live;
      onStatusChange?.(live, subscribers);
    });
  }

  function scheduleTeardown(): void {
    if (
      subscribers.size > 0 ||
      activeChannel === null ||
      pendingTeardown !== null
    ) {
      return;
    }

    pendingTeardown = setTimeout(() => {
      pendingTeardown = null;
      if (subscribers.size > 0 || activeChannel === null) {
        return;
      }

      const channelToRemove = activeChannel;
      activeChannel = null;
      isSubscribed = false;

      const supabase = getSupabaseClient();
      if (supabase === null) {
        return;
      }

      const cleanup = supabase
        .removeChannel(channelToRemove)
        .catch(() => undefined);
      removingPromise = cleanup;

      void cleanup.finally(() => {
        if (removingPromise === cleanup) {
          removingPromise = null;
        }
      });
    }, 0);
  }

  return {
    subscribe(subscriber, onAlreadySubscribed) {
      const supabase = getSupabaseClient();
      if (supabase === null) {
        return () => {};
      }

      subscribers.add(subscriber);
      if (pendingTeardown !== null) {
        clearTimeout(pendingTeardown);
        pendingTeardown = null;
      }

      if (activeChannel !== null) {
        if (isSubscribed && onAlreadySubscribed) {
          queueMicrotask(() => {
            if (subscribers.has(subscriber) && isSubscribed) {
              onAlreadySubscribed(subscriber);
            }
          });
        }
      } else {
        void ensureStarted(supabase);
      }

      return () => {
        if (!subscribers.delete(subscriber)) {
          return;
        }
        scheduleTeardown();
      };
    },
  };
}
