import { fabric } from "fabric";
import { THEME_PALETTES, TYPOGRAPHY_TOKENS, RADIUS_TOKENS, SPACING_TOKENS } from "../design-system/tokens";

export interface ComponentSlotData {
  badge?: string;
  headline?: string;
  subheadline?: string;
  primaryCta?: string;
  secondaryCta?: string;
  authorName?: string;
  authorRole?: string;
  quote?: string;
  price?: string;
  items?: Array<{ title: string; desc: string }>;
}

export interface RenderComponentParams {
  variant?: string;
  themeId?: string;
  startX?: number;
  startY?: number;
  data: ComponentSlotData;
}

export class ComponentVariantRegistry {
  /**
   * Render Master Penpot-Grade Artboard Container (1160x2200px)
   */
  public static renderArtboardFrame(startX = 100, startY = 100, titleText = "Spatial Landing Page Artboard"): fabric.Object[] {
    const objects: fabric.Object[] = [];

    // Outer Artboard Card
    const artboard = new fabric.Rect({
      left: startX,
      top: startY,
      width: 1160,
      height: 2200,
      fill: "#090d16",
      rx: 24,
      ry: 24,
      stroke: "#1e293b",
      strokeWidth: 2,
    });

    // Artboard Label Badge
    const badge = new fabric.Rect({
      left: startX + 30,
      top: startY + 20,
      width: 260,
      height: 32,
      fill: "#0f172a",
      rx: 16,
      ry: 16,
      stroke: "#334155",
      strokeWidth: 1,
    });
    const label = new fabric.Textbox(`📱 ${titleText}`, {
      left: startX + 46,
      top: startY + 27,
      fontSize: 12,
      fontWeight: 700,
      fill: "#94a3b8",
    });

    objects.push(artboard, badge, label);
    return objects;
  }

  /**
   * Render Hero Patterns (Hero Bento Split vs Centered Glow vs Minimal Glass)
   */
  public static renderHero(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250, themeId = "dark-slate", variant = "hero-bento-split", data } = params;
    const theme = THEME_PALETTES[themeId] || THEME_PALETTES["dark-slate"];
    const objects: fabric.Object[] = [];

    const width = 960;
    const height = 480;
    const badgeText = data.badge || "✨ AI SPATIAL CANVAS ENGINE";
    const headlineText = data.headline || "Build Production UI 10x Faster with AI";
    const subheadlineText = data.subheadline || "Drag-and-drop spatial canvas engine with AI co-pilots, live code handoff, and multi-resolution vector exports.";
    const primaryCta = data.primaryCta || "🚀 Start Building Free";
    const secondaryCta = data.secondaryCta || "📖 View Docs";

    // Container Card
    const container = new fabric.Rect({
      left: startX,
      top: startY,
      width,
      height,
      fill: "#0f172a",
      rx: RADIUS_TOKENS.xl,
      ry: RADIUS_TOKENS.xl,
      stroke: "#1e293b",
      strokeWidth: 2,
    });
    objects.push(container);

    if (variant === "hero-bento-split" || true) {
      // Left Content Column (Width: 500)
      const badgeBox = new fabric.Rect({
        left: startX + SPACING_TOKENS.sp48,
        top: startY + SPACING_TOKENS.sp32,
        width: 220,
        height: 34,
        fill: "#1e293b",
        rx: RADIUS_TOKENS.full,
        ry: RADIUS_TOKENS.full,
        stroke: "#3b82f6",
        strokeWidth: 1,
      });
      const badgeLabel = new fabric.Textbox(badgeText, {
        left: startX + SPACING_TOKENS.sp48 + 14,
        top: startY + SPACING_TOKENS.sp32 + 8,
        fontSize: 11,
        fontWeight: 700,
        fill: "#60a5fa",
      });
      objects.push(badgeBox, badgeLabel);

      const headline = new fabric.Textbox(headlineText, {
        left: startX + SPACING_TOKENS.sp48,
        top: startY + 80,
        width: 440,
        fontSize: 36,
        fontWeight: 800,
        fill: "#ffffff",
      });
      const subheadline = new fabric.Textbox(subheadlineText, {
        left: startX + SPACING_TOKENS.sp48,
        top: startY + 225,
        width: 440,
        fontSize: 15,
        fill: "#94a3b8",
      });
      objects.push(headline, subheadline);

      // Buttons
      const ctaY = startY + 350;
      const primaryBtn = new fabric.Rect({
        left: startX + SPACING_TOKENS.sp48,
        top: ctaY,
        width: 200,
        height: 48,
        fill: "#2563eb",
        rx: RADIUS_TOKENS.md,
        ry: RADIUS_TOKENS.md,
      });
      const primaryBtnText = new fabric.Textbox(primaryCta, {
        left: startX + SPACING_TOKENS.sp48 + 20,
        top: ctaY + 14,
        fontSize: 15,
        fontWeight: 700,
        fill: "#ffffff",
      });
      const secBtn = new fabric.Rect({
        left: startX + SPACING_TOKENS.sp48 + 215,
        top: ctaY,
        width: 140,
        height: 48,
        fill: "#1e293b",
        rx: RADIUS_TOKENS.md,
        ry: RADIUS_TOKENS.md,
        stroke: "#334155",
        strokeWidth: 1,
      });
      const secBtnText = new fabric.Textbox(secondaryCta, {
        left: startX + SPACING_TOKENS.sp48 + 240,
        top: ctaY + 14,
        fontSize: 15,
        fontWeight: 600,
        fill: "#f8fafc",
      });
      objects.push(primaryBtn, primaryBtnText, secBtn, secBtnText);

      // Right Column: Floating App Preview Card Mockup
      const mockX = startX + 520;
      const mockY = startY + 40;
      const mockCard = new fabric.Rect({
        left: mockX,
        top: mockY,
        width: 390,
        height: 400,
        fill: "#040914",
        rx: RADIUS_TOKENS.lg,
        ry: RADIUS_TOKENS.lg,
        stroke: "#3b82f6",
        strokeWidth: 2,
      });
      // Header dots
      const dot1 = new fabric.Rect({ left: mockX + 16, top: mockY + 16, width: 10, height: 10, fill: "#ef4444", rx: 5, ry: 5 });
      const dot2 = new fabric.Rect({ left: mockX + 32, top: mockY + 16, width: 10, height: 10, fill: "#f59e0b", rx: 5, ry: 5 });
      const dot3 = new fabric.Rect({ left: mockX + 48, top: mockY + 16, width: 10, height: 10, fill: "#10b981", rx: 5, ry: 5 });
      const mockText = new fabric.Textbox("TigDesign Canvas Workspace", { left: mockX + 70, top: mockY + 13, fontSize: 11, fill: "#64748b" });
      
      // Mock UI Inner Cards
      const innerCard1 = new fabric.Rect({ left: mockX + 20, top: mockY + 45, width: 350, height: 150, fill: "#0f172a", rx: 10, ry: 10 });
      const innerCard2 = new fabric.Rect({ left: mockX + 20, top: mockY + 210, width: 165, height: 165, fill: "#0f172a", rx: 10, ry: 10 });
      const innerCard3 = new fabric.Rect({ left: mockX + 205, top: mockY + 210, width: 165, height: 165, fill: "#1e293b", rx: 10, ry: 10 });

      objects.push(mockCard, dot1, dot2, dot3, mockText, innerCard1, innerCard2, innerCard3);
    }

    return objects;
  }

  /**
   * Render Feature Grid Patterns (4-Card Bento Grid)
   */
  public static renderFeatureGrid(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250, data } = params;
    const objects: fabric.Object[] = [];

    const outerBox = new fabric.Rect({
      left: startX,
      top: startY,
      width: 960,
      height: 440,
      fill: "#0f172a",
      rx: RADIUS_TOKENS.xl,
      ry: RADIUS_TOKENS.xl,
      stroke: "#1e293b",
      strokeWidth: 1,
    });
    const sectionTitle = new fabric.Textbox(data.headline || "Engineered for Speed & Precision", {
      left: startX + 40,
      top: startY + 30,
      fontSize: 30,
      fontWeight: 800,
      fill: "#ffffff",
    });
    objects.push(outerBox, sectionTitle);

    // 1 Large Bento Card on Left (Width: 420, Height: 310)
    const bigCard = new fabric.Rect({
      left: startX + 40,
      top: startY + 90,
      width: 420,
      height: 310,
      fill: "#1e293b",
      rx: RADIUS_TOKENS.lg,
      ry: RADIUS_TOKENS.lg,
      stroke: "#3b82f6",
      strokeWidth: 2,
    });
    const bigTitle = new fabric.Textbox("⚡ Instant AI Gateway Routing", {
      left: startX + 65,
      top: startY + 120,
      width: 370,
      fontSize: 22,
      fontWeight: 800,
      fill: "#60a5fa",
    });
    const bigDesc = new fabric.Textbox("Sub-millisecond model routing across NVIDIA NIM Qwen QwQ, Groq Kimi K2, and GitHub Models APIs with zero latency bottlenecks.", {
      left: startX + 65,
      top: startY + 165,
      width: 370,
      fontSize: 15,
      fill: "#94a3b8",
    });
    const bigCta = new fabric.Rect({ left: startX + 65, top: startY + 325, width: 150, height: 38, fill: "#2563eb", rx: 8, ry: 8 });
    const bigCtaText = new fabric.Textbox("Explore Gateway →", { left: startX + 80, top: startY + 335, fontSize: 12, fontWeight: 700, fill: "#ffffff" });

    objects.push(bigCard, bigTitle, bigDesc, bigCta, bigCtaText);

    // 3 Smaller Bento Cards on Right
    const rightItems = [
      { title: "🔒 Enterprise WCAG 2.2", desc: "Automated color contrast auditing." },
      { title: "🎨 Design Token Engine", desc: "Sync typography & color palettes." },
      { title: "⚡ Live Code Handoff", desc: "Export React, Vue 3 & Tailwind." },
    ];

    rightItems.forEach((item, idx) => {
      const cardY = startY + 90 + idx * 105;
      const card = new fabric.Rect({
        left: startX + 480,
        top: cardY,
        width: 440,
        height: 95,
        fill: "#1e293b",
        rx: RADIUS_TOKENS.md,
        ry: RADIUS_TOKENS.md,
        stroke: "#334155",
        strokeWidth: 1,
      });
      const cardTitle = new fabric.Textbox(item.title, {
        left: startX + 500,
        top: cardY + 18,
        width: 400,
        fontSize: 16,
        fontWeight: 700,
        fill: "#ffffff",
      });
      const cardDesc = new fabric.Textbox(item.desc, {
        left: startX + 500,
        top: cardY + 48,
        width: 400,
        fontSize: 13,
        fill: "#94a3b8",
      });
      objects.push(card, cardTitle, cardDesc);
    });

    return objects;
  }

  /**
   * Render Pricing Patterns (3-Tier Comparison)
   */
  public static renderPricing(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250 } = params;
    const objects: fabric.Object[] = [];

    const plans = [
      { name: "Starter", price: "$0", desc: "Free forever for solos", popular: false, cta: "Current Plan" },
      { name: "Pro Architect", price: "$29", desc: "Unlimited AI engine & 4K", popular: true, cta: "Upgrade to Pro →" },
      { name: "Enterprise", price: "$99", desc: "Dedicated SLA & models", popular: false, cta: "Contact Sales" },
    ];

    plans.forEach((plan, idx) => {
      const cardX = startX + idx * 315;
      const card = new fabric.Rect({
        left: cardX,
        top: startY,
        width: 295,
        height: 500,
        fill: "#0f172a",
        rx: RADIUS_TOKENS.lg,
        ry: RADIUS_TOKENS.lg,
        stroke: plan.popular ? "#3b82f6" : "#1e293b",
        strokeWidth: plan.popular ? 3 : 1,
      });
      objects.push(card);

      if (plan.popular) {
        const popBadge = new fabric.Rect({ left: cardX + 75, top: startY + 20, width: 145, height: 28, fill: "#2563eb", rx: 14, ry: 14 });
        const popText = new fabric.Textbox("🔥 MOST POPULAR", { left: cardX + 90, top: startY + 26, fontSize: 11, fontWeight: 800, fill: "#ffffff" });
        objects.push(popBadge, popText);
      }

      const title = new fabric.Textbox(plan.name, { left: cardX + 30, top: startY + 65, fontSize: 20, fontWeight: 800, fill: plan.popular ? "#60a5fa" : "#ffffff" });
      const price = new fabric.Textbox(plan.price, { left: cardX + 30, top: startY + 100, fontSize: 42, fontWeight: 900, fill: "#ffffff" });
      const period = new fabric.Textbox("/ month", { left: cardX + 130, top: startY + 120, fontSize: 13, fill: "#64748b" });
      const divider = new fabric.Rect({ left: cardX + 30, top: startY + 165, width: 235, height: 1, fill: "#1e293b" });
      
      const list = new fabric.Textbox(
        "✓ Unlimited Canvases\n✓ Tier 1 AI Gateway\n✓ 4K Vector Export\n✓ Live Co-Design Sync",
        { left: cardX + 30, top: startY + 185, fontSize: 14, lineHeight: 1.8, fill: "#94a3b8" }
      );

      const btn = new fabric.Rect({ left: cardX + 30, top: startY + 420, width: 235, height: 48, fill: plan.popular ? "#2563eb" : "#1e293b", rx: 10, ry: 10 });
      const btnText = new fabric.Textbox(plan.cta, { left: cardX + 70, top: startY + 435, fontSize: 14, fontWeight: 700, fill: "#ffffff" });

      objects.push(title, price, period, divider, list, btn, btnText);
    });

    return objects;
  }

  /**
   * Render Testimonial Patterns (Masonry 3-Card Grid)
   */
  public static renderTestimonial(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250 } = params;
    const objects: fabric.Object[] = [];

    const reviews = [
      { name: "Sarah Chen", role: "VP of Design @ VibeTech", quote: "\"TigDesign transformed our workflow. We ship UI 10x faster with AI Auto Layout!\"" },
      { name: "Marcus Vance", role: "Lead Architect @ Apex", quote: "\"The live code handoff studio exports production React code instantly. Unbelievable tool!\"" },
      { name: "Elena Rostova", role: "Product Manager @ Nexa", quote: "\"Multi-resolution 4K export and Yjs live collaboration makes design reviews seamless.\"" },
    ];

    reviews.forEach((rev, idx) => {
      const cardX = startX + idx * 315;
      const card = new fabric.Rect({ left: cardX, top: startY, width: 295, height: 320, fill: "#0f172a", rx: RADIUS_TOKENS.lg, ry: RADIUS_TOKENS.lg, stroke: "#1e293b", strokeWidth: 1 });
      const stars = new fabric.Textbox("⭐⭐⭐⭐⭐ 5.0", { left: cardX + 25, top: startY + 25, fontSize: 13, fill: "#fbbf24" });
      const quote = new fabric.Textbox(rev.quote, { left: cardX + 25, top: startY + 60, width: 245, fontSize: 15, fontWeight: 500, fill: "#ffffff" });
      const avatar = new fabric.Rect({ left: cardX + 25, top: startY + 235, width: 42, height: 42, fill: "#2563eb", rx: 21, ry: 21 });
      const name = new fabric.Textbox(rev.name, { left: cardX + 80, top: startY + 238, fontSize: 15, fontWeight: 700, fill: "#ffffff" });
      const role = new fabric.Textbox(rev.role, { left: cardX + 80, top: startY + 260, fontSize: 12, fill: "#64748b" });
      objects.push(card, stars, quote, avatar, name, role);
    });

    return objects;
  }

  /**
   * Render CTA High-Impact Glass Banner
   */
  public static renderCta(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250, data } = params;
    const objects: fabric.Object[] = [];

    const banner = new fabric.Rect({
      left: startX,
      top: startY,
      width: 960,
      height: 280,
      fill: "#2563eb",
      rx: RADIUS_TOKENS.xl,
      ry: RADIUS_TOKENS.xl,
      stroke: "#3b82f6",
      strokeWidth: 2,
    });
    const title = new fabric.Textbox(data.headline || "Ready to Accelerate Your Spatial UI/UX?", {
      left: startX + 50,
      top: startY + 50,
      width: 860,
      fontSize: 34,
      fontWeight: 800,
      fill: "#ffffff",
    });
    const desc = new fabric.Textbox(data.subheadline || "Join thousands of designers & engineers building 10x faster with AI spatial canvas tools.", {
      left: startX + 50,
      top: startY + 120,
      width: 860,
      fontSize: 16,
      fill: "#e2e8f0",
    });

    const primaryBtn = new fabric.Rect({
      left: startX + 50,
      top: startY + 185,
      width: 210,
      height: 48,
      fill: "#ffffff",
      rx: RADIUS_TOKENS.md,
      ry: RADIUS_TOKENS.md,
    });
    const primaryBtnText = new fabric.Textbox(data.primaryCta || "🚀 Start Building Free", {
      left: startX + 70,
      top: startY + 200,
      fontSize: 15,
      fontWeight: 800,
      fill: "#2563eb",
    });

    objects.push(banner, title, desc, primaryBtn, primaryBtnText);
    return objects;
  }

  /**
   * Render Modern SaaS Navigation Bar
   */
  public static renderNavbar(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250 } = params;
    const objects: fabric.Object[] = [];

    const bar = new fabric.Rect({
      left: startX,
      top: startY,
      width: 960,
      height: 64,
      fill: "#0f172a",
      rx: RADIUS_TOKENS.lg,
      ry: RADIUS_TOKENS.lg,
      stroke: "#1e293b",
      strokeWidth: 1,
    });
    const logoBadge = new fabric.Rect({ left: startX + 24, top: startY + 16, width: 32, height: 32, fill: "#2563eb", rx: 8, ry: 8 });
    const logoText = new fabric.Textbox("TigDesign", { left: startX + 65, top: startY + 20, fontSize: 17, fontWeight: 800, fill: "#ffffff" });
    const navLinks = new fabric.Textbox("Products    Features    Pricing    Enterprise    Docs", { left: startX + 260, top: startY + 22, fontSize: 13, fill: "#94a3b8" });

    const cta = new fabric.Rect({ left: startX + 800, top: startY + 14, width: 136, height: 36, fill: "#2563eb", rx: 8, ry: 8 });
    const ctaText = new fabric.Textbox("Get Started", { left: startX + 830, top: startY + 23, fontSize: 13, fontWeight: 700, fill: "#ffffff" });

    objects.push(bar, logoBadge, logoText, navLinks, cta, ctaText);
    return objects;
  }

  /**
   * Render 4-Column Mega Footer
   */
  public static renderFooter(params: RenderComponentParams): fabric.Object[] {
    const { startX = 200, startY = 250 } = params;
    const objects: fabric.Object[] = [];

    const footer = new fabric.Rect({
      left: startX,
      top: startY,
      width: 960,
      height: 240,
      fill: "#0f172a",
      rx: RADIUS_TOKENS.xl,
      ry: RADIUS_TOKENS.xl,
      stroke: "#1e293b",
      strokeWidth: 1,
    });

    const col1 = new fabric.Textbox("TigDesign AI\n\nThe spatial canvas engine for modern product design teams.", { left: startX + 40, top: startY + 35, width: 220, fontSize: 13, lineHeight: 1.6, fill: "#64748b" });
    const col2 = new fabric.Textbox("PRODUCT\n\nAI Gateway\nAuto Layout\nCode Handoff\n Retain Token", { left: startX + 300, top: startY + 35, width: 160, fontSize: 13, lineHeight: 1.8, fill: "#94a3b8" });
    const col3 = new fabric.Textbox("RESOURCES\n\nDocumentation\nDesign System\nAPI Reference\nCommunity", { left: startX + 500, top: startY + 35, width: 160, fontSize: 13, lineHeight: 1.8, fill: "#94a3b8" });
    const col4 = new fabric.Textbox("COMPANY\n\nAbout Us\nCareers\nPrivacy Policy\nTerms of Service", { left: startX + 700, top: startY + 35, width: 160, fontSize: 13, lineHeight: 1.8, fill: "#94a3b8" });

    const copyright = new fabric.Textbox("© 2026 TigDesign AI, Inc. All rights reserved.", { left: startX + 40, top: startY + 195, fontSize: 12, fill: "#64748b" });

    objects.push(footer, col1, col2, col3, col4, copyright);
    return objects;
  }
}

/** Registry Map for dynamic component rendering. */
export const ComponentRegistry = new Map<string, (params: RenderComponentParams) => fabric.Object[]>();
export const registerComponent = (id: string, fn: (params: RenderComponentParams) => fabric.Object[]) => {
  ComponentRegistry.set(id, fn);
};
export const getRenderer = (id: string) => ComponentRegistry.get(id);

// Register built‑in renderers.
registerComponent("ARTBOARD", ({ startX = 100, startY = 100 }) =>
  ComponentVariantRegistry.renderArtboardFrame(startX, startY, "Penpot-Grade AI Canvas Frame")
);
registerComponent("HERO", ComponentVariantRegistry.renderHero);
registerComponent("FEATURE_GRID", ComponentVariantRegistry.renderFeatureGrid);
registerComponent("FEATURES", ComponentVariantRegistry.renderFeatureGrid);
registerComponent("PRICING", ComponentVariantRegistry.renderPricing);
registerComponent("TESTIMONIAL", ComponentVariantRegistry.renderTestimonial);
registerComponent("TESTIMONIALS", ComponentVariantRegistry.renderTestimonial);
registerComponent("CTA", ComponentVariantRegistry.renderCta);
registerComponent("NAVBAR", ComponentVariantRegistry.renderNavbar);
registerComponent("HEADER", ComponentVariantRegistry.renderNavbar);
registerComponent("FOOTER", ComponentVariantRegistry.renderFooter);
