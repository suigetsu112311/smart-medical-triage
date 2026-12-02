import express from "express";
import {
  createTwOrganization,
  createTwPractitioner,
  createTwPatient,
} from "../services/fhirService.js";

const router = express.Router();

// 依序建立 Organization > Practitioner > Patient
router.post("/init-all", async (req, res) => {
  console.log("\n========================================");
  console.log("🚀 [Setup API] 開始執行 TW Core 基礎資源建立流程");
  console.log("========================================");

  try {
    // Step 1: Organization
    const orgResult = await createTwOrganization();

    // Step 2: Practitioner
    const pracResult = await createTwPractitioner();

    // Step 3: Patient (關聯上述兩者)
    const patResult = await createTwPatient(
      orgResult.resource.id,
      pracResult.resource.id,
    );

    console.log("✅ [Setup API] 所有基礎資源建立完成！\n");

    res.json({
      success: true,
      results: {
        organization: {
          id: orgResult.resource.id,
          name: orgResult.resource.name,
          status: `HTTP ${orgResult.status} (Active: ${orgResult.resource.active})`,
          profile: orgResult.resource.meta.profile[0],
        },
        practitioner: {
          id: pracResult.resource.id,
          name: pracResult.resource.name[0].text,
          status: `HTTP ${pracResult.status} (Active: ${pracResult.resource.active})`,
          profile: pracResult.resource.meta.profile[0],
        },
        patient: {
          id: patResult.resource.id,
          name: patResult.resource.name[0].text,
          status: `HTTP ${patResult.status} (Active: ${patResult.resource.active})`,
          profile: patResult.resource.meta.profile[0],
        },
      },
    });
  } catch (error) {
    console.error(
      "❌ [Setup API] 建立失敗:",
      error.response?.data || error.message,
    );
    res
      .status(500)
      .json({ success: false, error: error.response?.data || error.message });
  }
});

export default router;
