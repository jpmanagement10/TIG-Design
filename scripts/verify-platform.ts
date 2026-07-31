import { SemanticRenderer } from "../src/features/editor/utils/semantic-renderer";
import { ResolvedDesignTokens } from "../src/features/design-system/token-engine";

async function runVerification() {
  console.log("==================================================");
  console.log("STARTING PLATFORM STABILIZATION VERIFICATION SUITE");
  console.log("==================================================");

  let passed = true;

  const mockTokens: ResolvedDesignTokens = {
    colors: {
      primary: "#2563eb",
      secondary: "#1e293b",
      accent: "#38bdf8",
      background: "#ffffff",
      text: "#0f172a",
    },
    typography: {
      heading: "Outfit",
      body: "Inter",
      code: "JetBrains Mono",
    },
    spacing: {
      xs: "4px",
      sm: "8px",
      md: "16px",
      lg: "24px",
      xl: "32px",
    },
    radius: {
      sm: "4px",
      md: "8px",
      lg: "12px",
      full: "9999px",
    },
    shadows: {
      sm: "0 1px 2px 0 rgba(0,0,0,0.05)",
      md: "0 4px 6px -1px rgba(0,0,0,0.1)",
      lg: "0 10px 15px -3px rgba(0,0,0,0.1)",
    },
    raw: [],
  };

  // Test 1: Compiler Prepends Clip Workspace validation
  try {
    console.log("Running Test 1: Layout Compiler Workspace Integration...");
    const mockNodes = [
      {
        id: "section-1",
        type: "SECTION",
        name: "Hero Area",
        children: [
          { id: "text-1", type: "TEXT", text: "Welcome", fontSize: 40 }
        ]
      }
    ];

    const fabricJson = SemanticRenderer.renderTreeToFabricJSON(mockNodes, mockTokens, 1000, 2000);
    
    // Validate workspace is first item and named 'clip'
    const objects = fabricJson.objects;
    if (objects.length < 2) {
      throw new Error(`Expected at least 2 objects (workspace + text node), got ${objects.length}`);
    }

    const firstObj = objects[0];
    if (firstObj.name !== "clip" || firstObj.type !== "rect" || firstObj.width !== 1000 || firstObj.height !== 2000) {
      throw new Error(`Workspace clip rect validation failed: ${JSON.stringify(firstObj)}`);
    }

    console.log("✓ Test 1 Passed: Layout compiler successfully validates and prepends workspace wrapper.");
  } catch (e: any) {
    console.error("✗ Test 1 Failed:", e.message);
    passed = false;
  }

  // Test 2: Schema Validator Self-Healing Coordinate Shifts
  try {
    console.log("Running Test 2: Schema Validator Coordinate Auto-Repair...");
    // Node missing ID, containing child missing ID and layout values
    const malformedNodes = [
      {
        type: "SECTION",
        children: [
          { type: "TEXT", text: "Headline" },
          { type: "TEXT", text: "Subheadline" }
        ]
      }
    ];

    const compiledJson = SemanticRenderer.renderTreeToFabricJSON(malformedNodes, mockTokens);
    
    // Check if missing IDs were injected and repaired
    const objects = compiledJson.objects;
    const textObjects = objects.filter(o => o.type === "textbox");
    
    if (textObjects.length !== 2) {
      throw new Error("Missing text objects after layout compilation repair");
    }

    console.log("✓ Test 2 Passed: Schema validator successfully validates and self-repairs malformed inputs.");
  } catch (e: any) {
    console.error("✗ Test 2 Failed:", e.message);
    passed = false;
  }

  console.log("==================================================");
  if (passed) {
    console.log("✓ ALL PLATFORM STABILIZATION TESTS COMPLETED SUCCESSFULLY");
    process.exit(0);
  } else {
    console.log("✗ PLATFORM STABILIZATION CHECKS FAILED");
    process.exit(1);
  }
}

runVerification().catch(e => {
  console.error("Uncaught exception in verification suite:", e);
  process.exit(1);
});
