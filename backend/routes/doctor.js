import express from "express";
import { analyzeSymptomWithGemini } from "../services/aiService.js";
import {
  DEMO_DOCTORS,
  ensureBaseResources,
  getPatientsByDoctorSorted,
  analyzeObservationForDoctor,
} from "../services/fhirService.js";

const router = express.Router();

router.post("/login", async (req, res) => {
  const { name, password } = req.body;

  if (!name?.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: "請輸入醫師姓名與密碼",
    });
  }

  const matched = DEMO_DOCTORS.find(
    (doc) => doc.name === name.trim() && doc.password === password,
  );

  if (!matched) {
    return res.status(401).json({
      success: false,
      message:
        "登入失敗：醫師姓名或密碼錯誤（測試帳密：王大明 / 123 或 林美玲 / 123）",
    });
  }

  try {
    await ensureBaseResources();
    res.json({
      success: true,
      message: `登入成功，歡迎 ${matched.name} 醫師`,
      doctor: {
        id: matched.id,
        name: matched.name,
        department: matched.department,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "登入成功但初始化 FHIR 基礎資源時發生錯誤",
      error: error.message,
    });
  }
});

router.get("/:doctorId/patients", async (req, res) => {
  const { doctorId } = req.params;
  const order = req.query.order === "desc" ? "desc" : "asc";

  try {
    const patients = await getPatientsByDoctorSorted(doctorId, order);
    res.json({
      success: true,
      order,
      patients,
    });
  } catch (error) {
    console.error(
      "❌ [Doctor Patients] 查詢失敗:",
      error.response?.data || error.message,
    );
    res.status(500).json({
      success: false,
      message: "無法取得掛號病人清單",
      error: error.message,
    });
  }
});

router.post("/observations/:observationId/ai-assist", async (req, res) => {
  const { observationId } = req.params;
  const force = Boolean(req.body?.force);

  try {
    const result = await analyzeObservationForDoctor(
      observationId,
      analyzeSymptomWithGemini,
      force,
    );
    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error(
      "❌ [AI Assist] 分析失敗:",
      error.response?.data || error.message,
    );
    res.status(500).json({
      success: false,
      message: "AI 輔助判斷執行失敗",
      error: error.message,
    });
  }
});

export default router;
