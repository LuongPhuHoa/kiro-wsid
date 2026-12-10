// A tiny typed message channel: request and reply, plus notices to many subscribers.
// Everything runs in the same page, so there are no timeouts and no retries.
// A handler that throws sends that error back to the requester, who catches it.

import type { Topics } from './messages';

type RequestTopics = {
  [K in keyof Topics]: Topics[K] extends { request: unknown; reply: unknown } ? K : never;
}[keyof Topics];

type NoticeTopics = {
  [K in keyof Topics]: Topics[K] extends { notice: unknown } ? K : never;
}[keyof Topics];

type RequestOf<K extends RequestTopics> = Topics[K] extends { request: infer R } ? R : never;
type ReplyOf<K extends RequestTopics> = Topics[K] extends { reply: infer R } ? R : never;
type NoticeOf<K extends NoticeTopics> = Topics[K] extends { notice: infer N } ? N : never;

export type RequestHandler<K extends RequestTopics> = (
  payload: RequestOf<K>,
) => ReplyOf<K> | Promise<ReplyOf<K>>;
export type NoticeHandler<K extends NoticeTopics> = (payload: NoticeOf<K>) => void;

export class MessageChannel {
  private responders = new Map<string, (payload: unknown) => unknown>();
  private listeners = new Map<string, Set<(payload: unknown) => void>>();

  /** Register the one provider for a topic. A second provider replaces the first. */
  respond<K extends RequestTopics>(topic: K, handler: RequestHandler<K>): () => void {
    const fn = handler as (payload: unknown) => unknown;
    this.responders.set(topic, fn);
    return () => {
      if (this.responders.get(topic) === fn) this.responders.delete(topic);
    };
  }

  /** Ask a provider and wait for its reply. A thrown error in the handler is rethrown here. */
  async request<K extends RequestTopics>(topic: K, payload: RequestOf<K>): Promise<ReplyOf<K>> {
    const handler = this.responders.get(topic);
    if (!handler) throw new Error(`No provider for topic ${topic}`);
    return (await handler(payload)) as ReplyOf<K>;
  }

  /** Listen for notices on a topic. Returns the function that stops delivery. */
  subscribe<K extends NoticeTopics>(topic: K, handler: NoticeHandler<K>): () => void {
    const set = this.listeners.get(topic) ?? new Set();
    const fn = handler as (payload: unknown) => void;
    set.add(fn);
    this.listeners.set(topic, set);
    return () => {
      set.delete(fn);
    };
  }

  /**
   * Send a notice to every subscriber, in the order they subscribed.
   * A listener that throws is reported and skipped: the others still run and the
   * publisher is never failed (a saved write must not turn into a reported failure).
   */
  publish<K extends NoticeTopics>(topic: K, payload: NoticeOf<K>): void {
    const set = this.listeners.get(topic);
    if (!set) return;
    for (const fn of [...set]) {
      try {
        fn(payload);
      } catch (error) {
        console.error(`Listener for ${topic} failed`, error);
      }
    }
  }
}

export const channel = new MessageChannel();
