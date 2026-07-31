import { eq, asc } from "drizzle-orm";
import { db } from "@/db/drizzle";
import { componentDefinitions } from "@/db/schema";

export interface ComponentDefinitionDTO {
  id: string;
  name: string;
  category: string;
  defaultSemanticJson: Record<string, any>;
  editablePropertiesSchema: Record<string, any>;
  previewImageUrl: string | null;
  isActive: boolean;
}

export class ComponentLibraryEngine {
  /**
   * Returns all active component definitions, optionally filtered by category (`HERO`, `NAVBAR`, `PRICING`, etc.).
   * If the table is empty, automatically seeds standard enterprise component definitions.
   */
  static async getDefinitions(category?: string): Promise<ComponentDefinitionDTO[]> {
    let raw = category
      ? await db
          .select()
          .from(componentDefinitions)
          .where(eq(componentDefinitions.category, category.toUpperCase()))
      : await db
          .select()
          .from(componentDefinitions)
          .orderBy(asc(componentDefinitions.category), asc(componentDefinitions.name));

    if (raw.length === 0) {
      await this.seedDefaultComponents();
      raw = category
        ? await db
            .select()
            .from(componentDefinitions)
            .where(eq(componentDefinitions.category, category.toUpperCase()))
        : await db
            .select()
            .from(componentDefinitions)
            .orderBy(asc(componentDefinitions.category), asc(componentDefinitions.name));
    }

    return raw.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      defaultSemanticJson: (() => {
        try { return JSON.parse(item.defaultSemanticJson); } catch { return {}; }
      })(),
      editablePropertiesSchema: (() => {
        try { return JSON.parse(item.editablePropertiesSchema); } catch { return {}; }
      })(),
      previewImageUrl: item.previewImageUrl || null,
      isActive: item.isActive,
    }));
  }

  /**
   * Fetches a specific component definition by ID.
   */
  static async getDefinitionById(id: string): Promise<ComponentDefinitionDTO | null> {
    const [item] = await db.select().from(componentDefinitions).where(eq(componentDefinitions.id, id));
    if (!item) return null;

    return {
      id: item.id,
      name: item.name,
      category: item.category,
      defaultSemanticJson: (() => {
        try { return JSON.parse(item.defaultSemanticJson); } catch { return {}; }
      })(),
      editablePropertiesSchema: (() => {
        try { return JSON.parse(item.editablePropertiesSchema); } catch { return {}; }
      })(),
      previewImageUrl: item.previewImageUrl || null,
      isActive: item.isActive,
    };
  }

  /**
   * Seeds default enterprise component definitions into `componentDefinitions`.
   */
  static async seedDefaultComponents(): Promise<void> {
    const defaults = [
      {
        name: "Enterprise Hero Split Section",
        category: "HERO",
        defaultSemanticJson: JSON.stringify({
          type: "SECTION",
          layout: "flex",
          direction: "row",
          padding: "64px 32px",
          backgroundColor: "$color.background",
          children: [
            {
              type: "CONTAINER",
              flex: 1,
              direction: "column",
              gap: "24px",
              children: [
                { type: "TEXT", text: "Transform Your Workflow with Enterprise AI", fontSize: 48, fontFamily: "$typography.heading", fontWeight: 700, color: "$color.text" },
                { type: "TEXT", text: "Automate design, scale your brand tokens, and deploy faster with multi-agent orchestration.", fontSize: 18, fontFamily: "$typography.body", color: "#64748b" },
                { type: "BUTTON", text: "Get Started Free", backgroundColor: "$color.primary", color: "#ffffff", padding: "16px 32px", radius: "$radius.md" },
              ],
            },
            {
              type: "IMAGE",
              flex: 1,
              src: "/placeholders/hero-dashboard.png",
              borderRadius: "$radius.lg",
            },
          ],
        }),
        editablePropertiesSchema: JSON.stringify({
          headline: { type: "string", label: "Headline Text", default: "Transform Your Workflow with Enterprise AI" },
          subheadline: { type: "string", label: "Subheadline Text" },
          ctaLabel: { type: "string", label: "CTA Button Label", default: "Get Started Free" },
        }),
      },
      {
        name: "Interactive Brand Navigation Bar",
        category: "NAVBAR",
        defaultSemanticJson: JSON.stringify({
          type: "SECTION",
          layout: "flex",
          direction: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "20px 40px",
          backgroundColor: "$color.background",
          borderBottom: "1px solid #e2e8f0",
          children: [
            { type: "TEXT", text: "Tig Design", fontSize: 24, fontFamily: "$typography.heading", fontWeight: 800, color: "$color.primary" },
            {
              type: "CONTAINER",
              layout: "flex",
              direction: "row",
              gap: "32px",
              children: [
                { type: "TEXT", text: "Features", fontSize: 16, fontFamily: "$typography.body", color: "$color.text" },
                { type: "TEXT", text: "Solutions", fontSize: 16, fontFamily: "$typography.body", color: "$color.text" },
                { type: "TEXT", text: "Pricing", fontSize: 16, fontFamily: "$typography.body", color: "$color.text" },
              ],
            },
            { type: "BUTTON", text: "Launch App", backgroundColor: "$color.primary", color: "#ffffff", padding: "10px 20px", radius: "$radius.full" },
          ],
        }),
        editablePropertiesSchema: JSON.stringify({
          brandText: { type: "string", label: "Brand Name", default: "Tig Design" },
          buttonText: { type: "string", label: "Button Text", default: "Launch App" },
        }),
      },
      {
        name: "Enterprise 3-Tier Pricing Grid",
        category: "PRICING",
        defaultSemanticJson: JSON.stringify({
          type: "SECTION",
          layout: "flex",
          direction: "column",
          alignItems: "center",
          padding: "80px 32px",
          backgroundColor: "$color.background",
          gap: "48px",
          children: [
            { type: "TEXT", text: "Transparent, Predictable Pricing", fontSize: 40, fontFamily: "$typography.heading", fontWeight: 700, color: "$color.text" },
            {
              type: "CONTAINER",
              layout: "flex",
              direction: "row",
              gap: "32px",
              children: [
                { type: "CONTAINER", border: "1px solid #e2e8f0", padding: "32px", radius: "$radius.lg", children: [{ type: "TEXT", text: "Starter", fontSize: 24 }, { type: "TEXT", text: "$29/mo", fontSize: 36 }] },
                { type: "CONTAINER", border: "2px solid $color.primary", padding: "32px", radius: "$radius.lg", children: [{ type: "TEXT", text: "Pro AI", fontSize: 24, color: "$color.primary" }, { type: "TEXT", text: "$99/mo", fontSize: 36 }] },
                { type: "CONTAINER", border: "1px solid #e2e8f0", padding: "32px", radius: "$radius.lg", children: [{ type: "TEXT", text: "Enterprise", fontSize: 24 }, { type: "TEXT", text: "Custom", fontSize: 36 }] },
              ],
            },
          ],
        }),
        editablePropertiesSchema: JSON.stringify({
          sectionTitle: { type: "string", label: "Title", default: "Transparent, Predictable Pricing" },
        }),
      },
      {
        name: "Customer Testimonial Grid",
        category: "TESTIMONIAL",
        defaultSemanticJson: JSON.stringify({
          type: "SECTION",
          layout: "flex",
          direction: "column",
          padding: "64px 32px",
          backgroundColor: "#f8fafc",
          gap: "32px",
          children: [
            { type: "TEXT", text: "Loved by Over 10,000 Product Teams", fontSize: 36, fontFamily: "$typography.heading", fontWeight: 700, color: "$color.text" },
            {
              type: "CONTAINER",
              layout: "flex",
              direction: "row",
              gap: "24px",
              children: [
                { type: "CONTAINER", backgroundColor: "#ffffff", padding: "24px", radius: "$radius.md", children: [{ type: "TEXT", text: "\"Tig Design cut our prototyping time by 80%. Multi-agent generation is incredible.\"" }] },
                { type: "CONTAINER", backgroundColor: "#ffffff", padding: "24px", radius: "$radius.md", children: [{ type: "TEXT", text: "\"WCAG AA compliance right out of the box. Absolutely essential for our enterprise.\"" }] },
              ],
            },
          ],
        }),
        editablePropertiesSchema: JSON.stringify({
          heading: { type: "string", label: "Heading" },
        }),
      },
      {
        name: "SaaS Footer with Newsletter CTA",
        category: "FOOTER",
        defaultSemanticJson: JSON.stringify({
          type: "SECTION",
          layout: "flex",
          direction: "column",
          padding: "64px 40px 32px",
          backgroundColor: "$color.secondary",
          color: "#ffffff",
          gap: "40px",
          children: [
            {
              type: "CONTAINER",
              layout: "flex",
              direction: "row",
              justifyContent: "space-between",
              children: [
                { type: "TEXT", text: "Tig Design OS © 2026", fontSize: 20, fontFamily: "$typography.heading", color: "#ffffff" },
                { type: "TEXT", text: "Privacy Policy • Terms of Service • Security SOC2", fontSize: 14, color: "#94a3b8" },
              ],
            },
          ],
        }),
        editablePropertiesSchema: JSON.stringify({
          copyright: { type: "string", label: "Copyright", default: "Tig Design OS © 2026" },
        }),
      },
    ];

    for (const item of defaults) {
      await db.insert(componentDefinitions).values({
        name: item.name,
        category: item.category,
        defaultSemanticJson: item.defaultSemanticJson,
        editablePropertiesSchema: item.editablePropertiesSchema,
        isActive: true,
      });
    }
  }
}
