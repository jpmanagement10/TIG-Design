export interface ComponentPattern {
  id: string;
  name: string;
  category: "HERO" | "FEATURE_GRID" | "PRICING" | "TESTIMONIAL" | "CTA" | "NAVBAR" | "FOOTER" | "STATS" | "MOBILE_SCREEN" | "SOCIAL_CARD";
  description: string;
  recommendedTheme: string;
  supportsImageSlot: boolean;
}

export const CURATED_PATTERNS: Record<string, ComponentPattern> = {
  // 1. Hero & Header Elements
  "hero-bento-split": {
    id: "hero-bento-split",
    name: "Hero Bento Split with App Preview",
    category: "HERO",
    description: "Asymmetric split layout with left headline, copy, twin CTA buttons, and right floating app preview card.",
    recommendedTheme: "dark-slate",
    supportsImageSlot: true,
  },
  "hero-centered-glow": {
    id: "hero-centered-glow",
    name: "Hero Centered Neon Glow",
    category: "HERO",
    description: "High-impact centered hero with glowing micro-badge, large display title, double CTA buttons, and trust bar.",
    recommendedTheme: "midnight-cyan",
    supportsImageSlot: false,
  },
  "hero-minimal-glass": {
    id: "hero-minimal-glass",
    name: "Hero Minimalist Glassmorphism",
    category: "HERO",
    description: "Sleek glassmorphic card container with subtle border highlights and micro-badge tags.",
    recommendedTheme: "glass-dark",
    supportsImageSlot: false,
  },

  // 2. Feature & Showcase Elements
  "feature-bento-grid": {
    id: "feature-bento-grid",
    name: "Feature 4-Card Bento Grid",
    category: "FEATURE_GRID",
    description: "4-card asymmetric Bento Grid with 1 large primary feature card + 3 side-by-side secondary cards.",
    recommendedTheme: "dark-slate",
    supportsImageSlot: true,
  },
  "feature-cards-3col": {
    id: "feature-cards-3col",
    name: "Feature 3-Column Cards",
    category: "FEATURE_GRID",
    description: "3 side-by-side cards with pill badges, icon titles, descriptions, and action links.",
    recommendedTheme: "midnight-cyan",
    supportsImageSlot: false,
  },

  // 3. Pricing & Billing Elements
  "pricing-3tier": {
    id: "pricing-3tier",
    name: "Pricing 3-Tier Comparison",
    category: "PRICING",
    description: "3-card comparison table (Starter, Pro Architect [highlighted], Enterprise) with feature checkmarks.",
    recommendedTheme: "dark-slate",
    supportsImageSlot: false,
  },
  "pricing-highlight-card": {
    id: "pricing-highlight-card",
    name: "Pricing High-Converting Single Card",
    category: "PRICING",
    description: "Single high-converting pricing card with glowing border tag, price tag, checklist, and CTA button.",
    recommendedTheme: "midnight-cyan",
    supportsImageSlot: false,
  },

  // 4. Testimonials & Social Proof Elements
  "testimonial-masonry": {
    id: "testimonial-masonry",
    name: "Testimonial 3-Card Masonry Grid",
    category: "TESTIMONIAL",
    description: "3-column review card grid with 5-star ratings, quote text, and avatar badge pills.",
    recommendedTheme: "dark-slate",
    supportsImageSlot: true,
  },
  "testimonial-hero-quote": {
    id: "testimonial-hero-quote",
    name: "Testimonial Central Hero Quote",
    category: "TESTIMONIAL",
    description: "Centered large quote card with avatar initials badge and customer title credentials.",
    recommendedTheme: "glass-dark",
    supportsImageSlot: false,
  },

  // 5. Call-To-Action (CTA) Banners
  "cta-banner-glass": {
    id: "cta-banner-glass",
    name: "CTA High-Impact Glass Banner",
    category: "CTA",
    description: "Vibrant accent gradient card container with bold call-to-action title, subtext, and twin buttons.",
    recommendedTheme: "midnight-cyan",
    supportsImageSlot: false,
  },

  // 6. Navigation Bars & Headers
  "navbar-saas-glass": {
    id: "navbar-saas-glass",
    name: "Navbar Modern SaaS Glass",
    category: "NAVBAR",
    description: "Floating navigation bar with logo badge, navigation links, and primary CTA button.",
    recommendedTheme: "dark-slate",
    supportsImageSlot: false,
  },

  // 7. Footers & Site Endings
  "footer-4col": {
    id: "footer-4col",
    name: "Footer 4-Column Mega Footer",
    category: "FOOTER",
    description: "4-column footer with brand logo, product links, company resources, and copyright bar.",
    recommendedTheme: "dark-slate",
    supportsImageSlot: false,
  },

  // 8. KPI & Analytics Stats Cards
  "stats-kpi-grid": {
    id: "stats-kpi-grid",
    name: "KPI Analytics 4-Stat Grid",
    category: "STATS",
    description: "4-card statistics row displaying ARR, Uptime, User count, and Rating metrics.",
    recommendedTheme: "midnight-cyan",
    supportsImageSlot: false,
  },

  // 9. Mobile App Screens
  "mobile-app-frame": {
    id: "mobile-app-frame",
    name: "Mobile App Screen Mockup Frame",
    category: "MOBILE_SCREEN",
    description: "Mobile device frame preview with status bar, active card list, and bottom navigation bar.",
    recommendedTheme: "glass-dark",
    supportsImageSlot: true,
  },

  // 10. Social Media Graphics & Banners
  "social-card-bento": {
    id: "social-card-bento",
    name: "Social Media Bento Announcement Card",
    category: "SOCIAL_CARD",
    description: "High-engagement social graphic banner optimized for X/Twitter and LinkedIn announcements.",
    recommendedTheme: "midnight-cyan",
    supportsImageSlot: true,
  },
};
