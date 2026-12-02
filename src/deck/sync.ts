import type { Position } from "./types";

export type Theme = "light" | "dark";

export type DeckSyncMessage =
  | { type: "nav"; pos: Position; slideId?: string }
  | { type: "blank"; blank: boolean }
  | { type: "theme"; theme: Theme }
  | { type: "sync-request" }
  | { type: "sync-state"; pos: Position; slideId?: string; blank: boolean; theme: Theme };

const CHANNEL_NAME = "ai-101-deck-v2";

const channel =
  typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

export function postSync(msg: DeckSyncMessage) {
  try {
    channel?.postMessage(msg);
  } catch {
    /* ignore closed channel */
  }
}

export function subscribeSync(listener: (msg: DeckSyncMessage) => void): () => void {
  if (!channel) return () => {};
  const handler = (e: MessageEvent<DeckSyncMessage>) => {
    if (e.data && typeof e.data === "object" && "type" in e.data) {
      listener(e.data);
    }
  };
  channel.addEventListener("message", handler);
  return () => channel.removeEventListener("message", handler);
}
