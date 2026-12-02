import express from "express";
import { getLatestTriageObservation } from "../services/fhirService.js";

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    services: [
      {
        hook: "patient-view",
        title: "AI 預診高風險警示服務",
        description: "開啟病歷時自動檢查最新預診情緒與緊急分數",
        id: "patient-triage-check",
        prefetch: {
          patient: "Patient/{{context.patientId}}",
        },
      },
    ],
  });
});

router.post("/patient-triage-check", async (req, res) => {
  const patientId = req.body?.context?.patientId;
  if (!patientId) {
    return res.status(400).json({ error: "缺少 context.patientId" });
  }

  try {
    const latestObs = await getLatestTriageObservation(patientId);

    if (!latestObs) {
      return res.json({ cards: [] });
    }

    const score = latestObs.valueQuantity?.value || 0;
    const cards = [];

    if (score >= 5) {
      cards.push({
        uuid: `card-${latestObs.id}`,
        summary: `🚨 高風險警示：AI 預診緊急評估分數 ${score}/10 分`,
        detail: "",
        indicator: "critical",
        source: {
          label: "TW-Smart-Triage AI 預診系統",
          url: "https://twcore.mohw.gov.tw/ig/twcore/",
        },
        suggestions: [
          {
            label: "優先安排心電圖 (ECG) 與生命徵象監測",
            uuid: "sug-ecg-01",
          },
        ],
      });
    } else {
      cards.push({
        uuid: `card-${latestObs.id}`,
        summary: `✅ 預診狀態穩定：緊急分數 ${score}/10 分`,
        detail: "",
        indicator: "info",
        source: {
          label: "TW-Smart-Triage AI 預診系統",
        },
      });
    }

    res.json({
      cards,
      observationMeta: {
        id: latestObs.id,
        status: latestObs.status,
        score,
      },
    });
  } catch (error) {
    console.error("❌ [CDS Hooks] 執行錯誤:", error.message);
    res.status(500).json({ error: error.message });
  }
});

export default router;
