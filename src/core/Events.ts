export type EventListener = (payload: unknown) => void;

export class Events<TEvents extends Record<string, unknown>> {
  private readonly listeners = new Map<keyof TEvents, Set<EventListener>>();
  private readonly subscriptions = new Map<keyof TEvents, Map<EventListener, Set<EventListener>>>();

  on<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): () => void {
    const set = this.listeners.get(event) ?? new Set<EventListener>();
    const bridge = (payload: unknown): void => listener(payload as TEvents[K]);
    set.add(bridge);
    this.listeners.set(event, set);

    const listenerKey = listener as unknown as EventListener;
    const subscriptions =
      this.subscriptions.get(event) ?? new Map<EventListener, Set<EventListener>>();
    const bridges = subscriptions.get(listenerKey) ?? new Set<EventListener>();
    bridges.add(bridge);
    subscriptions.set(listenerKey, bridges);
    this.subscriptions.set(event, subscriptions);

    return () => {
      set.delete(bridge);
      bridges.delete(bridge);
    };
  }

  off<K extends keyof TEvents>(event: K, listener: (payload: TEvents[K]) => void): void {
    const set = this.listeners.get(event);
    const subscriptions = this.subscriptions.get(event);
    const listenerKey = listener as unknown as EventListener;
    const bridges = subscriptions?.get(listenerKey);
    if (set && bridges) bridges.forEach((bridge) => set.delete(bridge));
    subscriptions?.delete(listenerKey);
  }

  emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void {
    this.listeners.get(event)?.forEach((listener) => listener(payload));
  }

  clear(): void {
    this.listeners.clear();
    this.subscriptions.clear();
  }
}
