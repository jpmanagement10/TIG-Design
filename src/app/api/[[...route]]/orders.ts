import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";

import { verifyAuth } from "@hono/auth-js";

import { db } from "@/db/drizzle";
import { 
  orders, 
  projects, 
  users, 
  creditTransactions, 
  designerAssignments, 
  revisions, 
  comments,
  aiGenerations
} from "@/db/schema";

const app = new Hono()
  .use("*", verifyAuth())
  .get("/", async (c) => {
    const auth = c.get("authUser");
    if (!auth.token?.id) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const userId = auth.token.id;
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    const role = user?.role || "CUSTOMER";

    let data;
    if (role === "ADMIN" || role === "DESIGNER") {
      // Designers & Admins see all submitted, assigned, or delivered orders
      data = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          customerId: orders.customerId,
          customerName: users.name,
          customerEmail: users.email,
          projectId: orders.projectId,
          projectName: projects.name,
          status: orders.status,
          creditsCharged: orders.creditsCharged,
          customInstructions: orders.customInstructions,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
        })
        .from(orders)
        .leftJoin(users, eq(orders.customerId, users.id))
        .leftJoin(projects, eq(orders.projectId, projects.id))
        .orderBy(desc(orders.createdAt));
    } else {
      // Customers see only their own orders
      data = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          customerId: orders.customerId,
          customerName: users.name,
          customerEmail: users.email,
          projectId: orders.projectId,
          projectName: projects.name,
          status: orders.status,
          creditsCharged: orders.creditsCharged,
          customInstructions: orders.customInstructions,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
        })
        .from(orders)
        .leftJoin(users, eq(orders.customerId, users.id))
        .leftJoin(projects, eq(orders.projectId, projects.id))
        .where(eq(orders.customerId, userId))
        .orderBy(desc(orders.createdAt));
    }

    return c.json({ data }, 200);
  })
  .post(
    "/",
    zValidator(
      "json",
      z.object({
        projectId: z.string(),
        aiGenerationId: z.string().optional(),
        customInstructions: z.string().optional(),
        creditsCharged: z.number().default(15),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const userId = auth.token.id;
      const { projectId, aiGenerationId, customInstructions, creditsCharged } = c.req.valid("json");

      // Verify user has enough credits
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user || (user.creditBalance ?? 0) < creditsCharged) {
        return c.json({ error: "Insufficient credits for professional designer checkout", required: creditsCharged }, 402);
      }

      // Verify project ownership or access
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project) {
        return c.json({ error: "Project not found" }, 404);
      }

      // Deduct credits
      const newBalance = (user.creditBalance ?? 0) - creditsCharged;
      await db.update(users).set({ creditBalance: newBalance }).where(eq(users.id, userId));

      await db.insert(creditTransactions).values({
        userId,
        amount: -creditsCharged,
        transactionType: "DESIGNER_ORDER",
        description: `Order submission for project: ${project.name}`,
      });

      // Generate order number
      const orderNumber = "ORD-" + Math.floor(100000 + Math.random() * 900000);

      const [newOrder] = await db
        .insert(orders)
        .values({
          orderNumber,
          customerId: userId,
          projectId,
          aiGenerationId: aiGenerationId || project.aiGenerationId,
          status: "SUBMITTED",
          creditsCharged,
          customInstructions: customInstructions || "",
        })
        .returning();

      return c.json({ data: newOrder }, 200);
    }
  )
  .get(
    "/:id",
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { id } = c.req.valid("param");

      const [order] = await db.select().from(orders).where(eq(orders.id, id));
      if (!order) {
        return c.json({ error: "Order not found" }, 404);
      }

      const [customer] = await db.select().from(users).where(eq(users.id, order.customerId));
      const [project] = await db.select().from(projects).where(eq(projects.id, order.projectId));
      const [assignment] = await db.select().from(designerAssignments).where(eq(designerAssignments.orderId, id));
      let designer = null;
      if (assignment) {
        const [d] = await db.select().from(users).where(eq(users.id, assignment.designerId));
        designer = d || null;
      }

      const orderRevisions = await db.select().from(revisions).where(eq(revisions.orderId, id)).orderBy(desc(revisions.createdAt));
      const orderComments = await db
        .select({
          id: comments.id,
          content: comments.content,
          canvasTarget: comments.canvasTarget,
          createdAt: comments.createdAt,
          authorId: comments.authorId,
          authorName: users.name,
          authorRole: users.role,
        })
        .from(comments)
        .leftJoin(users, eq(comments.authorId, users.id))
        .where(eq(comments.orderId, id))
        .orderBy(comments.createdAt);

      return c.json({
        data: {
          ...order,
          customer: customer ? { id: customer.id, name: customer.name, email: customer.email } : null,
          project: project || null,
          assignment: assignment ? { ...assignment, designer: designer ? { id: designer.id, name: designer.name, email: designer.email } : null } : null,
          revisions: orderRevisions,
          comments: orderComments,
        },
      }, 200);
    }
  )
  .post(
    "/:id/claim",
    zValidator("param", z.object({ id: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const userId = auth.token.id;
      const { id } = c.req.valid("param");

      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (user?.role !== "DESIGNER" && user?.role !== "ADMIN") {
        return c.json({ error: "Only designers or admins can claim orders" }, 403);
      }

      const [order] = await db.select().from(orders).where(eq(orders.id, id));
      if (!order) {
        return c.json({ error: "Order not found" }, 404);
      }

      // Create assignment
      await db.insert(designerAssignments).values({
        orderId: id,
        designerId: userId,
        status: "CLAIMED",
      });

      // Update order status
      const [updatedOrder] = await db
        .update(orders)
        .set({ status: "ASSIGNED", updatedAt: new Date() })
        .where(eq(orders.id, id))
        .returning();

      return c.json({ data: updatedOrder }, 200);
    }
  )
  .post(
    "/:id/deliver",
    zValidator("param", z.object({ id: z.string() })),
    zValidator("json", z.object({ notes: z.string().optional() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { id } = c.req.valid("param");
      const { notes } = c.req.valid("json");

      await db.update(designerAssignments).set({ status: "DELIVERED", deliveredAt: new Date() }).where(eq(designerAssignments.orderId, id));

      await db.update(revisions).set({ status: "RESOLVED" }).where(and(eq(revisions.orderId, id), eq(revisions.status, "OPEN")));

      const [updatedOrder] = await db
        .update(orders)
        .set({ status: "DELIVERED", updatedAt: new Date() })
        .where(eq(orders.id, id))
        .returning();

      if (notes) {
        await db.insert(comments).values({
          orderId: id,
          authorId: auth.token.id,
          content: `Delivery note: ${notes}`,
        });
      }

      return c.json({ data: updatedOrder }, 200);
    }
  )
  .post(
    "/:id/comments",
    zValidator("param", z.object({ id: z.string() })),
    zValidator(
      "json",
      z.object({
        content: z.string().min(1),
        canvasTarget: z.string().optional(), // JSON string representing pin coordinates or target
        projectId: z.string().optional(),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { id } = c.req.valid("param");
      const { content, canvasTarget, projectId } = c.req.valid("json");

      let resolvedProjectId = projectId || null;
      if (!resolvedProjectId) {
        const [order] = await db.select().from(orders).where(eq(orders.id, id));
        if (order) resolvedProjectId = order.projectId;
      }

      const [newComment] = await db
        .insert(comments)
        .values({
          orderId: id,
          projectId: resolvedProjectId,
          authorId: auth.token.id,
          content,
          canvasTarget: canvasTarget || null,
        })
        .returning();

      return c.json({ data: newComment }, 200);
    }
  )
  .post(
    "/:id/revisions",
    zValidator("param", z.object({ id: z.string() })),
    zValidator("json", z.object({ revisionNotes: z.string().min(1) })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { id } = c.req.valid("param");
      const { revisionNotes } = c.req.valid("json");

      const [newRev] = await db
        .insert(revisions)
        .values({
          orderId: id,
          requestedBy: auth.token.id,
          revisionNotes,
          status: "OPEN",
        })
        .returning();

      const [updatedOrder] = await db
        .update(orders)
        .set({ status: "IN_REVISION", updatedAt: new Date() })
        .where(eq(orders.id, id))
        .returning();

      return c.json({ data: { revision: newRev, order: updatedOrder } }, 200);
    }
  )
  .patch(
    "/:id/revisions/:revisionId/resolve",
    zValidator("param", z.object({ id: z.string(), revisionId: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { id, revisionId } = c.req.valid("param");

      const [updatedRev] = await db
        .update(revisions)
        .set({ status: "RESOLVED" })
        .where(and(eq(revisions.id, revisionId), eq(revisions.orderId, id)))
        .returning();

      if (!updatedRev) {
        return c.json({ error: "Revision not found" }, 404);
      }

      const openRevisions = await db
        .select()
        .from(revisions)
        .where(and(eq(revisions.orderId, id), eq(revisions.status, "OPEN")));

      let updatedOrder = null;
      if (openRevisions.length === 0) {
        [updatedOrder] = await db
          .update(orders)
          .set({ status: "DELIVERED", updatedAt: new Date() })
          .where(eq(orders.id, id))
          .returning();
      }

      return c.json({ data: { revision: updatedRev, order: updatedOrder } }, 200);
    }
  )
  .get(
    "/project/:projectId",
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { projectId } = c.req.valid("param");

      const [order] = await db
        .select()
        .from(orders)
        .where(eq(orders.projectId, projectId))
        .orderBy(desc(orders.createdAt));

      if (!order) {
        return c.json({ data: null }, 200);
      }

      const [assignment] = await db.select().from(designerAssignments).where(eq(designerAssignments.orderId, order.id));
      let designer = null;
      if (assignment) {
        const [d] = await db.select().from(users).where(eq(users.id, assignment.designerId));
        designer = d || null;
      }

      const orderRevisions = await db.select().from(revisions).where(eq(revisions.orderId, order.id)).orderBy(desc(revisions.createdAt));
      const orderComments = await db
        .select({
          id: comments.id,
          content: comments.content,
          canvasTarget: comments.canvasTarget,
          createdAt: comments.createdAt,
          authorId: comments.authorId,
          authorName: users.name,
          authorRole: users.role,
        })
        .from(comments)
        .leftJoin(users, eq(comments.authorId, users.id))
        .where(eq(comments.orderId, order.id))
        .orderBy(comments.createdAt);

      return c.json({
        data: {
          ...order,
          assignment: assignment ? { ...assignment, designer: designer ? { id: designer.id, name: designer.name, email: designer.email } : null } : null,
          revisions: orderRevisions,
          comments: orderComments,
        },
      }, 200);
    }
  )
  .get(
    "/comments/project/:projectId",
    zValidator("param", z.object({ projectId: z.string() })),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { projectId } = c.req.valid("param");

      const projectComments = await db
        .select({
          id: comments.id,
          content: comments.content,
          canvasTarget: comments.canvasTarget,
          createdAt: comments.createdAt,
          authorId: comments.authorId,
          authorName: users.name,
          authorRole: users.role,
          orderId: comments.orderId,
        })
        .from(comments)
        .leftJoin(users, eq(comments.authorId, users.id))
        .where(eq(comments.projectId, projectId))
        .orderBy(comments.createdAt);

      return c.json({ data: projectComments }, 200);
    }
  )
  .post(
    "/comments/project/:projectId",
    zValidator("param", z.object({ projectId: z.string() })),
    zValidator(
      "json",
      z.object({
        content: z.string().min(1),
        canvasTarget: z.string().optional(), // JSON string representing pin coordinates or target object
        orderId: z.string().optional(),
      })
    ),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const { projectId } = c.req.valid("param");
      const { content, canvasTarget, orderId } = c.req.valid("json");

      let resolvedOrderId = orderId || null;
      if (!resolvedOrderId) {
        const [latestOrder] = await db.select().from(orders).where(eq(orders.projectId, projectId)).orderBy(desc(orders.createdAt));
        if (latestOrder) resolvedOrderId = latestOrder.id;
      }

      const [newComment] = await db
        .insert(comments)
        .values({
          projectId,
          orderId: resolvedOrderId,
          authorId: auth.token.id,
          content,
          canvasTarget: canvasTarget || null,
        })
        .returning();

      return c.json({ data: newComment }, 200);
    }
  );

export default app;
