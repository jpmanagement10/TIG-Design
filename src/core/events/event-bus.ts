/**
 * Canonical Event Envelope used throughout the event-driven platform.
 */
export interface IEvent {
  readonly eventId: string;
  readonly eventType: string;
  readonly eventVersion: string;
  readonly timestamp: Date;
  readonly source: string;
  readonly actorId: string;
  readonly workspaceId: string;
  readonly payload: Record<string, any>;
  readonly correlationId: string;
  readonly causationId?: string;
}

export type EventSubscriber = (event: IEvent) => void | Promise<void>;

/**
 * Global Event Bus supporting loosely-coupled sub/pub subscriptions.
 */
export class EventBus {
  private subscriptions = new Map<string, Set<EventSubscriber>>();

  /**
   * Subscribe to specific event types.
   */
  public subscribe(eventType: string, subscriber: EventSubscriber): () => void {
    let subs = this.subscriptions.get(eventType);
    if (!subs) {
      subs = new Set();
      this.subscriptions.set(eventType, subs);
    }
    subs.add(subscriber);

    // Return unsubscriber function
    return () => {
      const currentSubs = this.subscriptions.get(eventType);
      if (currentSubs) {
        currentSubs.delete(subscriber);
      }
    };
  }

  /**
   * Broadcast an event to all matched subscribers.
   */
  public async publish(event: IEvent): Promise<void> {
    const subs = this.subscriptions.get(event.eventType);
    if (!subs) return;

    const promises = Array.from(subs).map(async (subscriber) => {
      try {
        await subscriber(event);
      } catch (err) {
        console.error(`EventBus: Subscriber error for event type ${event.eventType}`, err);
      }
    });

    await Promise.all(promises);
  }
}
