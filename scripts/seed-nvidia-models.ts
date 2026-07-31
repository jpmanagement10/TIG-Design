import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function seedNvidiaModels() {
  console.log("🚀 Starting NVIDIA Models & AI Gateway Registry Seeding...");
  console.log("DATABASE_URL:", process.env.DATABASE_URL ? "Loaded" : "Missing");

  const { db } = await import("../src/db/drizzle");
  const { aiProviders, aiModels, aiTaskTypes, aiModelRoutes } = await import("../src/db/schema");
  const { eq } = await import("drizzle-orm");

  // 1. Ensure NVIDIA NIM Provider Record
  let [nvidiaProvider] = await db.select().from(aiProviders).where(eq(aiProviders.slug, "nvidia-nim"));
  if (!nvidiaProvider) {
    [nvidiaProvider] = await db.insert(aiProviders).values({
      name: "NVIDIA NIM",
      slug: "nvidia-nim",
      apiEndpoint: "https://integrate.api.nvidia.com/v1",
      apiKeyEnvVariable: "NVIDIA_NIM_API_KEY",
      isActive: true,
    }).returning();
    console.log("✅ Created NVIDIA NIM provider record.");
  } else {
    console.log("ℹ️ NVIDIA NIM provider record already exists.");
  }

  // 2. Define Model Metadata List
  const modelsToSeed = [
    {
      modelIdentifier: "nvidia/nemotron-3-ultra-550b-a55b",
      displayName: "Nemotron 3 Ultra 550B",
      contextWindow: 16384,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "nvidia/nemotron-nano-omni",
      displayName: "Nemotron Nano Omni",
      contextWindow: 4096,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
      displayName: "Nemotron Nano Omni Reasoning",
      contextWindow: 65536,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "nvidia/nemoretriever-page-elements-v2",
      displayName: "NemoRetriever Page Elements v2",
      contextWindow: 4096,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "nvidia/nemotron-ocr-v2",
      displayName: "Nemotron OCR v2",
      contextWindow: 8192,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "nvidia/nemotron-3-embed-1b",
      displayName: "Nemotron Embed",
      contextWindow: 1024,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "nvidia/llama-nemotron-rerank-vl-1b-v2",
      displayName: "Llama Nemotron Rerank VL 1B v2",
      contextWindow: 1024,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "deepseek-ai/deepseek-v4-flash",
      displayName: "DeepSeek V4 Flash",
      contextWindow: 16384,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "deepseek-ai/deepseek-v4-pro",
      displayName: "DeepSeek V4 Pro",
      contextWindow: 16384,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "meta/llama-3.3-70b-instruct",
      displayName: "Llama 3.3 70B Instruct",
      contextWindow: 4096,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "stabilityai/stable-diffusion-3-5-large",
      displayName: "Stability AI SD 3.5 Large",
      contextWindow: 1024,
      costPer1kTokens: 0.0,
    },
    {
      modelIdentifier: "qwen/qwen-image",
      displayName: "Qwen Image",
      contextWindow: 1024,
      costPer1kTokens: 0.0,
    },
  ];

  const modelMap = new Map<string, string>();

  for (const m of modelsToSeed) {
    let [existing] = await db.select().from(aiModels).where(eq(aiModels.modelIdentifier, m.modelIdentifier));
    if (!existing) {
      [existing] = await db.insert(aiModels).values({
        providerId: nvidiaProvider.id,
        modelIdentifier: m.modelIdentifier,
        displayName: m.displayName,
        contextWindow: m.contextWindow,
        costPer1kTokens: m.costPer1kTokens,
      }).returning();
      console.log(`✅ Seeded model: ${m.displayName} (${m.modelIdentifier})`);
    } else {
      console.log(`ℹ️ Model already exists: ${m.displayName}`);
    }
    modelMap.set(m.modelIdentifier, existing.id);
  }

  // 3. Define & Seed Task Types + Model Routes
  const routeMappings = [
    { taskCode: "REQUIREMENT_PLANNING", primary: "nvidia/nemotron-3-ultra-550b-a55b", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "WIREFRAME_PLANNING", primary: "nvidia/nemotron-3-ultra-550b-a55b", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "ORCHESTRATION", primary: "nvidia/nemotron-3-ultra-550b-a55b", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "REQUIREMENT_ANALYSIS", primary: "nvidia/nemotron-3-ultra-550b-a55b", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "AI_CONCEPT_GENERATION", primary: "nvidia/nemotron-3-ultra-550b-a55b", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "SCREENSHOT_ANALYSIS", primary: "nvidia/nemotron-nano-omni", fallback: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning" },
    { taskCode: "WIREFRAME_ANALYSIS", primary: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning", fallback: "nvidia/nemotron-nano-omni" },
    { taskCode: "PAGE_ELEMENT_DETECTION", primary: "nvidia/nemoretriever-page-elements-v2", fallback: "nvidia/nemotron-nano-omni" },
    { taskCode: "PDF_ANALYSIS", primary: "nvidia/nemotron-ocr-v2", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "TEXT_EXTRACTION", primary: "nvidia/nemotron-ocr-v2", fallback: "meta/llama-3.3-70b-instruct" },
    { taskCode: "SEMANTIC_SEARCH", primary: "nvidia/nemotron-3-embed-1b" },
    { taskCode: "TEMPLATE_RETRIEVAL", primary: "nvidia/nemotron-3-embed-1b" },
    { taskCode: "COMPONENT_SEARCH", primary: "nvidia/nemotron-3-embed-1b" },
    { taskCode: "MULTIMODAL_RERANK", primary: "nvidia/llama-nemotron-rerank-vl-1b-v2" },
    { taskCode: "REACT_COMPONENT_GENERATION", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "CODE_GENERATION", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "UI_GENERATION", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "EDITOR_GENERATE", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "REGEN_SECTION", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "COMPLEX_UI_GENERATION", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "UI_REFACTORING", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "CODE_REVIEW", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "COPYWRITING", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "SEO_GENERATION", primary: "meta/llama-3.3-70b-instruct", fallback: "nvidia/nemotron-3-ultra-550b-a55b" },
    { taskCode: "IMAGE_GENERATION", primary: "stabilityai/stable-diffusion-3-5-large", fallback: "qwen/qwen-image" },
    { taskCode: "ILLUSTRATIONS", primary: "qwen/qwen-image", fallback: "stabilityai/stable-diffusion-3-5-large" },
  ];

  for (const r of routeMappings) {
    let [taskType] = await db.select().from(aiTaskTypes).where(eq(aiTaskTypes.taskCode, r.taskCode));
    if (!taskType) {
      [taskType] = await db.insert(aiTaskTypes).values({
        taskCode: r.taskCode,
        description: `NVIDIA task type for ${r.taskCode}`,
      }).returning();
    }

    const primaryModelId = modelMap.get(r.primary);
    const fallbackModelId = r.fallback ? modelMap.get(r.fallback) : undefined;

    if (primaryModelId) {
      await db.delete(aiModelRoutes).where(eq(aiModelRoutes.taskTypeId, taskType.id));
      await db.insert(aiModelRoutes).values({
        taskTypeId: taskType.id,
        primaryModelId,
        fallbackModelId: fallbackModelId || null,
        isActive: true,
      });
      console.log(`✅ Upserted Database Route: ${r.taskCode} → Primary: ${r.primary} ${r.fallback ? `(Fallback: ${r.fallback})` : ""}`);
    }
  }

  console.log("🎉 NVIDIA Models & DB Routes Seeding Completed Successfully!");
  process.exit(0);
}

seedNvidiaModels().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
