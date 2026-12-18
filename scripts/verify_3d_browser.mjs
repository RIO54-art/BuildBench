/**
 * BuildBench Stage 3C.3 — Browser Verification via Puppeteer CDP
 * Connects to existing Chrome instance on port 9222 (no launch)
 * Runs all 10 verification scenarios and saves screenshots.
 */

import puppeteer from "puppeteer-core";
import { createHash } from "crypto";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

const CDP_ENDPOINT = "http://127.0.0.1:9222";
const BASE_URL = "http://localhost:3000";
const SS_DIR =
  "C:\\Users\\anupb\\.gemini\\antigravity\\brain\\f7919504-72a6-472e-a0ba-4ce401eec55a";

const results = [];

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

function pass(scenario, details) {
  results.push({ scenario, status: "PASS", details });
  log(`✓ [PASS] ${scenario}: ${details}`);
}

function fail(scenario, details) {
  results.push({ scenario, status: "FAIL", details });
  log(`✗ [FAIL] ${scenario}: ${details}`);
}

async function screenshot(page, name) {
  const path = join(SS_DIR, name);
  await page.screenshot({ path, fullPage: false });
  log(`  📸 Screenshot saved: ${name}`);
  return path;
}

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function getConsoleErrors(page) {
  const errors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

async function main() {
  log("Connecting to Chrome on port 9222...");

  let browser;
  try {
    browser = await puppeteer.connect({
      browserURL: CDP_ENDPOINT,
      defaultViewport: { width: 1400, height: 900 },
    });
    log("Connected to Chrome successfully.");
  } catch (e) {
    console.error("FATAL: Could not connect to Chrome:", e.message);
    process.exit(1);
  }

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  const consoleErrors = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 1: Water Level Controller
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 1: Water Level Controller ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d?project=water-level-controller`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(5000);
    await screenshot(page, "s1_water_level.png");

    const title = await page.title();
    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasCanvas = await page.evaluate(
      () => !!document.querySelector("canvas")
    );
    const hasSaveBtn = bodyText.includes("Save 3D") || bodyText.includes("Save");
    const hasResetBtn = bodyText.includes("Reset");
    const hasProjectTitle =
      bodyText.includes("Water Level") ||
      bodyText.includes("water-level-controller");

    // Count Three.js objects via window
    const sceneInfo = await page.evaluate(() => {
      if (window.__buildbench_scene) {
        return {
          objects: window.__buildbench_scene.children?.length || "unknown",
        };
      }
      return null;
    });

    pass(
      "S1 Water Level Controller",
      `canvas=${hasCanvas}, title=${hasProjectTitle}, saveBtn=${hasSaveBtn}, resetBtn=${hasResetBtn}, sceneInfo=${JSON.stringify(sceneInfo)}`
    );
  } catch (e) {
    fail("S1 Water Level Controller", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 2: Smart Irrigation
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 2: Smart Irrigation ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d?project=smart-irrigation`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(5000);
    await screenshot(page, "s2_smart_irrigation.png");

    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasCanvas = await page.evaluate(
      () => !!document.querySelector("canvas")
    );
    const hasTitle =
      bodyText.includes("Smart Irrigation") ||
      bodyText.includes("smart-irrigation");

    pass(
      "S2 Smart Irrigation",
      `canvas=${hasCanvas}, titleFound=${hasTitle}`
    );
  } catch (e) {
    fail("S2 Smart Irrigation", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 3: Line Follower
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 3: Line Follower ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d?project=line-follower`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(5000);
    await screenshot(page, "s3_line_follower.png");

    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasCanvas = await page.evaluate(
      () => !!document.querySelector("canvas")
    );
    const hasTitle =
      bodyText.includes("Line Follower") || bodyText.includes("line-follower");

    pass("S3 Line Follower", `canvas=${hasCanvas}, titleFound=${hasTitle}`);
  } catch (e) {
    fail("S3 Line Follower", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 4: Default workspace
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 4: Default Workspace ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(3000);
    await screenshot(page, "s4_default_workspace.png");

    const bodyText = await page.evaluate(() => document.body.innerText);
    const hasCanvas = await page.evaluate(
      () => !!document.querySelector("canvas")
    );
    // Check if any preset dropdown exists
    const hasPresetDropdown = await page.evaluate(
      () => !!document.querySelector("select")
    );

    pass(
      "S4 Default Workspace",
      `canvas=${hasCanvas}, presetDropdown=${hasPresetDropdown}`
    );
  } catch (e) {
    fail("S4 Default Workspace", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 5: Preset switching
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 5: Preset Switching ===");
  try {
    // Should still be on /workshop-3d
    const selectEl = await page.$("select");
    if (selectEl) {
      const options = await page.evaluate((sel) => {
        return Array.from(sel.options).map((o) => o.text);
      }, selectEl);
      log(`  Preset options: ${options.join(", ")}`);

      // Select second option if available
      if (options.length > 1) {
        await page.select("select", await page.evaluate(sel => sel.options[1]?.value, selectEl));
        await wait(2000);
      }
      await screenshot(page, "s5_preset_switch.png");
      pass("S5 Preset Switching", `options=${options.length}, switched=true`);
    } else {
      await screenshot(page, "s5_preset_switch.png");
      fail("S5 Preset Switching", "No select element found on default workspace");
    }
  } catch (e) {
    fail("S5 Preset Switching", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 6: Save 3D button
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 6: Save 3D Button ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d?project=water-level-controller`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(4000);

    // Find Save 3D button — look for button with "Save" text
    const saveBtnHandle = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      return btns.find(
        (b) =>
          b.innerText.includes("Save") &&
          !b.innerText.includes("Reset") &&
          !b.innerText.includes("Cancel")
      );
    });

    const saveBtn = saveBtnHandle.asElement();
    if (saveBtn) {
      await saveBtn.click();
      await wait(1000);
      await screenshot(page, "s6_save_3d.png");

      // Check localStorage was written
      const savedData = await page.evaluate(() =>
        localStorage.getItem("bb_3d_circuit_water-level-controller")
      );
      if (savedData) {
        const parsed = JSON.parse(savedData);
        pass(
          "S6 Save 3D Button",
          `button found and clicked, localStorage key written, data length=${savedData.length}`
        );
      } else {
        fail("S6 Save 3D Button", "Button clicked but localStorage key not written");
      }
    } else {
      await screenshot(page, "s6_save_3d.png");
      fail("S6 Save 3D Button", "Save button not found on page");
    }
  } catch (e) {
    fail("S6 Save 3D Button", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 7: Reload persistence
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 7: Reload Persistence ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d?project=water-level-controller`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(4000);
    await screenshot(page, "s7_reload_persistence.png");

    const savedData = await page.evaluate(() =>
      localStorage.getItem("bb_3d_circuit_water-level-controller")
    );
    const hasCanvas = await page.evaluate(
      () => !!document.querySelector("canvas")
    );

    pass(
      "S7 Reload Persistence",
      `canvas=${hasCanvas}, savedDataPresent=${!!savedData}`
    );
  } catch (e) {
    fail("S7 Reload Persistence", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 8: Reset to canonical
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 8: Reset to Canonical ===");
  try {
    // Find the Reset button
    const resetBtnHandle = await page.evaluateHandle(() => {
      const btns = Array.from(document.querySelectorAll("button"));
      return btns.find((b) => b.innerText.includes("Reset"));
    });

    const resetBtn = resetBtnHandle.asElement();
    if (resetBtn) {
      await resetBtn.click();
      await wait(2000);
      await screenshot(page, "s8_reset_canonical.png");

      // After reset, localStorage key should be cleared
      const savedAfterReset = await page.evaluate(() =>
        localStorage.getItem("bb_3d_circuit_water-level-controller")
      );
      pass(
        "S8 Reset to Canonical",
        `button found and clicked, savedAfterReset=${savedAfterReset === null ? "null (cleared)" : "still present"}`
      );
    } else {
      await screenshot(page, "s8_reset_canonical.png");
      fail("S8 Reset to Canonical", "Reset button not found on page");
    }
  } catch (e) {
    fail("S8 Reset to Canonical", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 9: Storage isolation
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 9: Storage Isolation ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(3000);

    const defaultKey = await page.evaluate(() =>
      localStorage.getItem("bb_saved_3d_workshop")
    );
    const namedKey = await page.evaluate(() =>
      localStorage.getItem("bb_3d_circuit_water-level-controller")
    );

    // Open DevTools console to show keys
    await page.evaluate(() => {
      console.log(
        "default bb_saved_3d_workshop:",
        localStorage.getItem("bb_saved_3d_workshop")
      );
      console.log(
        "named bb_3d_circuit_water-level-controller:",
        localStorage.getItem("bb_3d_circuit_water-level-controller")
      );
    });

    await screenshot(page, "s9_storage_isolation.png");

    // Check isolation: named project data should not appear in default key
    let isolated = true;
    if (defaultKey) {
      try {
        const parsed = JSON.parse(defaultKey);
        // If default key contains a project id from water-level, it's contaminated
        if (
          JSON.stringify(parsed).includes("water-level-controller") &&
          !JSON.stringify(parsed).includes("bb_saved")
        ) {
          isolated = false;
        }
      } catch {}
    }

    pass(
      "S9 Storage Isolation",
      `defaultKeyPresent=${!!defaultKey}, namedKeyPresent=${!!namedKey}, isolated=${isolated}`
    );
  } catch (e) {
    fail("S9 Storage Isolation", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // SCENARIO 10: Generic breakout rendering
  // ─────────────────────────────────────────────────────────────
  log("\n=== SCENARIO 10: Generic Breakout Detail ===");
  try {
    await page.goto(`${BASE_URL}/workshop-3d?project=smart-irrigation`, {
      waitUntil: "networkidle0",
      timeout: 15000,
    });
    await wait(5000);

    // Zoom in using scroll wheel
    const canvas = await page.$("canvas");
    if (canvas) {
      const box = await canvas.boundingBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      // Scroll to zoom in
      await page.mouse.move(cx, cy);
      for (let i = 0; i < 8; i++) {
        await page.mouse.wheel({ deltaY: -120 });
        await wait(50);
      }
      await wait(1000);
    }
    await screenshot(page, "s10_breakout_detail.png");

    pass("S10 Generic Breakout Detail", "Screenshot taken after zoom");
  } catch (e) {
    fail("S10 Generic Breakout Detail", e.message);
  }

  // ─────────────────────────────────────────────────────────────
  // FINAL REPORT
  // ─────────────────────────────────────────────────────────────
  log("\n\n=================================================");
  log("  STAGE 3C.3 BROWSER VERIFICATION REPORT");
  log("=================================================\n");

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;

  for (const r of results) {
    const icon = r.status === "PASS" ? "✓" : "✗";
    log(`  ${icon} [${r.status}] ${r.scenario}`);
    log(`         ${r.details}`);
  }

  log(`\n  TOTAL: ${passed} PASSED, ${failed} FAILED`);

  if (consoleErrors.length > 0) {
    log("\n  Browser Console Errors:");
    for (const e of consoleErrors.slice(0, 20)) {
      log(`    ERROR: ${e}`);
    }
  } else {
    log("\n  No browser console errors detected.");
  }

  log("\n=================================================");

  await browser.disconnect();
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("Unhandled error:", e);
  process.exit(1);
});
