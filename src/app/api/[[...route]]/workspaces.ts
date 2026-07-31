import { z } from "zod";
import { Hono } from "hono";
import { eq, asc } from "drizzle-orm";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { workspaces, roles, rolePermissions, permissions } from "@/db/schema";
import { requireAuth, AuthUser } from "@/lib/middleware/auth-middleware";
import { requireWorkspace, requirePermission } from "@/lib/middleware/workspace-middleware";
import { WorkspaceService } from "@/lib/workspaces/workspace-service";
import { rateLimit } from "@/lib/middleware/rate-limit-middleware";

const app = new Hono()
  // Apply rate limiting to workspace management API
  .use("*", rateLimit({ windowMs: 60 * 1000, maxRequests: 120 }))
  // Get all workspaces for the authenticated user
  .get(
    "/",
    requireAuth(),
    async (c) => {
      const authUser = c.get("authUser" as any) as AuthUser;
      const userWorkspaces = await WorkspaceService.getUserWorkspaces(authUser.id);
      return c.json({ data: userWorkspaces });
    }
  )
  // Create a new workspace
  .post(
    "/",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        name: z.string().min(2, "Workspace name must be at least 2 characters"),
        slug: z.string().min(2, "Slug must be at least 2 characters").regex(/^[a-z0-9-]+$/, "Slug must only contain lowercase letters, numbers, and hyphens"),
        logoUrl: z.string().url().optional().nullable(),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser" as any) as AuthUser;
      const { name, slug, logoUrl } = c.req.valid("json");

      // Check if slug is already taken
      const existing = await WorkspaceService.getWorkspaceBySlug(slug);
      if (existing) {
        return c.json({ error: "Conflict: Workspace slug is already in use" }, 409);
      }

      const result = await WorkspaceService.createWorkspace({
        name,
        slug,
        ownerUserId: authUser.id,
        logoUrl,
      });

      return c.json({ data: result }, 201);
    }
  )
  // Get detailed information and roles of a specific workspace
  .get(
    "/:workspaceId",
    requireAuth(),
    requireWorkspace(),
    async (c) => {
      const workspace = c.get("workspace" as any);
      const userPermissions = c.get("permissions" as any);

      return c.json({
        data: {
          workspace,
          effectivePermissions: userPermissions,
        },
      });
    }
  )
  // Get roles & permissions within a workspace
  .get(
    "/:workspaceId/roles",
    requireAuth(),
    requireWorkspace(),
    async (c) => {
      const workspace = c.get("workspace" as any) as any;

      const workspaceRoles = await db
        .select()
        .from(roles)
        .where(eq(roles.workspaceId, workspace.id))
        .orderBy(asc(roles.name));

      // Fetch permissions for each role
      const rolesWithPerms = await Promise.all(
        workspaceRoles.map(async (r) => {
          const perms = await db
            .select({
              code: permissions.code,
              description: permissions.description,
            })
            .from(rolePermissions)
            .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
            .where(eq(rolePermissions.roleId, r.id));

          return {
            ...r,
            permissions: perms,
          };
        })
      );

      return c.json({ data: rolesWithPerms });
    }
  )
  // Invite/add a member to the workspace
  .post(
    "/:workspaceId/members",
    requireAuth(),
    requireWorkspace(),
    requirePermission("MANAGE_MEMBERS"),
    zValidator(
      "json",
      z.object({
        userId: z.string().min(1, "User ID is required"),
        roleId: z.string().min(1, "Role ID is required"),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser" as any) as AuthUser;
      const workspace = c.get("workspace" as any) as any;
      const { userId, roleId } = c.req.valid("json");

      try {
        const member = await WorkspaceService.addMember({
          workspaceId: workspace.id,
          userId,
          roleId,
          inviterUserId: authUser.id,
        });

        return c.json({ data: member }, 201);
      } catch (err: any) {
        return c.json({ error: err.message || "Failed to add member" }, 400);
      }
    }
  )
  // Update a member's role
  .patch(
    "/:workspaceId/members/:targetUserId",
    requireAuth(),
    requireWorkspace(),
    requirePermission("MANAGE_MEMBERS"),
    zValidator(
      "json",
      z.object({
        roleId: z.string().min(1, "New Role ID is required"),
      })
    ),
    async (c) => {
      const authUser = c.get("authUser" as any) as AuthUser;
      const workspace = c.get("workspace" as any) as any;
      const targetUserId = c.req.param("targetUserId");
      const { roleId } = c.req.valid("json");

      if (!targetUserId) {
        return c.json({ error: "Missing targetUserId parameter" }, 400);
      }

      // Prevent changing or downgrading the workspace owner
      if (targetUserId === workspace.ownerUserId) {
        return c.json({ error: "Forbidden: Cannot change the role of the workspace owner" }, 403);
      }

      const updated = await WorkspaceService.updateMemberRole({
        workspaceId: workspace.id,
        userId: targetUserId,
        newRoleId: roleId,
        updaterUserId: authUser.id,
      });

      return c.json({ data: updated });
    }
  )
  // Remove a member
  .delete(
    "/:workspaceId/members/:targetUserId",
    requireAuth(),
    requireWorkspace(),
    requirePermission("MANAGE_MEMBERS"),
    async (c) => {
      const authUser = c.get("authUser" as any) as AuthUser;
      const workspace = c.get("workspace" as any) as any;
      const targetUserId = c.req.param("targetUserId");

      if (!targetUserId) {
        return c.json({ error: "Missing targetUserId parameter" }, 400);
      }

      if (targetUserId === workspace.ownerUserId) {
        return c.json({ error: "Forbidden: Cannot remove the workspace owner" }, 403);
      }

      await WorkspaceService.removeMember({
        workspaceId: workspace.id,
        userId: targetUserId,
        removerUserId: authUser.id,
      });

      return c.json({ success: true, message: "Member removed from workspace" });
    }
  );

export default app;
