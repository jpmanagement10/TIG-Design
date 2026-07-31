import { db } from "@/db/drizzle";
import { auditLogs } from "@/db/schema";
import { eventBus, DomainEventPayload } from "@/lib/events/event-bus";

export interface CreateAuditLogParams {
  workspaceId?: string | null;
  userId?: string | null;
  actionCode: string;
  entityType: string;
  entityId: string;
  oldValueJson?: Record<string, any> | null;
  newValueJson?: Record<string, any> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export class AuditService {
  private static isInitialized = false;

  public static init(): void {
    if (this.isInitialized) return;
    this.isInitialized = true;

    // Automatically subscribe to domain events and record audit logs
    eventBus.onDomainEvent(async (event: DomainEventPayload) => {
      await AuditService.log({
        workspaceId: event.workspaceId ?? null,
        userId: event.userId ?? null,
        actionCode: event.eventType,
        entityType: event.entityType,
        entityId: event.entityId,
        oldValueJson: event.oldValueJson ?? null,
        newValueJson: event.newValueJson ?? null,
        ipAddress: event.ipAddress ?? null,
        userAgent: event.userAgent ?? null,
      });
    });
  }

  public static async log(params: CreateAuditLogParams): Promise<void> {
    try {
      await db.insert(auditLogs).values({
        workspaceId: params.workspaceId || null,
        userId: params.userId || null,
        actionCode: params.actionCode,
        entityType: params.entityType,
        entityId: params.entityId,
        oldValueJson: params.oldValueJson ? JSON.stringify(params.oldValueJson) : null,
        newValueJson: params.newValueJson ? JSON.stringify(params.newValueJson) : null,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
      });
    } catch (error) {
      // Don't fail the primary business transaction if audit logging encounters an infrastructure error
      console.error("Failed to insert audit log:", error);
    }
  }
}

// Initialize on module import so event bus listeners are active
AuditService.init();
