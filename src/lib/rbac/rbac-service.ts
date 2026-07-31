import { eq, and, inArray } from "drizzle-orm";
import { db } from "@/db/drizzle";
import {
  workspaces,
  roles,
  permissions,
  rolePermissions,
  workspaceMembers,
} from "@/db/schema";

export const DEFAULT_PERMISSIONS = [
  { code: "VIEW_PROJECT", description: "Can view projects, concepts, and templates within the workspace" },
  { code: "EDIT_PROJECT", description: "Can create, edit, delete, and modify canvas projects" },
  { code: "GENERATE_DESIGNS", description: "Can trigger AI layout synthesis, section regeneration, and consume credits" },
  { code: "MANAGE_BRAND", description: "Can configure brand profiles, design tokens, and asset libraries" },
  { code: "MANAGE_MEMBERS", description: "Can invite, remove, or modify roles of workspace team members" },
  { code: "MANAGE_BILLING", description: "Can manage subscription plans, billing checkout, and audit cost ledgers" },
] as const;

export type PermissionCode = (typeof DEFAULT_PERMISSIONS)[number]["code"];

export const DEFAULT_ROLES = {
  OWNER: {
    name: "Owner",
    description: "Full administrative access to all workspace resources, members, and billing",
    permissions: ["VIEW_PROJECT", "EDIT_PROJECT", "GENERATE_DESIGNS", "MANAGE_BRAND", "MANAGE_MEMBERS", "MANAGE_BILLING"] as PermissionCode[],
  },
  EDITOR: {
    name: "Editor",
    description: "Can create, edit, generate AI designs, and manage brand assets",
    permissions: ["VIEW_PROJECT", "EDIT_PROJECT", "GENERATE_DESIGNS", "MANAGE_BRAND"] as PermissionCode[],
  },
  VIEWER: {
    name: "Viewer",
    description: "Read-only access to view completed projects and generated concept galleries",
    permissions: ["VIEW_PROJECT"] as PermissionCode[],
  },
};

export class RbacService {
  /**
   * Ensure global permissions exist in the database and seed default roles for a newly created workspace.
   * Returns a map of role name ("OWNER" | "EDITOR" | "VIEWER") to the created role ID.
   */
  public static async seedWorkspaceRolesAndPermissions(workspaceId: string): Promise<Record<string, string>> {
    // 1. Ensure global permission definitions exist
    const existingPerms = await db.select().from(permissions);
    const existingPermCodeMap = new Map(existingPerms.map((p) => [p.code, p.id]));

    for (const permDef of DEFAULT_PERMISSIONS) {
      if (!existingPermCodeMap.has(permDef.code)) {
        const [inserted] = await db
          .insert(permissions)
          .values({
            code: permDef.code,
            description: permDef.description,
          })
          .returning();
        existingPermCodeMap.set(inserted.code, inserted.id);
      }
    }

    // 2. Create the system default roles for this workspace
    const roleIdMap: Record<string, string> = {};

    for (const [roleKey, roleDef] of Object.entries(DEFAULT_ROLES)) {
      const [createdRole] = await db
        .insert(roles)
        .values({
          workspaceId,
          name: roleDef.name,
          description: roleDef.description,
          isSystemDefault: true,
        })
        .returning();

      roleIdMap[roleKey] = createdRole.id;

      // 3. Link permissions to role
      const permIds = roleDef.permissions
        .map((code) => existingPermCodeMap.get(code))
        .filter((id): id is string => Boolean(id));

      if (permIds.length > 0) {
        await db.insert(rolePermissions).values(
          permIds.map((permissionId) => ({
            roleId: createdRole.id,
            permissionId,
          }))
        );
      }
    }

    return roleIdMap;
  }

  /**
   * Retrieve all distinct permission codes granted to a user within a workspace.
   */
  public static async getUserPermissions(userId: string, workspaceId: string): Promise<string[]> {
    // Check if user is the direct workspace owner (always gets all permissions)
    const [workspace] = await db
      .select({ ownerUserId: workspaces.ownerUserId })
      .from(workspaces)
      .where(eq(workspaces.id, workspaceId));

    if (workspace && workspace.ownerUserId === userId) {
      return DEFAULT_PERMISSIONS.map((p) => p.code);
    }

    // Otherwise query member role and role_permissions
    const memberRecords = await db
      .select({
        permissionCode: permissions.code,
      })
      .from(workspaceMembers)
      .innerJoin(rolePermissions, eq(workspaceMembers.roleId, rolePermissions.roleId))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(
        and(
          eq(workspaceMembers.workspaceId, workspaceId),
          eq(workspaceMembers.userId, userId)
        )
      );

    const distinctCodes = Array.from(new Set(memberRecords.map((r) => r.permissionCode)));
    return distinctCodes;
  }

  /**
   * Check if a user possesses a specific permission code in a given workspace.
   */
  public static async hasPermission(
    userId: string,
    workspaceId: string,
    requiredPermission: PermissionCode | string
  ): Promise<boolean> {
    const userPerms = await RbacService.getUserPermissions(userId, workspaceId);
    return userPerms.includes(requiredPermission);
  }
}
