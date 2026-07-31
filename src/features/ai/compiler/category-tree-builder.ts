export interface CategoryTreeBuilderParams {
  categorySlug?: string;
  categoryDomain?: string;
  categoryName?: string;
  defaultWidth: number;
  defaultHeight: number;
  wizardAnswers: Record<string, any>;
  theme: "LIGHT" | "DARK" | "EDITORIAL";
}

export function generateCategorySemanticTree(params: CategoryTreeBuilderParams) {
  const {
    categorySlug = "",
    categoryDomain = "WEB",
    categoryName = "Design",
    defaultWidth,
    defaultHeight,
    wizardAnswers,
    theme,
  } = params;

  const brandName = wizardAnswers.brandName || wizardAnswers.company_name || wizardAnswers.businessName || wizardAnswers.productName || wizardAnswers.channelName || wizardAnswers.bookTitle || "New Product";
  const valueProp = wizardAnswers.valueProp || wizardAnswers.tagline || wizardAnswers.headline || wizardAnswers.videoTitle || wizardAnswers.offerHeadline || wizardAnswers.bannerText || "Automated responsive UI design and spatial layout synthesis";
  const ctaText = wizardAnswers.ctaText || wizardAnswers.buttonText || wizardAnswers.incentive || "Get Started Free ->";
  const targetAudience = wizardAnswers.targetAudience || wizardAnswers.audience || wizardAnswers.targetUsers || "Target Audience";
  const industry = wizardAnswers.industry || wizardAnswers.appType || wizardAnswers.niche || "Software & Technology";

  const isDark = theme === "DARK";
  const isWarm = theme === "EDITORIAL";

  const primaryBg = isDark ? "#090d16" : isWarm ? "#fff7ed" : "#ffffff";
  const secondaryBg = isDark ? "#111827" : isWarm ? "#ffedd5" : "#f8fafc";
  const textPrimary = isDark ? "#ffffff" : "#0f172a";
  const textSecondary = isDark ? "#94a3b8" : "#475569";
  const btnBg = isWarm ? "#ea580c" : isDark ? "#a855f7" : "#2563eb";

  // 1. VERTICAL MARKETING ADS & STORY COVERS (Instagram Story, TikTok, Reel Cover, Pinterest Pin)
  if (categorySlug.includes("story") || categorySlug.includes("reel") || categorySlug.includes("tiktok") || categorySlug.includes("pin") || (categoryDomain === "MARKETING" && defaultHeight > defaultWidth * 1.3)) {
    return [
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "STORY CANVAS FRAME",
        layout: "flex",
        direction: "column",
        backgroundColor: primaryBg,
        padding: "80px 48px",
        gap: "32px",
        children: [
          {
            type: "TEXT",
            text: `★ ${categoryName.toUpperCase()}`,
            fontSize: 14,
            fontWeight: 800,
            color: btnBg,
          },
          {
            type: "TEXT",
            text: brandName,
            fontSize: 56,
            fontWeight: 800,
            color: textPrimary,
            fontFamily: isWarm ? "Georgia" : "Arial",
          },
          {
            type: "TEXT",
            text: valueProp,
            fontSize: 22,
            color: textSecondary,
            fontFamily: "Arial",
          },
          {
            type: "TEXT",
            text: `Tailored for ${targetAudience}`,
            fontSize: 16,
            fontWeight: 600,
            color: btnBg,
          },
          {
            type: "BUTTON",
            text: `${ctaText.toUpperCase()} ➔`,
            backgroundColor: btnBg,
            color: "#ffffff",
            padding: "20px 48px",
            radius: "999px",
          },
        ],
      },
    ];
  }

  // 2. LANDSCAPE MARKETING ADS & THUMBNAILS (YouTube Thumbnail, Facebook Ad, Twitter Header, Display Banner)
  if (categorySlug.includes("youtube") || categorySlug.includes("facebook") || categorySlug.includes("twitter") || categorySlug.includes("banner") || categorySlug.includes("display") || (categoryDomain === "MARKETING" && defaultWidth > defaultHeight * 1.3)) {
    return [
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "CAMPAIGN BANNER FRAME",
        layout: "flex",
        direction: "column",
        backgroundColor: primaryBg,
        padding: "48px 48px",
        gap: "24px",
        children: [
          {
            type: "TEXT",
            text: `${industry.toUpperCase()} • ${categoryName.toUpperCase()}`,
            fontSize: 13,
            fontWeight: 800,
            color: btnBg,
          },
          {
            type: "TEXT",
            text: brandName,
            fontSize: 44,
            fontWeight: 800,
            color: textPrimary,
            fontFamily: isWarm ? "Georgia" : "Arial",
          },
          {
            type: "TEXT",
            text: valueProp,
            fontSize: 18,
            color: textSecondary,
          },
          {
            type: "BUTTON",
            text: ctaText,
            backgroundColor: btnBg,
            color: "#ffffff",
            padding: "16px 36px",
            radius: "8px",
          },
        ],
      },
    ];
  }

  // 3. SQUARE SOCIAL POSTS (Instagram Post, LinkedIn Post/Carousel, Podcast Cover)
  if (categorySlug.includes("square") || categorySlug.includes("carousel") || categorySlug.includes("podcast") || (categoryDomain === "MARKETING" && Math.abs(defaultWidth - defaultHeight) < 100)) {
    return [
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "SQUARE POST FRAME",
        layout: "flex",
        direction: "column",
        backgroundColor: primaryBg,
        padding: "64px 48px",
        gap: "28px",
        children: [
          {
            type: "TEXT",
            text: `ARTICLE / INSIGHT`,
            fontSize: 13,
            fontWeight: 700,
            color: btnBg,
          },
          {
            type: "TEXT",
            text: brandName,
            fontSize: 48,
            fontWeight: 800,
            color: textPrimary,
            fontFamily: isWarm ? "Georgia" : "Arial",
          },
          {
            type: "TEXT",
            text: `“${valueProp}”`,
            fontSize: 20,
            color: textSecondary,
          },
          {
            type: "BUTTON",
            text: ctaText,
            backgroundColor: btnBg,
            color: "#ffffff",
            padding: "16px 36px",
            radius: "8px",
          },
        ],
      },
    ];
  }

  // 4. SAAS DASHBOARD & TABLET UI (SaaS Dashboard, Tablet App, Settings Panel)
  if (categorySlug.includes("dashboard") || categorySlug.includes("tablet") || categorySlug.includes("settings") || categorySlug.includes("app")) {
    return [
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "DASHBOARD HEADER & NAVBAR",
        layout: "flex",
        direction: "row",
        backgroundColor: secondaryBg,
        padding: "24px 40px",
        gap: "20px",
        children: [
          { type: "TEXT", text: `${brandName} Analytics`, fontSize: 22, fontWeight: 800, color: textPrimary },
          { type: "TEXT", text: `Active Domain: ${industry}`, fontSize: 14, color: textSecondary },
          { type: "BUTTON", text: "+ New Report", backgroundColor: btnBg, color: "#ffffff", padding: "10px 20px", radius: "6px" },
        ],
      },
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "KPI METRICS ROW",
        layout: "flex",
        direction: "row",
        backgroundColor: primaryBg,
        padding: "40px 40px",
        gap: "32px",
        children: [
          { type: "TEXT", text: `TOTAL REVENUE\n$128,450.00 (+24%)`, fontSize: 18, fontWeight: 700, color: textPrimary },
          { type: "TEXT", text: `ACTIVE USERS\n14,290 Users`, fontSize: 18, fontWeight: 700, color: textPrimary },
          { type: "TEXT", text: `CONVERSION RATE\n4.85% (Optimal)`, fontSize: 18, fontWeight: 700, color: textPrimary },
        ],
      },
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "DATA TABLE PANEL",
        backgroundColor: secondaryBg,
        padding: "40px 40px",
        children: [
          { type: "TEXT", text: `Recent Activity Log — ${targetAudience}`, fontSize: 18, fontWeight: 700, color: textPrimary },
          { type: "TEXT", text: `1. System Synthesis Engine completed job #9402\n2. Design token sync executed for ${brandName}\n3. WCAG 2.2 AA validation report verified`, fontSize: 15, color: textSecondary },
        ],
      },
    ];
  }

  // 5. MOBILE APP SCREEN (Mobile App UI, Authentication UI)
  if (categorySlug.includes("mobile") || categorySlug.includes("login") || categorySlug.includes("modal")) {
    return [
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "MOBILE STATUS & HEADER",
        backgroundColor: secondaryBg,
        padding: "24px 24px",
        children: [
          { type: "TEXT", text: "9:41 AM", fontSize: 13, fontWeight: 700, color: textSecondary },
          { type: "TEXT", text: brandName, fontSize: 26, fontWeight: 800, color: textPrimary },
        ],
      },
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "MOBILE CONTENT CARD STACK",
        backgroundColor: primaryBg,
        padding: "32px 24px",
        children: [
          { type: "TEXT", text: valueProp, fontSize: 16, color: textSecondary },
          { type: "BUTTON", text: ctaText, backgroundColor: btnBg, color: "#ffffff", padding: "14px 24px", radius: "8px" },
        ],
      },
      {
        id: crypto.randomUUID(),
        type: "SECTION",
        name: "MOBILE BOTTOM DOCK",
        backgroundColor: secondaryBg,
        padding: "20px 24px",
        children: [
          { type: "TEXT", text: "Home  •  Search  •  Analytics  •  Settings", fontSize: 13, fontWeight: 600, color: textSecondary },
        ],
      },
    ];
  }

  // 6. DEFAULT WEB LANDING PAGE (Landing Page, Corporate, E-Commerce, Blog)
  return [
    {
      id: crypto.randomUUID(),
      type: "SECTION",
      name: "HERO Section",
      layout: "flex",
      direction: "column",
      backgroundColor: primaryBg,
      padding: "64px 40px",
      gap: "20px",
      children: [
        { type: "TEXT", text: `${industry.toUpperCase()} PLATFORM`, fontSize: 13, fontWeight: 700, color: btnBg },
        { type: "TEXT", text: brandName, fontSize: 48, fontWeight: 800, color: textPrimary, fontFamily: isWarm ? "Georgia" : "Arial" },
        { type: "TEXT", text: valueProp, fontSize: 18, color: textSecondary, fontFamily: "Arial" },
        { type: "BUTTON", text: ctaText, backgroundColor: btnBg, color: "#ffffff", padding: "14px 32px", radius: "8px" },
      ],
    },
    {
      id: crypto.randomUUID(),
      type: "SECTION",
      name: "FEATURES Section",
      layout: "flex",
      direction: "column",
      backgroundColor: secondaryBg,
      padding: "56px 40px",
      gap: "24px",
      children: [
        { type: "TEXT", text: `Built Specifically for ${targetAudience}`, fontSize: 28, fontWeight: 700, color: textPrimary },
        { type: "TEXT", text: `1. Automated layout synthesis with real-time vector editing.\n2. Design token synchronization across typography & colors.\n3. WCAG 2.2 AA high contrast accessibility engine.`, fontSize: 16, color: textSecondary },
      ],
    },
    {
      id: crypto.randomUUID(),
      type: "SECTION",
      name: "SOCIAL PROOF Section",
      layout: "flex",
      direction: "column",
      backgroundColor: primaryBg,
      padding: "48px 40px",
      gap: "16px",
      children: [
        { type: "TEXT", text: `“${brandName} transformed our product design workflow. We ship layouts 5x faster.”`, fontSize: 20, fontWeight: 600, color: textPrimary, fontFamily: isWarm ? "Georgia" : "Arial" },
        { type: "TEXT", text: `— Verified Lead Designer, ${targetAudience}`, fontSize: 14, color: textSecondary },
      ],
    },
    {
      id: crypto.randomUUID(),
      type: "SECTION",
      name: "CTA BANNER Section",
      layout: "flex",
      direction: "column",
      backgroundColor: btnBg,
      padding: "56px 40px",
      gap: "20px",
      children: [
        { type: "TEXT", text: `Ready to Launch with ${brandName}?`, fontSize: 32, fontWeight: 800, color: "#ffffff" },
        { type: "BUTTON", text: ctaText, backgroundColor: "#ffffff", color: btnBg, padding: "14px 32px", radius: "8px" },
      ],
    },
    {
      id: crypto.randomUUID(),
      type: "SECTION",
      name: "FOOTER Section",
      backgroundColor: secondaryBg,
      padding: "32px 40px",
      children: [
        { type: "TEXT", text: `© 2026 ${brandName}. All rights reserved.`, fontSize: 14, color: textSecondary },
      ],
    },
  ];
}
