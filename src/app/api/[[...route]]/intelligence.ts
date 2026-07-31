import { z } from "zod";
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { requireAuth } from "@/lib/middleware/auth-middleware";
import { BrandVoiceEngine } from "@/core/intelligence/content-engine";
import { AssetRuntime } from "@/core/intelligence/asset-runtime";
import { ComponentRegistry } from "@/core/intelligence/component-registry";

const registry = new ComponentRegistry();

const app = new Hono()
  /**
   * POST /api/intelligence/analyze-content
   * Analyzes text readability, grade level, formality, and verifies brand voice compliance.
   */
  .post(
    "/analyze-content",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        text: z.string(),
        toneProfile: z
          .object({
            tone: z.string().optional(),
            forbiddenPhrases: z.array(z.string()).optional(),
            formalityMin: z.number().optional(),
          })
          .optional(),
      })
    ),
    async (c) => {
      const { text, toneProfile } = c.req.valid("json");

      try {
        const metrics = BrandVoiceEngine.calculateReadability(text);
        const issues = toneProfile
          ? BrandVoiceEngine.validateContent(text, {
              tone: toneProfile.tone || "professional",
              forbiddenPhrases: toneProfile.forbiddenPhrases || [],
              formalityMin: toneProfile.formalityMin || 0.4,
            })
          : [];

        return c.json({
          data: {
            metrics,
            issues,
            isCompliant: issues.length === 0,
          },
        });
      } catch (err: any) {
        return c.json({ error: err?.message || "Content analysis failed" }, 500);
      }
    }
  )
  /**
   * POST /api/intelligence/smart-crop
   * Calculates subject focal points and responsive crop bounds.
   */
  .post(
    "/smart-crop",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        width: z.number().positive(),
        height: z.number().positive(),
        categoryHint: z.enum(["PORTRAIT", "HERO", "PRODUCT", "LANDSCAPE"]).optional(),
        targetAspectWidth: z.number().positive(),
        targetAspectHeight: z.number().positive(),
      })
    ),
    async (c) => {
      const { width, height, categoryHint, targetAspectWidth, targetAspectHeight } = c.req.valid("json");

      try {
        const focalPoint = AssetRuntime.detectFocalPoint(width, height, categoryHint);
        const cropBounds = AssetRuntime.calculateResponsiveCrop(
          {
            id: "asset-temp",
            name: "temp",
            mimeType: "image/jpeg",
            fileSizeBytes: 0,
            originalUrl: "",
            licenseType: "FREE_USE",
            dimensions: { width, height },
            focalPoint,
            tags: [],
          },
          targetAspectWidth,
          targetAspectHeight
        );

        return c.json({
          data: {
            focalPoint,
            cropBounds,
          },
        });
      } catch (err: any) {
        return c.json({ error: err?.message || "Smart crop calculation failed" }, 500);
      }
    }
  )
  /**
   * POST /api/intelligence/recommend-components
   * Ranks UI components matching prompt intent and target category.
   */
  .post(
    "/recommend-components",
    requireAuth(),
    zValidator(
      "json",
      z.object({
        prompt: z.string(),
        category: z.string().optional(),
      })
    ),
    async (c) => {
      const { prompt, category } = c.req.valid("json");

      try {
        const recommendations = registry.recommendComponentsByPrompt(prompt, category);
        return c.json({ data: recommendations });
      } catch (err: any) {
        return c.json({ error: err?.message || "Component recommendation failed" }, 500);
      }
    }
  );

export default app;
