import { CategoryDomain } from "@/db/schema";

interface GenerateConceptParams {
  categoryName: string;
  categorySlug: string;
  domain: CategoryDomain;
  width: number;
  height: number;
  answers: Record<string, any>;
}

export interface GeneratedConcept {
  versionNumber: number;
  title: string;
  description: string;
  layoutJson: string;
}

export const generateLayoutConcepts = ({
  categoryName,
  width,
  height,
  answers,
}: GenerateConceptParams): GeneratedConcept[] => {
  const sanitizeText = (val: any, fallback: string) => {
    if (!val || typeof val !== "string" || val.includes("Generate responsive design") || val.length > 120) {
      return fallback;
    }
    return val;
  };

  const brandName = sanitizeText(answers.brandName || answers.productName || answers.businessName, "Acme Brand");
  const mainTitle = sanitizeText(
    answers.valueProp || answers.mainHeadline || answers.adCopy || answers.launchHeadline,
    `Supercharge Your Product Design with ${brandName}`
  );
  const subTitle = sanitizeText(
    answers.features || answers.targetAudience || answers.keyPoints,
    "Automate responsive vector component hierarchies, maintain design token consistency, and collaborate in real-time."
  );
  const ctaText = sanitizeText(answers.ctaText || answers.incentive, "Get Started Free →");

  // CONCEPT A: Clean Minimalist (Modern SaaS / Crisp Tech)
  const conceptAJson = JSON.stringify({
    version: "5.3.0",
    objects: [
      // 1. Workspace clip rectangle
      {
        type: "rect",
        version: "5.3.0",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width,
        height,
        fill: "#ffffff",
        name: "clip",
        selectable: false,
        hasControls: false,
      },
      // 2. Top Navigation Bar
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width,
        height: Math.min(80, height * 0.1),
        fill: "#f8fafc",
        selectable: true,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: 40,
        top: 25,
        width: 300,
        text: brandName.toUpperCase(),
        fontSize: 22,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#0f172a",
      },
      // 3. Hero Section Background Card
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.05,
        top: Math.min(120, height * 0.15),
        width: width * 0.9,
        height: Math.min(450, height * 0.4),
        fill: "#eff6ff",
        rx: 16,
        ry: 16,
      },
      // 4. Hero Headline
      {
        type: "textbox",
        originX: "center",
        originY: "top",
        left: width / 2,
        top: Math.min(170, height * 0.2),
        width: width * 0.75,
        text: typeof mainTitle === "string" ? mainTitle : JSON.stringify(mainTitle),
        fontSize: Math.min(48, Math.max(28, Math.floor(width / 22))),
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#1e3a8a",
        textAlign: "center",
      },
      // 5. Hero Subheadline
      {
        type: "textbox",
        originX: "center",
        originY: "top",
        left: width / 2,
        top: Math.min(310, height * 0.35),
        width: width * 0.7,
        text: typeof subTitle === "string" ? subTitle : JSON.stringify(subTitle),
        fontSize: Math.min(22, Math.max(16, Math.floor(width / 45))),
        fontFamily: "Arial",
        fill: "#475569",
        textAlign: "center",
      },
      // 6. Primary Call to Action Button
      {
        type: "rect",
        originX: "center",
        originY: "top",
        left: width / 2,
        top: Math.min(430, height * 0.45),
        width: Math.min(280, width * 0.4),
        height: 60,
        fill: "#2563eb",
        rx: 30,
        ry: 30,
      },
      {
        type: "textbox",
        originX: "center",
        originY: "top",
        left: width / 2,
        top: Math.min(448, height * 0.45 + 18),
        width: 240,
        text: ctaText,
        fontSize: 18,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#ffffff",
        textAlign: "center",
      },
      // 7. Feature Grid Cards (2 or 3 columns depending on height)
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.06,
        top: Math.min(620, height * 0.6),
        width: width * 0.41,
        height: Math.min(220, height * 0.25),
        fill: "#f1f5f9",
        rx: 12,
        ry: 12,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.08,
        top: Math.min(645, height * 0.6 + 25),
        width: width * 0.36,
        text: "Automated Workflow & AI",
        fontSize: 20,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#0f172a",
      },
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.53,
        top: Math.min(620, height * 0.6),
        width: width * 0.41,
        height: Math.min(220, height * 0.25),
        fill: "#f1f5f9",
        rx: 12,
        ry: 12,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.55,
        top: Math.min(645, height * 0.6 + 25),
        width: width * 0.36,
        text: "Real-Time Collaboration",
        fontSize: 20,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#0f172a",
      },
    ],
  });

  // CONCEPT B: Sleek Dark Mode & Neon Glassmorphism
  const conceptBJson = JSON.stringify({
    version: "5.3.0",
    objects: [
      {
        type: "rect",
        version: "5.3.0",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width,
        height,
        fill: "#090d16",
        name: "clip",
        selectable: false,
        hasControls: false,
      },
      // Decorative Neon Glow Circle
      {
        type: "circle",
        originX: "center",
        originY: "center",
        left: width * 0.8,
        top: height * 0.2,
        radius: Math.min(300, width * 0.3),
        fill: "#7c3aed",
        opacity: 0.18,
      },
      {
        type: "circle",
        originX: "center",
        originY: "center",
        left: width * 0.2,
        top: height * 0.7,
        radius: Math.min(350, width * 0.35),
        fill: "#2563eb",
        opacity: 0.15,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: 50,
        top: 35,
        width: 350,
        text: brandName,
        fontSize: 26,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#38bdf8",
      },
      // Dark Glass Card Header
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.06,
        top: Math.min(140, height * 0.15),
        width: width * 0.88,
        height: Math.min(480, height * 0.42),
        fill: "#1e293b",
        rx: 24,
        ry: 24,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.1,
        top: Math.min(190, height * 0.2),
        width: width * 0.8,
        text: typeof mainTitle === "string" ? mainTitle : JSON.stringify(mainTitle),
        fontSize: Math.min(52, Math.max(30, Math.floor(width / 20))),
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#f8fafc",
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.1,
        top: Math.min(350, height * 0.36),
        width: width * 0.75,
        text: typeof subTitle === "string" ? subTitle : JSON.stringify(subTitle),
        fontSize: Math.min(22, Math.max(16, Math.floor(width / 45))),
        fontFamily: "Arial",
        fill: "#94a3b8",
      },
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.1,
        top: Math.min(470, height * 0.46),
        width: Math.min(260, width * 0.38),
        height: 56,
        fill: "#a855f7",
        rx: 12,
        ry: 12,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.1 + 30,
        top: Math.min(486, height * 0.46 + 16),
        width: 200,
        text: ctaText,
        fontSize: 18,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#ffffff",
      },
      // Lower split cards
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.06,
        top: Math.min(660, height * 0.62),
        width: width * 0.88,
        height: Math.min(180, height * 0.22),
        fill: "#0f172a",
        rx: 16,
        ry: 16,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.1,
        top: Math.min(690, height * 0.62 + 30),
        width: width * 0.78,
        text: "High-Performance Architecture & Analytics",
        fontSize: 24,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#e2e8f0",
      },
    ],
  });

  // CONCEPT C: Vibrant High-Impact & Editorial Typography
  const conceptCJson = JSON.stringify({
    version: "5.3.0",
    objects: [
      {
        type: "rect",
        version: "5.3.0",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width,
        height,
        fill: "#fff7ed",
        name: "clip",
        selectable: false,
        hasControls: false,
      },
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: 0,
        top: 0,
        width,
        height: Math.min(140, height * 0.12),
        fill: "#ea580c",
      },
      {
        type: "textbox",
        originX: "center",
        originY: "center",
        left: width / 2,
        top: Math.min(70, height * 0.06),
        width: width * 0.8,
        text: `${brandName.toUpperCase()} — THE NEW STANDARD`,
        fontSize: 20,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#ffffff",
        textAlign: "center",
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.07,
        top: Math.min(180, height * 0.18),
        width: width * 0.86,
        text: typeof mainTitle === "string" ? mainTitle : JSON.stringify(mainTitle),
        fontSize: Math.min(56, Math.max(32, Math.floor(width / 18))),
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#18181b",
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.07,
        top: Math.min(360, height * 0.36),
        width: width * 0.8,
        text: typeof subTitle === "string" ? subTitle : JSON.stringify(subTitle),
        fontSize: Math.min(24, Math.max(17, Math.floor(width / 42))),
        fontFamily: "Arial",
        fill: "#52525b",
      },
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.07,
        top: Math.min(480, height * 0.48),
        width: Math.min(300, width * 0.42),
        height: 64,
        fill: "#18181b",
        rx: 8,
        ry: 8,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.07 + 36,
        top: Math.min(500, height * 0.48 + 20),
        width: 240,
        text: ctaText,
        fontSize: 19,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#ffffff",
      },
      {
        type: "rect",
        originX: "left",
        originY: "top",
        left: width * 0.07,
        top: Math.min(620, height * 0.6),
        width: width * 0.86,
        height: Math.min(260, height * 0.28),
        fill: "#ffedd5",
        rx: 16,
        ry: 16,
      },
      {
        type: "textbox",
        originX: "left",
        originY: "top",
        left: width * 0.1,
        top: Math.min(650, height * 0.6 + 30),
        width: width * 0.78,
        text: "Key Highlight Section — High Conversion Impact",
        fontSize: 26,
        fontWeight: "bold",
        fontFamily: "Arial",
        fill: "#9a3412",
      },
    ],
  });

  return [
    {
      versionNumber: 1,
      title: "Concept A — Clean & Minimalist Tech",
      description: "Crisp white background, structured SaaS visual hierarchy, and high-legibility typography.",
      layoutJson: conceptAJson,
    },
    {
      versionNumber: 2,
      title: "Concept B — Sleek Dark Mode & Neon",
      description: "Deep obsidian theme with glowing glassmorphism accents and bold contrast sections.",
      layoutJson: conceptBJson,
    },
    {
      versionNumber: 3,
      title: "Concept C — Vibrant Editorial & Bold",
      description: "Warm contrast hues, punchy typography scale, and conversion-engineered visual flow.",
      layoutJson: conceptCJson,
    },
  ];
};
