import { z } from "zod";
import { Hono } from "hono";
import { eq, asc } from "drizzle-orm";
import { zValidator } from "@hono/zod-validator";

import { db } from "@/db/drizzle";
import { 
  designCategories, 
  wizardSteps, 
  wizardQuestions, 
  questionOptions 
} from "@/db/schema";
import { requireAuth } from "@/lib/middleware/auth-middleware";

const app = new Hono()
  /**
   * GET /api/wizards/categories/:categoryId
   * Fetches dynamic wizard steps, questions, and options for a category.
   * Falls back to parsing legacy wizardSchema or default steps if relational tables are empty.
   */
  .get(
    "/categories/:categoryId",
    async (c) => {
      const categoryId = c.req.param("categoryId") || "";

      // Look up category by ID or slug
      const [category] = await db
        .select()
        .from(designCategories)
        .where(eq(designCategories.id, categoryId));

      let targetCategory = category;
      if (!targetCategory) {
        const [bySlug] = await db
          .select()
          .from(designCategories)
          .where(eq(designCategories.slug, categoryId));
        targetCategory = bySlug;
      }

      if (!targetCategory) {
        return c.json({ error: "Design category not found" }, 404);
      }

      // Fetch relational wizard steps for this category
      const steps = await db
        .select()
        .from(wizardSteps)
        .where(eq(wizardSteps.categoryId, targetCategory.id))
        .orderBy(asc(wizardSteps.sortOrder));

      const enrichedSteps = [];

      for (const step of steps) {
        const questions = await db
          .select()
          .from(wizardQuestions)
          .where(eq(wizardQuestions.stepId, step.id))
          .orderBy(asc(wizardQuestions.sortOrder));

        const enrichedQuestions = [];
        for (const q of questions) {
          const options = await db
            .select()
            .from(questionOptions)
            .where(eq(questionOptions.questionId, q.id))
            .orderBy(asc(questionOptions.sortOrder));

          enrichedQuestions.push({
            ...q,
            options: options.map((o) => ({
              id: o.id,
              label: o.label,
              value: o.value,
              sortOrder: o.sortOrder,
            })),
          });
        }

        enrichedSteps.push({
          ...step,
          questions: enrichedQuestions,
        });
      }

      // If relational steps exist, return them
      if (enrichedSteps.length > 0) {
        return c.json({
          data: {
            category: targetCategory,
            steps: enrichedSteps,
            isRelational: true,
          },
        });
      }

      // Otherwise, parse legacy wizardSchema or provide default adaptive steps
      let fallbackQuestions: any[] = [];
      try {
        if (targetCategory.wizardSchema) {
          const parsed = typeof targetCategory.wizardSchema === "string"
            ? JSON.parse(targetCategory.wizardSchema)
            : targetCategory.wizardSchema;
          fallbackQuestions = parsed.questions || [];
        }
      } catch (e) {
        console.error("Failed to parse wizardSchema fallback:", e);
      }

      // Group fallback questions into standard 4-step structure
      const defaultSteps = [
        {
          id: `step-1-${targetCategory.id}`,
          categoryId: targetCategory.id,
          title: "Step 1: Brand & Identity",
          description: "Establish foundational brand naming and demographic goals",
          sortOrder: 1,
          questions: fallbackQuestions
            .filter((q) => ["brandName", "audience", "headline"].includes(q.id || q.variableKey))
            .map((q, idx) => ({
              id: q.id || `q-brand-${idx}`,
              stepId: `step-1-${targetCategory.id}`,
              variableKey: q.id || q.variableKey || `brand_${idx}`,
              label: q.label || "Brand Question",
              questionType: q.type || "text",
              required: q.required !== false,
              placeholder: q.placeholder || "",
              defaultValue: "",
              sortOrder: idx + 1,
              options: Array.isArray(q.options)
                ? q.options.map((opt: string, i: number) => ({ id: `opt-${i}`, label: opt, value: opt, sortOrder: i + 1 }))
                : [],
            })),
        },
        {
          id: `step-2-${targetCategory.id}`,
          categoryId: targetCategory.id,
          title: "Step 2: Style & Color Tokens",
          description: "Configure visual mood, color scheme, and typography preference",
          sortOrder: 2,
          questions: fallbackQuestions
            .filter((q) => ["style", "primaryColor", "secondaryColor", "mood"].includes(q.id || q.variableKey))
            .map((q, idx) => ({
              id: q.id || `q-style-${idx}`,
              stepId: `step-2-${targetCategory.id}`,
              variableKey: q.id || q.variableKey || `style_${idx}`,
              label: q.label || "Style Preference",
              questionType: q.type || "select",
              required: q.required !== false,
              placeholder: q.placeholder || "",
              defaultValue: "",
              sortOrder: idx + 1,
              options: Array.isArray(q.options)
                ? q.options.map((opt: string, i: number) => ({ id: `opt-${i}`, label: opt, value: opt, sortOrder: i + 1 }))
                : [],
            })),
        },
        {
          id: `step-3-${targetCategory.id}`,
          categoryId: targetCategory.id,
          title: "Step 3: Reference & Logo Upload",
          description: "Provide inspiration references or existing brand assets",
          sortOrder: 3,
          questions: fallbackQuestions
            .filter((q) => ["referenceUrl", "logoUpload", "inspiration"].includes(q.id || q.variableKey))
            .map((q, idx) => ({
              id: q.id || `q-asset-${idx}`,
              stepId: `step-3-${targetCategory.id}`,
              variableKey: q.id || q.variableKey || `asset_${idx}`,
              label: q.label || "Asset Upload / Reference",
              questionType: q.type || "text",
              required: q.required !== false,
              placeholder: q.placeholder || "",
              defaultValue: "",
              sortOrder: idx + 1,
              options: [],
            })),
        },
        {
          id: `step-4-${targetCategory.id}`,
          categoryId: targetCategory.id,
          title: "Step 4: Copy, Tone & Viewport",
          description: "Select tone of voice and target device viewports",
          sortOrder: 4,
          questions: fallbackQuestions
            .filter((q) => ["tone", "viewport", "features", "ctaText"].includes(q.id || q.variableKey))
            .map((q, idx) => ({
              id: q.id || `q-copy-${idx}`,
              stepId: `step-4-${targetCategory.id}`,
              variableKey: q.id || q.variableKey || `copy_${idx}`,
              label: q.label || "Copy & Tone",
              questionType: q.type || "select",
              required: q.required !== false,
              placeholder: q.placeholder || "",
              defaultValue: "",
              sortOrder: idx + 1,
              options: Array.isArray(q.options)
                ? q.options.map((opt: string, i: number) => ({ id: `opt-${i}`, label: opt, value: opt, sortOrder: i + 1 }))
                : [],
            })),
        },
      ];

      // Ensure every step has questions or attach remaining unmapped fallback questions to step 1
      const mappedKeys = new Set(defaultSteps.flatMap((s) => s.questions.map((q) => q.variableKey)));
      const unmapped = fallbackQuestions.filter((q) => !mappedKeys.has(q.id || q.variableKey));
      if (unmapped.length > 0) {
        defaultSteps[0].questions.push(
          ...unmapped.map((q, idx) => ({
            id: q.id || `q-unmapped-${idx}`,
            stepId: defaultSteps[0].id,
            variableKey: q.id || q.variableKey || `unmapped_${idx}`,
            label: q.label || "General Requirement",
            questionType: q.type || "text",
            required: q.required !== false,
            placeholder: q.placeholder || "",
            defaultValue: "",
            sortOrder: defaultSteps[0].questions.length + idx + 1,
            options: Array.isArray(q.options)
              ? q.options.map((opt: string, i: number) => ({ id: `opt-${i}`, label: opt, value: opt, sortOrder: i + 1 }))
              : [],
          }))
        );
      }

      return c.json({
        data: {
          category: targetCategory,
          steps: defaultSteps,
          isRelational: false,
        },
      });
    }
  )
  /**
   * POST /api/wizards/categories/:categoryId/steps
   * Admin/Owner endpoint to create a new relational wizard step for a category.
   */
  .post(
    "/categories/:categoryId/steps",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        title: z.string().min(1, "Title is required"),
        description: z.string().optional(),
        sortOrder: z.number().int().optional().default(1),
      })
    ),
    async (c) => {
      const categoryId = c.req.param("categoryId") || "";
      const { title, description, sortOrder } = c.req.valid("json");

      const [step] = await db
        .insert(wizardSteps)
        .values({
          categoryId,
          title,
          description: description || null,
          sortOrder,
        })
        .returning();

      return c.json({ data: step }, 201);
    }
  )
  /**
   * POST /api/wizards/steps/:stepId/questions
   * Admin/Owner endpoint to add a question to a wizard step.
   */
  .post(
    "/steps/:stepId/questions",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        variableKey: z.string().min(1, "Variable key is required"),
        label: z.string().min(1, "Label is required"),
        questionType: z.enum(["text", "textarea", "select", "multiselect", "boolean"]),
        required: z.boolean().optional().default(true),
        placeholder: z.string().optional(),
        defaultValue: z.string().optional(),
        conditionalLogicJson: z.string().optional(),
        sortOrder: z.number().int().optional().default(1),
      })
    ),
    async (c) => {
      const stepId = c.req.param("stepId") || "";
      const payload = c.req.valid("json");

      const [question] = await db
        .insert(wizardQuestions)
        .values({
          stepId,
          variableKey: payload.variableKey,
          label: payload.label,
          questionType: payload.questionType,
          required: payload.required,
          placeholder: payload.placeholder || null,
          defaultValue: payload.defaultValue || null,
          conditionalLogicJson: payload.conditionalLogicJson || null,
          sortOrder: payload.sortOrder,
        })
        .returning();

      return c.json({ data: question }, 201);
    }
  )
  /**
   * POST /api/wizards/questions/:questionId/options
   * Admin/Owner endpoint to add an option to a select/multiselect question.
   */
  .post(
    "/questions/:questionId/options",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        label: z.string().min(1, "Label is required"),
        value: z.string().min(1, "Value is required"),
        sortOrder: z.number().int().optional().default(1),
      })
    ),
    async (c) => {
      const questionId = c.req.param("questionId") || "";
      const { label, value, sortOrder } = c.req.valid("json");

      const [option] = await db
        .insert(questionOptions)
        .values({
          questionId,
          label,
          value,
          sortOrder,
        })
        .returning();

      return c.json({ data: option }, 201);
    }
  )
  /**
   * DELETE /api/wizards/steps/:stepId
   */
  .delete(
    "/steps/:stepId",
    requireAuth(),
    async (c) => {
      const stepId = c.req.param("stepId") || "";
      await db.delete(wizardSteps).where(eq(wizardSteps.id, stepId));
      return c.json({ success: true, id: stepId });
    }
  )
  /**
   * DELETE /api/wizards/questions/:questionId
   */
  .delete(
    "/questions/:questionId",
    requireAuth(),
    async (c) => {
      const questionId = c.req.param("questionId") || "";
      await db.delete(wizardQuestions).where(eq(wizardQuestions.id, questionId));
      return c.json({ success: true, id: questionId });
    }
  );

export default app;
