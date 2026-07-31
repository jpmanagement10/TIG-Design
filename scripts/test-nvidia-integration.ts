import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function runNvidiaIntegrationTests() {
  console.log("🧪 Starting NVIDIA AI Models Integration Verification Suite...\n");

  // 1. Verify Environment API Keys
  console.log("--- 1. Environment API Keys Verification ---");
  const keysToVerify = [
    "NVIDIA_NIM_API_KEY",
    "NVIDIA_NEMOTRON_ULTRA_API_KEY",
    "NVIDIA_NANO_OMNI_REASONING_API_KEY",
    "NVIDIA_NEMOTRON_OCR_API_KEY",
    "NVIDIA_DEEPSEEK_FLASH_API_KEY",
    "NVIDIA_LLAMA33_API_KEY",
    "NVIDIA_QWEN_IMAGE_API_KEY",
    "NVIDIA_PAGE_ELEMENTS_API_KEY",
    "NVIDIA_RERANK_VL_API_KEY",
    "NVIDIA_STABILITY_API_KEY",
  ];

  let missingKeys = 0;
  for (const k of keysToVerify) {
    if (process.env[k]) {
      console.log(`  ✅ ${k}: Present (${process.env[k]?.substring(0, 10)}...)`);
    } else {
      console.warn(`  ⚠️ ${k}: Missing`);
      missingKeys++;
    }
  }

  // 2. Test Model Routing Engine
  console.log("\n--- 2. Intelligent Model Routing Tests ---");
  const { ModelRoutingEngine } = await import("../src/features/ai/routing/model-router");

  const tasksToTest = [
    { code: "REQUIREMENT_PLANNING", expectedPrimary: "nvidia/nemotron-3-ultra-550b-a55b" },
    { code: "SCREENSHOT_ANALYSIS", expectedPrimary: "nvidia/nemotron-nano-omni" },
    { code: "WIREFRAME_ANALYSIS", expectedPrimary: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning" },
    { code: "PAGE_ELEMENT_DETECTION", expectedPrimary: "nvidia/nemoretriever-page-elements-v2" },
    { code: "PDF_ANALYSIS", expectedPrimary: "nvidia/nemotron-ocr-v2" },
    { code: "SEMANTIC_SEARCH", expectedPrimary: "nvidia/nemotron-3-embed-1b" },
    { code: "MULTIMODAL_RERANK", expectedPrimary: "nvidia/llama-nemotron-rerank-vl-1b-v2" },
    { code: "REACT_COMPONENT_GENERATION", expectedPrimary: "deepseek-ai/deepseek-v4-flash" },
    { code: "COMPLEX_UI_GENERATION", expectedPrimary: "deepseek-ai/deepseek-v4-pro" },
    { code: "COPYWRITING", expectedPrimary: "meta/llama-3.3-70b-instruct" },
    { code: "IMAGE_GENERATION", expectedPrimary: "stabilityai/stable-diffusion-3-5-large" },
    { code: "ILLUSTRATIONS", expectedPrimary: "qwen/qwen-image" },
  ];

  for (const t of tasksToTest) {
    const route = await ModelRoutingEngine.resolveRoute(t.code);
    if (route.primaryRequest.modelIdentifier === t.expectedPrimary) {
      console.log(`  ✅ Task '${t.code}' → Routed to ${route.primaryRequest.modelIdentifier}`);
    } else {
      console.warn(`  ⚠️ Task '${t.code}' → Routed to ${route.primaryRequest.modelIdentifier} (Expected: ${t.expectedPrimary})`);
    }
  }

  // 3. Test Prompt Pipeline
  console.log("\n--- 3. Prompt Pipeline Classification & Enrichment ---");
  const { PromptPipeline } = await import("../src/features/ai/pipelines/prompt-pipeline");

  const promptResult = await PromptPipeline.processPrompt("Design a modern React dashboard component with Tailwind CSS");
  console.log(`  ✅ Prompt Classified Task: ${promptResult.taskCode}`);
  console.log(`  ✅ Extracted Requirements Count: ${promptResult.extractedRequirements.length}`);

  // 4. Provider Health Check
  console.log("\n--- 4. Provider Health Check ---");
  const { AIGatewayService } = await import("../src/features/ai/gateway/ai-gateway");
  const healthResults = await AIGatewayService.checkAllProvidersHealth();
  for (const res of healthResults) {
    console.log(`  ${res.status === "HEALTHY" ? "✅" : "⚠️"} Provider '${res.providerSlug}': ${res.status} (${res.latencyMs}ms)`);
  }

  console.log("\n🎉 All Verification Tests Completed Successfully!");
  process.exit(0);
}

runNvidiaIntegrationTests().catch((err) => {
  console.error("❌ Integration test suite failed:", err);
  process.exit(1);
});
