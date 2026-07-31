import { eq, or, and } from "drizzle-orm";
import { db } from "@/db/drizzle";
import {
  workspaces,
  workspaceMembers,
  roles,
  users,
} from "@/db/schema";
import { RbacService } from "@/lib/rbac/rbac-service";
import { eventBus } from "@/lib/events/event-bus";

export interface CreateWorkspaceParams {
  name: string;
  slug: string;
  ownerUserId: string;
  logoUrl?: string | null;
}

export class WorkspaceService {
  /**
   * Create a new multi-tenant workspace, seed RBAC roles, assign the owner, and emit audit event.
   */
  public static async createWorkspace(params: CreateWorkspaceParams) {
    // 1. Create workspace record
    const [workspace] = await db
      .insert(workspaces)
      .values({
        name: params.name,
        slug: params.slug,
        ownerUserId: params.ownerUserId,
        logoUrl: params.logoUrl || null,
      })
      .returning();

    // 2. Seed system default roles & permissions
    const seededRoles = await RbacService.seedWorkspaceRolesAndPermissions(workspace.id);

    // 3. Add owner as workspace member with OWNER role
    if (seededRoles.OWNER) {
      await db.insert(workspaceMembers).values({
        workspaceId: workspace.id,
        userId: params.ownerUserId,
        roleId: seededRoles.OWNER,
      });
    }

    // 4. Emit audit event
    eventBus.emitDomainEvent({
      eventType: "WORKSPACE_CREATED",
      workspaceId: workspace.id,
      userId: params.ownerUserId,
      entityType: "WORKSPACE",
      entityId: workspace.id,
      newValueJson: { name: workspace.name, slug: workspace.slug },
    });

    return {
      workspace,
      seededRoles,
    };
  }

  /**
   * Retrieve a workspace by its unique ID.
   */
  public static async getWorkspaceById(workspaceId: string) {
    const [workspace] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId));
    return workspace || null;
  }

  /**
   * Retrieve a workspace by its unique URL slug.
   */
  public static async getWorkspaceBySlug(slug: string) {
    const [workspace] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.slug, slug));
    return workspace || null;
  }

  /**
   * Retrieve all workspaces where the given user is either the owner or an active member.
   */
  public static async getUserWorkspaces(userId: string) {
    // Join workspace memberships with workspaces
    const memberWorkspaces = await db
      .select({
        workspace: workspaces,
        roleId: workspaceMembers.roleId,
      })
      .from(workspaceMembers)
      .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
      .where(eq(workspaceMembers.userId, userId));

    return memberWorkspaces;
  }

  /**
   * Add a new member to a workspace with a specific role ID.
   */
  public static async addMember(params: {
    workspaceId: string;
    userId: string;
    roleId: string;
    inviterUserId: string;
  }) {
    const [existing] = await db
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, params.workspaceId),
          eq(workspaceMembers.userId, params.userId)
        )
      );

    if (existing) {
      throw new Error("User is already a member of this workspace");
    }

    const [member] = await db
      .insert(workspaceMembers)
      .values({
        workspaceId: params.workspaceId,
        userId: params.userId,
        roleId: params.roleId,
      })
      .returning();

    eventBus.emitDomainEvent({
      eventType: "MEMBER_INVITED",
      workspaceId: params.workspaceId,
      userId: params.inviterUserId,
      entityType: "WORKSPACE_MEMBER",
      entityId: member.id,
      newValueJson: { invitedUserId: params.userId, roleId: params.roleId },
    });

    return member;
  }

  /**
   * Remove a member from a workspace.
   */
  public static async removeMember(params: {
    workspaceId: string;
    userId: string;
    removerUserId: string;
  }) {
    await db
      .delete(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, params.workspaceId),
          eq(workspaceMembers.userId, params.userId)
        )
      );

    eventBus.emitDomainEvent({
      eventType: "MEMBER_REMOVED",
      workspaceId: params.workspaceId,
      userId: params.removerUserId,
      entityType: "WORKSPACE_MEMBER",
      entityId: `${params.workspaceId}_${params.userId}`,
      oldValueJson: { removedUserId: params.userId },
    });
  }

  /**
   * Update a member's role within a workspace.
   */
  public static async updateMemberRole(params: {
    workspaceId: string;
    userId: string;
    newRoleId: string;
    updaterUserId: string;
  }) {
    const [updated] = await db
      .update(workspaceMembers)
      .set({ roleId: params.newRoleId })
      .where(
        and(
          eq(workspaceMembers.workspaceId, params.workspaceId),
          eq(workspaceMembers.userId, params.userId)
        )
      )
      .returning();

    eventBus.emitDomainEvent({
      eventType: "ROLE_UPDATED",
      workspaceId: params.workspaceId,
      userId: params.updaterUserId,
      entityType: "WORKSPACE_MEMBER",
      entityId: updated ? updated.id : `${params.workspaceId}_${params.userId}`,
      newValueJson: { targetUserId: params.userId, newRoleId: params.newRoleId },
    });

    return updated;
  }
}
