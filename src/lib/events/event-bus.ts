import { EventEmitter } from "events";

export type DomainEventType =
  | "WORKSPACE_CREATED"
  | "WORKSPACE_UPDATED"
  | "WORKSPACE_DELETED"
  | "MEMBER_INVITED"
  | "MEMBER_REMOVED"
  | "ROLE_UPDATED"
  | "PROJECT_CREATED"
  | "PROJECT_UPDATED"
  | "PROJECT_DELETED"
  | "AI_GENERATION_REQUESTED"
  | "AI_GENERATION_COMPLETED"
  | "API_KEY_ADDED"
  | "API_KEY_REVOKED"
  | "ORDER_CREATED"
  | "ORDER_CLAIMED"
  | "ORDER_DELIVERED"
  | "PROJECT_EXPORTED";

export interface DomainEventPayload {
  eventType: DomainEventType;
  workspaceId?: string;
  userId?: string;
  entityType: string;
  entityId: string;
  oldValueJson?: Record<string, any> | null;
  newValueJson?: Record<string, any> | null;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: Date;
}

class DomainEventBus extends EventEmitter {
  constructor() {
    super();
    // Increase max listeners for enterprise modules subscribing to domain events
    this.setMaxListeners(50);
  }

  public emitDomainEvent(payload: DomainEventPayload): void {
    const enrichedPayload: DomainEventPayload = {
      ...payload,
      timestamp: payload.timestamp ?? new Date(),
    };
    this.emit("domain_event", enrichedPayload);
    this.emit(payload.eventType, enrichedPayload);
  }

  public onDomainEvent(callback: (payload: DomainEventPayload) => void | Promise<void>): void {
    this.on("domain_event", async (payload: DomainEventPayload) => {
      try {
        await callback(payload);
      } catch (error) {
        console.error("Error inside onDomainEvent listener:", error);
      }
    });
  }
}

export const eventBus = new DomainEventBus();
