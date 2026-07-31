import { Context, Next } from "hono";
import { AuthUser, requireAuth } from "./auth-middleware";
import { WorkspaceService } from "@/lib/workspaces/workspace-service";
import { RbacService, PermissionCode } from "@/lib/rbac/rbac-service";

export interface WorkspaceContextVariables {
  authUser: AuthUser;
  workspace: {
    id: string;
    name: string;
    slug: string;
    ownerUserId: string;
  };
  permissions: string[];
}

/**
 * Enterprise Workspace Tenancy Isolation Middleware.
 * Resolves workspace from X-Workspace-ID header/query, verifies membership,
 * and sets `c.get("workspace")` and `c.get("permissions")`.
 */
export const requireWorkspace = () => async (c: Context<{ Variables: WorkspaceContextVariables }>, next: Next) => {
  // Ensure user is authenticated
  let authUser = c.get("authUser" as any) as AuthUser | undefined;
  if (!authUser || !authUser.id) {
    await requireAuth()(c as any, async () => {});
    authUser = c.get("authUser" as any) as AuthUser | undefined;
    if (!authUser || !authUser.id) {
      return c.json({ error: "Unauthorized: Authentication required to access workspace" }, 401);
    }
  }

  // Extract workspace identifier
  const workspaceId = c.req.header("X-Workspace-ID") || c.req.query("workspaceId");
  const workspaceSlug = c.req.header("X-Workspace-Slug") || c.req.query("workspaceSlug");

  if (!workspaceId && !workspaceSlug) {
    return c.json({ error: "Bad Request: X-Workspace-ID or X-Workspace-Slug header/query is required" }, 400);
  }

  const workspace = workspaceId
    ? await WorkspaceService.getWorkspaceById(workspaceId)
    : await WorkspaceService.getWorkspaceBySlug(workspaceSlug!);

  if (!workspace) {
    return c.json({ error: "Not Found: Specified workspace does not exist" }, 404);
  }

  // Retrieve effective RBAC permissions
  const permissions = await RbacService.getUserPermissions(authUser.id, workspace.id);

  // If user is not the direct workspace owner and has no permissions/membership in the workspace, deny access
  if (workspace.ownerUserId !== authUser.id && permissions.length === 0) {
    return c.json({ error: "Forbidden: You are not an active member of this workspace" }, 403);
  }

  c.set("workspace", workspace);
  c.set("permissions", permissions);

  return next();
};

/**
 * Enterprise RBAC Permission Check Middleware.
 * Must be used after `requireWorkspace()`. Verifies that the authenticated user
 * has the required permission code within the active workspace.
 */
export const requirePermission = (requiredPermission: PermissionCode | string) => async (
  c: Context<{ Variables: WorkspaceContextVariables }>,
  next: Next
) => {
  const permissions = c.get("permissions" as any) as string[] | undefined;
  const workspace = c.get("workspace" as any) as any;
  const authUser = c.get("authUser" as any) as AuthUser | undefined;

  if (!workspace || !permissions) {
    return c.json({ error: "Internal Server Error: requirePermission called without requireWorkspace context" }, 500);
  }

  // Workspace owner always has access
  if (authUser && workspace.ownerUserId === authUser.id) {
    return next();
  }

  if (!permissions.includes(requiredPermission)) {
    return c.json({
      error: `Forbidden: Missing required workspace permission (${requiredPermission})`,
      requiredPermission,
    }, 403);
  }

  return next();
};
