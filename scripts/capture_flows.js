const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const outputDir = path.resolve('c:/Users/developer/OneDrive/Desktop/vibe code projets/TigDesign/docs/platform-audit/screenshots');

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

(async () => {
  console.log('Launching browser for authenticated flow capture...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  try {
    // 1. Auth Flow
    console.log('[Flow 1] Capturing Sign In Screen...');
    await page.goto('http://localhost:3000/sign-in', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outputDir, 'flow-auth-01-signin.png'), fullPage: true });

    console.log('[Flow 1] Capturing Sign Up Screen...');
    await page.goto('http://localhost:3000/sign-up', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(outputDir, 'flow-auth-02-signup.png'), fullPage: true });

    // Perform Login
    console.log('[Flow 1] Logging in as admin@tigdesign.com...');
    await page.goto('http://localhost:3000/sign-in', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', 'admin@tigdesign.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForTimeout(3000);

    // 2. Dashboard Flow
    console.log('[Flow 2] Capturing Authenticated Dashboard Home...');
    await page.goto('http://localhost:3000/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-customer-01-dashboard.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'dashboard-home-desktop.png'), fullPage: true });

    // 3. AI Wizard & Concepts Flow
    console.log('[Flow 3] Capturing AI Requirement Wizard...');
    await page.goto('http://localhost:3000/wizard/web-app-modal-dialog', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-customer-03-wizard-category.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'wizard-category-desktop.png'), fullPage: true });

    console.log('[Flow 3] Capturing AI Concept Showcase Gallery...');
    await page.goto('http://localhost:3000/concepts/gen-1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-customer-06-concept-gallery.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'concept-preview-desktop.png'), fullPage: true });

    // 4. Canvas Editor Flow
    console.log('[Flow 4] Capturing Fabric.js Canvas Studio Workspace...');
    await page.goto('http://localhost:3000/editor/3fb3953b-bb3f-402c-9b1d-d144d85058c1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000);
    await page.screenshot({ path: path.join(outputDir, 'flow-customer-07-canvas-editor.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'editor-workspace-desktop.png'), fullPage: true });

    // 5. Designer Workspace Flow
    console.log('[Flow 5] Capturing Designer Workspace Command Center...');
    await page.goto('http://localhost:3000/designer', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-designer-01-workspace.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'designer-workspace-desktop.png'), fullPage: true });

    // 6. Orders Flow
    console.log('[Flow 6] Capturing Orders Queue & Tracker...');
    await page.goto('http://localhost:3000/orders', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-orders-01-list.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'orders-list-desktop.png'), fullPage: true });

    await page.goto('http://localhost:3000/orders/order-demo-1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-orders-02-detail.png'), fullPage: true });

    // 7. Admin Control Center Flow
    console.log('[Flow 7] Capturing Admin Control Center User Management...');
    await page.goto('http://localhost:3000/admin', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-admin-01-users.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'admin-dashboard-desktop.png'), fullPage: true });

    // 8. Billing & Subscriptions Flow
    console.log('[Flow 8] Capturing Billing & Subscriptions Dashboard...');
    await page.goto('http://localhost:3000/billing', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(outputDir, 'flow-billing-01-overview.png'), fullPage: true });
    await page.screenshot({ path: path.join(outputDir, 'billing-page-desktop.png'), fullPage: true });

    console.log('Successfully captured all authenticated flow screenshots!');
  } catch (err) {
    console.error('Error during flow capture:', err);
  } finally {
    await browser.close();
  }
})();
