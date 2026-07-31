import { Hono } from "hono";
import { eq, asc, or } from "drizzle-orm";
import { verifyAuth } from "@hono/auth-js";

import { db } from "@/db/drizzle";
import { designCategories, CategoryDomain } from "@/db/schema";

const INITIAL_CATEGORIES = [
  // WEB & UI
  {
    name: "Landing Page",
    slug: "landing-page",
    domain: "WEB" as CategoryDomain,
    description: "High-converting SaaS & product landing page layouts with hero, social proof, and pricing sections.",
    defaultWidth: 1440,
    defaultHeight: 3200,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "brandName", label: "Brand / Product Name", type: "text", required: true, placeholder: "e.g., Acme Cloud" },
        { id: "valueProp", label: "Core Value Proposition", type: "textarea", required: true, placeholder: "What makes your product unique and who is it for?" },
        { id: "styleVibe", label: "Design Style & Vibe", type: "select", required: true, options: ["Modern & Minimalist", "Vibrant & Playful", "Dark Mode Glassmorphism", "Corporate & Professional", "Clean & Editorial"] },
        { id: "keySections", label: "Sections to Include", type: "multiselect", required: true, options: ["Hero Header", "Feature Grid", "Social Proof / Logos", "Testimonials", "Pricing Table", "FAQ Accordion", "Call to Action Banner"] },
        { id: "ctaText", label: "Primary Call to Action (CTA)", type: "text", required: false, placeholder: "e.g., Start Free Trial" }
      ]
    }),
  },
  {
    name: "SaaS Dashboard UI",
    slug: "saas-dashboard-ui",
    domain: "WEB" as CategoryDomain,
    description: "Data-dense analytics dashboards, navigation sidebars, and interactive metric panels.",
    defaultWidth: 1440,
    defaultHeight: 900,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "appType", label: "Application Domain", type: "text", required: true, placeholder: "e.g., FinTech Analytics, CRM, Project Management" },
        { id: "metrics", label: "Key Metrics to Display", type: "textarea", required: true, placeholder: "e.g., Monthly Recurring Revenue, Active Users, Conversion Rate" },
        { id: "theme", label: "Color Theme", type: "select", required: true, options: ["Dark Mode Sleek", "Light Mode Crisp", "Nordic Minimalist", "High Contrast Corporate"] }
      ]
    }),
  },
  {
    name: "Mobile App UI",
    slug: "mobile-app-ui",
    domain: "WEB" as CategoryDomain,
    description: "iOS & Android application screens, onboarding carousels, and mobile profile layouts.",
    defaultWidth: 390,
    defaultHeight: 844,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "screenType", label: "Screen Type", type: "select", required: true, options: ["Onboarding Flow", "Home Feed / Dashboard", "User Profile & Settings", "Checkout / Payment", "Product Details"] },
        { id: "appConcept", label: "App Concept & Target Users", type: "textarea", required: true, placeholder: "Describe the app purpose and core interaction." }
      ]
    }),
  },
  {
    name: "E-Commerce Product Page",
    slug: "e-commerce-product-page",
    domain: "WEB" as CategoryDomain,
    description: "Conversion-optimized product galleries, feature breakdown, and checkout flow screens.",
    defaultWidth: 1440,
    defaultHeight: 2400,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "productName", label: "Product Name & Category", type: "text", required: true, placeholder: "e.g., Ergonomic Mechanical Keyboard" },
        { id: "pricePoint", label: "Price & Offer Details", type: "text", required: false, placeholder: "e.g., $199 with Free Worldwide Shipping" },
        { id: "features", label: "Key Selling Points", type: "textarea", required: true, placeholder: "List top 3-5 product specifications or benefits." }
      ]
    }),
  },
  {
    name: "Portfolio Website",
    slug: "portfolio-website",
    domain: "WEB" as CategoryDomain,
    description: "Creative professional portfolios, agency showcases, and case study presentation sites.",
    defaultWidth: 1440,
    defaultHeight: 2400,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "creatorRole", label: "Your Role / Profession", type: "text", required: true, placeholder: "e.g., Product Designer, Full-Stack Engineer, Brand Agency" },
        { id: "workSummary", label: "Case Studies / Highlights", type: "textarea", required: true, placeholder: "Briefly mention key projects or clients featured." }
      ]
    }),
  },
  {
    name: "Blog & Magazine Layout",
    slug: "blog-magazine-layout",
    domain: "WEB" as CategoryDomain,
    description: "Editorial article layouts, structured content grids, and newsletter subscription hubs.",
    defaultWidth: 1440,
    defaultHeight: 2400,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "publicationTopic", label: "Publication Topic / Niche", type: "text", required: true, placeholder: "e.g., AI Technology, Sustainable Fashion, VC Insights" },
        { id: "layoutStyle", label: "Editorial Vibe", type: "select", required: true, options: ["Clean Tech Minimalist", "Classic Magazine Grid", "Bold Typography Art"] }
      ]
    }),
  },
  {
    name: "Authentication & Onboarding UI",
    slug: "web-app-login-signup",
    domain: "WEB" as CategoryDomain,
    description: "Login, signup, social authentication modals, and multi-step user onboarding screens.",
    defaultWidth: 1440,
    defaultHeight: 900,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "authMethods", label: "Authentication Methods", type: "multiselect", required: true, options: ["Email/Password", "Google OAuth", "GitHub OAuth", "SSO Enterprise", "Magic Link"] },
        { id: "brandingSide", label: "Side Banner Content", type: "textarea", required: false, placeholder: "Quote, testimonial, or illustration idea for the left/right panel." }
      ]
    }),
  },
  {
    name: "B2B Corporate Website",
    slug: "b2b-corporate-site",
    domain: "WEB" as CategoryDomain,
    description: "Enterprise solutions, security compliance showcases, and B2B lead generation layouts.",
    defaultWidth: 1440,
    defaultHeight: 2800,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "enterpriseOffering", label: "Enterprise Solution Overview", type: "textarea", required: true, placeholder: "Explain the B2B service or enterprise platform capabilities." },
        { id: "trustElements", label: "Trust & Compliance Proof", type: "multiselect", required: true, options: ["SOC2 Compliance Badge", "Fortune 500 Logos", "Executive Testimonials", "ROI Calculator Section"] }
      ]
    }),
  },
  {
    name: "Pricing & Plan Matrix",
    slug: "pricing-page-table",
    domain: "WEB" as CategoryDomain,
    description: "Tiered pricing comparison matrices, toggle switches (Monthly/Annual), and FAQ accordions.",
    defaultWidth: 1440,
    defaultHeight: 1600,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "tierNames", label: "Pricing Tier Names", type: "text", required: true, placeholder: "e.g., Starter ($19), Pro ($49), Enterprise (Custom)" },
        { id: "popularTier", label: "Recommended / Highlighted Tier", type: "text", required: true, placeholder: "e.g., Pro Plan" }
      ]
    }),
  },
  {
    name: "Viral Waitlist & Launch Page",
    slug: "waitlist-launch-page",
    domain: "WEB" as CategoryDomain,
    description: "High-impact pre-launch countdown, referral mechanic highlight, and lead capture banner.",
    defaultWidth: 1440,
    defaultHeight: 900,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "productTeaser", label: "Product Teaser & Hook", type: "textarea", required: true, placeholder: "Why should early adopters get excited right now?" },
        { id: "incentive", label: "Early Access Incentive", type: "text", required: false, placeholder: "e.g., Get 50% off lifetime subscription on launch" }
      ]
    }),
  },
  {
    name: "Knowledge Base & Docs",
    slug: "help-center-docs",
    domain: "WEB" as CategoryDomain,
    description: "Searchable documentation hubs, sidebar tree navigation, and clear article formatting.",
    defaultWidth: 1440,
    defaultHeight: 1800,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "productDomain", label: "Product Domain", type: "text", required: true, placeholder: "e.g., Developer API, Hardware Gadget, SaaS Workflow" }
      ]
    }),
  },
  {
    name: "Account & Settings Panel",
    slug: "settings-account-panel",
    domain: "WEB" as CategoryDomain,
    description: "User profile management, billing history tables, and notification toggles.",
    defaultWidth: 1440,
    defaultHeight: 900,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "tabs", label: "Settings Tabs Required", type: "multiselect", required: true, options: ["Profile & Avatar", "Security & Passwords", "Billing & Plan", "API Keys", "Notifications"] }
      ]
    }),
  },
  {
    name: "Modal & Dialog UI",
    slug: "web-app-modal-dialog",
    domain: "WEB" as CategoryDomain,
    description: "Feature announcement popups, upgrade confirmation dialogs, and feedback survey forms.",
    defaultWidth: 800,
    defaultHeight: 600,
    creditCostGen: 1,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "modalPurpose", label: "Dialog Purpose", type: "select", required: true, options: ["Feature Upgrade Prompt", "Newsletter Subscription Popup", "Delete Confirmation Alert", "Welcome / Tour Modal"] }
      ]
    }),
  },
  {
    name: "Tablet & iPad Application",
    slug: "tablet-ipad-app",
    domain: "WEB" as CategoryDomain,
    description: "iPadOS productivity apps, point-of-sale (POS) tablet UI, and split-screen dashboards.",
    defaultWidth: 1024,
    defaultHeight: 1366,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "tabletUse", label: "Use Case", type: "text", required: true, placeholder: "e.g., Restaurant Kitchen Display, Medical Patient Charting" }
      ]
    }),
  },
  {
    name: "Smart TV & Kiosk UI",
    slug: "smart-tv-kiosk-ui",
    domain: "WEB" as CategoryDomain,
    description: "10-foot UI interfaces, streaming app browse screens, and self-service touchscreen kiosks.",
    defaultWidth: 1920,
    defaultHeight: 1080,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "interfaceType", label: "Interface Environment", type: "select", required: true, options: ["Streaming Media Player TV App", "Airport / Mall Directory Kiosk", "Self-Checkout Touchscreen"] }
      ]
    }),
  },

  // MARKETING & ADS
  {
    name: "Instagram Post (Square)",
    slug: "instagram-post-square",
    domain: "MARKETING" as CategoryDomain,
    description: "Eye-catching square carousels, promotional graphics, and bold quote slides.",
    defaultWidth: 1080,
    defaultHeight: 1080,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "postGoal", label: "Post Objective", type: "select", required: true, options: ["Product Sale Announcement", "Educational Carousel Tip", "Inspirational Quote / Value", "Customer Review Spotlight"] },
        { id: "mainHeadline", label: "Main Bold Headline", type: "text", required: true, placeholder: "e.g., 5 Secrets to Double Your Engagement" }
      ]
    }),
  },
  {
    name: "Instagram Story & Reel Cover",
    slug: "instagram-story-reel",
    domain: "MARKETING" as CategoryDomain,
    description: "Vertical video cover frames, interactive story promos, and event countdown overlays.",
    defaultWidth: 1080,
    defaultHeight: 1920,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "storyType", label: "Vertical Format Type", type: "select", required: true, options: ["Reel Cover Title Frame", "Flash Sale Countdown Story", "Q&A Prompt Background", "New Blog / Video Teaser"] }
      ]
    }),
  },
  {
    name: "Facebook Feed Ad",
    slug: "facebook-feed-ad",
    domain: "MARKETING" as CategoryDomain,
    description: "High click-through rate (CTR) paid social ad creatives engineered for conversion campaigns.",
    defaultWidth: 1200,
    defaultHeight: 628,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "offerHeadline", label: "Campaign Offer / Discount", type: "text", required: true, placeholder: "e.g., Get 40% Off Your First Bundle Today" },
        { id: "targetAudience", label: "Target Audience Demographics", type: "text", required: true, placeholder: "e.g., E-commerce store owners, Fitness enthusiasts" }
      ]
    }),
  },
  {
    name: "LinkedIn Carousel & Post",
    slug: "linkedin-carousel-ad",
    domain: "MARKETING" as CategoryDomain,
    description: "B2B thought leadership document carousels and professional infographic breakdowns.",
    defaultWidth: 1080,
    defaultHeight: 1080,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "b2bTopic", label: "Thought Leadership Topic", type: "text", required: true, placeholder: "e.g., AI Adoption Trends in Enterprise Engineering" },
        { id: "slideCount", label: "Desired Slide Concept", type: "select", required: true, options: ["Single High-Impact Slide", "3-Slide Carousel Story", "5-Slide Step-by-Step Guide"] }
      ]
    }),
  },
  {
    name: "LinkedIn Banner Cover",
    slug: "linkedin-banner-cover",
    domain: "MARKETING" as CategoryDomain,
    description: "Professional profile headers and company page banners establishing executive authority.",
    defaultWidth: 1584,
    defaultHeight: 396,
    creditCostGen: 1,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "bannerText", label: "Tagline / Positioning Statement", type: "text", required: true, placeholder: "e.g., Helping SaaS Founders Scale to $10M ARR" }
      ]
    }),
  },
  {
    name: "YouTube Thumbnail",
    slug: "youtube-thumbnail",
    domain: "MARKETING" as CategoryDomain,
    description: "Click-magnet video thumbnails featuring bold contrast typography and striking focal points.",
    defaultWidth: 1280,
    defaultHeight: 720,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "videoTitle", label: "Video Title / Hook Text", type: "text", required: true, placeholder: "e.g., I Built a Canvas Clone in 24 Hours!" },
        { id: "stylePreference", label: "Thumbnail Vibe", type: "select", required: true, options: ["Tech / Coding Glow", "MrBeast Bold & Energetic", "Minimalist Documentary", "Podcast Interview Layout"] }
      ]
    }),
  },
  {
    name: "YouTube Channel Art",
    slug: "youtube-channel-banner",
    domain: "MARKETING" as CategoryDomain,
    description: "Responsive channel banner art optimized safe zones across TV, desktop, and mobile devices.",
    defaultWidth: 2560,
    defaultHeight: 1440,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "channelName", label: "Channel Name & Schedule", type: "text", required: true, placeholder: "e.g., Antigravity Tech — New Videos Every Tuesday" }
      ]
    }),
  },
  {
    name: "X (Twitter) Post & Header",
    slug: "x-twitter-post-banner",
    domain: "MARKETING" as CategoryDomain,
    description: "Viral social cards, announcement graphics, and clean profile headers.",
    defaultWidth: 1200,
    defaultHeight: 675,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "tweetHook", label: "Post Content / Quote", type: "text", required: true, placeholder: "e.g., Announcing v2.0 with 10x faster AI generation" }
      ]
    }),
  },
  {
    name: "TikTok Video Overlay & Ad",
    slug: "tiktok-video-overlay",
    domain: "MARKETING" as CategoryDomain,
    description: "Promotional lower-thirds, end-screen call to actions, and branded TikTok ad frames.",
    defaultWidth: 1080,
    defaultHeight: 1920,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "tiktokMessage", label: "Overlay Message", type: "text", required: true, placeholder: "e.g., Tap the link in bio for 50% off" }
      ]
    }),
  },
  {
    name: "Pinterest Pin Graphic",
    slug: "pinterest-pin-graphic",
    domain: "MARKETING" as CategoryDomain,
    description: "Tall inspirational pins, DIY/recipe guides, and blog article promotional covers.",
    defaultWidth: 1000,
    defaultHeight: 1500,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "pinTitle", label: "Pin Title & Topic", type: "text", required: true, placeholder: "e.g., 10 Minimalist Desk Setup Ideas for 2026" }
      ]
    }),
  },
  {
    name: "Display Leaderboard Banner",
    slug: "display-ad-leaderboard",
    domain: "MARKETING" as CategoryDomain,
    description: "Standard IAB 728x90 horizontal web header banners for Google Display & programmatic ads.",
    defaultWidth: 728,
    defaultHeight: 90,
    creditCostGen: 1,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "adCopy", label: "Concise Banner Copy", type: "text", required: true, placeholder: "e.g., Deploy AI Agents in Minutes. Try Free ->" }
      ]
    }),
  },
  {
    name: "Display Medium Rectangle",
    slug: "display-ad-medium-rectangle",
    domain: "MARKETING" as CategoryDomain,
    description: "Standard IAB 300x250 sidebar and in-content display banners with clear CTA buttons.",
    defaultWidth: 300,
    defaultHeight: 250,
    creditCostGen: 1,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "bannerHeadline", label: "Headline & Offer", type: "text", required: true, placeholder: "e.g., Boost Website Conversion by 35%" }
      ]
    }),
  },
  {
    name: "Display Wide Skyscraper",
    slug: "display-ad-skyscraper",
    domain: "MARKETING" as CategoryDomain,
    description: "Standard IAB 160x600 vertical sidebar display ads engineered for continuous scrolling visibility.",
    defaultWidth: 160,
    defaultHeight: 600,
    creditCostGen: 1,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "verticalCopy", label: "Vertical Ad Copy", type: "textarea", required: true, placeholder: "Short bullet points highlighting core features." }
      ]
    }),
  },
  {
    name: "Email Newsletter Banner",
    slug: "email-newsletter-header",
    domain: "MARKETING" as CategoryDomain,
    description: "Branded email header graphics, announcement banners, and promotional hero cards.",
    defaultWidth: 600,
    defaultHeight: 400,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "emailSubject", label: "Newsletter Edition / Topic", type: "text", required: true, placeholder: "e.g., The AI Weekly Issue #42: Autonomous Design" }
      ]
    }),
  },
  {
    name: "Pitch Deck & Slide",
    slug: "pitch-deck-slide",
    domain: "MARKETING" as CategoryDomain,
    description: "16:9 presentation slides for investor pitch decks, sales keynotes, and product demos.",
    defaultWidth: 1920,
    defaultHeight: 1080,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "slideRole", label: "Slide Function", type: "select", required: true, options: ["Title & Vision Cover", "Problem & Solution Definition", "Market Size (TAM/SAM/SOM)", "Product Demo / Features", "Financial Traction & Roadmap"] },
        { id: "keyPoints", label: "Bullet Points / Content", type: "textarea", required: true, placeholder: "Enter the key facts, metrics, or argument for this slide." }
      ]
    }),
  },
  {
    name: "Vertical Infographic",
    slug: "infographic-vertical",
    domain: "MARKETING" as CategoryDomain,
    description: "Data-driven flowcharts, timeline breakdowns, and step-by-step educational diagrams.",
    defaultWidth: 1080,
    defaultHeight: 2400,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "infographicTitle", label: "Infographic Title", type: "text", required: true, placeholder: "e.g., 5 Stages of the Customer Lifecycle" },
        { id: "stepsData", label: "Steps / Data Points", type: "textarea", required: true, placeholder: "List 4-6 distinct steps or statistics to visualize." }
      ]
    }),
  },
  {
    name: "Digital Event Flyer",
    slug: "digital-flyer-poster",
    domain: "MARKETING" as CategoryDomain,
    description: "Conference flyers, digital posters, and webinar invitation graphics (8.5x11 ratio).",
    defaultWidth: 1275,
    defaultHeight: 1650,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "eventName", label: "Event Name & Date", type: "text", required: true, placeholder: "e.g., AI Design Summit 2026 — October 15th" },
        { id: "speakersLocation", label: "Speakers & Location/Link", type: "textarea", required: true, placeholder: "Details on keynote speakers and registration URL." }
      ]
    }),
  },
  {
    name: "E-Book & Report Cover",
    slug: "ebook-whitepaper-cover",
    domain: "MARKETING" as CategoryDomain,
    description: "Professional lead magnet covers, annual reports, and technical whitepaper title pages.",
    defaultWidth: 1600,
    defaultHeight: 2560,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "bookTitle", label: "Book / Report Title", type: "text", required: true, placeholder: "e.g., The State of Autonomous Code Generation" },
        { id: "authorName", label: "Author / Company", type: "text", required: true, placeholder: "e.g., Antigravity Research Lab" }
      ]
    }),
  },
  {
    name: "Podcast Cover Art",
    slug: "podcast-cover-art",
    domain: "MARKETING" as CategoryDomain,
    description: "Apple Podcasts and Spotify album graphics with punchy typography and distinct brand icons.",
    defaultWidth: 3000,
    defaultHeight: 3000,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "podcastTitle", label: "Podcast Name", type: "text", required: true, placeholder: "e.g., The Vibe Code Hour" },
        { id: "hostInfo", label: "Hosted by / Tagline", type: "text", required: false, placeholder: "e.g., Conversations with Top AI Architects" }
      ]
    }),
  },
  {
    name: "Product Hunt Gallery Image",
    slug: "product-hunt-launch-gallery",
    domain: "MARKETING" as CategoryDomain,
    description: "Launch day hero slides and feature showcase banners for top Product Hunt visibility.",
    defaultWidth: 1270,
    defaultHeight: 760,
    creditCostGen: 2,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "launchHeadline", label: "Product Hook for Product Hunt", type: "text", required: true, placeholder: "e.g., Design Websites with AI in 60 Seconds" },
        { id: "keyBadge", label: "Special Badge Text", type: "text", required: false, placeholder: "e.g., #1 Product of the Day Target" }
      ]
    }),
  },
  {
    name: "App Store Screenshot Frame",
    slug: "app-store-screenshot",
    domain: "MARKETING" as CategoryDomain,
    description: "Framed iOS and Android app preview slides with bold benefit captions above mobile mockups.",
    defaultWidth: 1284,
    defaultHeight: 2778,
    creditCostGen: 3,
    creditCostRegen: 1,
    wizardSchema: JSON.stringify({
      questions: [
        { id: "screenshotCaption", label: "Top Caption / Benefit", type: "text", required: true, placeholder: "e.g., Track Your Entire Portfolio in One Tap" },
        { id: "screenFeature", label: "Feature Highlighted", type: "text", required: true, placeholder: "e.g., Real-time crypto & stock breakdown chart" }
      ]
    }),
  },
];

const app = new Hono()
  .get(
    "/",
    verifyAuth(),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const domainParam = c.req.query("domain") as CategoryDomain | undefined;

      // Auto-seed if database has 0 categories so app works immediately
      const existingCount = await db.select().from(designCategories);
      if (existingCount.length === 0) {
        await db.insert(designCategories).values(INITIAL_CATEGORIES);
      }

      const query = db
        .select()
        .from(designCategories)
        .where(
          domainParam
            ? eq(designCategories.domain, domainParam)
            : eq(designCategories.isActive, true)
        )
        .orderBy(asc(designCategories.name));

      const data = await query;
      return c.json({ data });
    }
  )
  .get(
    "/:idOrSlug",
    verifyAuth(),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const idOrSlug = c.req.param("idOrSlug");

      const [category] = await db
        .select()
        .from(designCategories)
        .where(
          or(
            eq(designCategories.id, idOrSlug),
            eq(designCategories.slug, idOrSlug)
          )
        );

      if (!category) {
        return c.json({ error: "Category not found" }, 404);
      }

      return c.json({ data: category });
    }
  )
  .post(
    "/seed",
    verifyAuth(),
    async (c) => {
      const auth = c.get("authUser");
      if (!auth.token?.id) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      // Check if categories exist; if so, update or insert missing ones
      const existing = await db.select().from(designCategories);
      const existingSlugs = new Set(existing.map((cat) => cat.slug));

      const newCategories = INITIAL_CATEGORIES.filter((cat) => !existingSlugs.has(cat.slug));

      if (newCategories.length > 0) {
        await db.insert(designCategories).values(newCategories);
      }

      const allCategories = await db.select().from(designCategories).orderBy(asc(designCategories.name));
      return c.json({ data: allCategories, seededCount: newCategories.length });
    }
  );

export default app;
