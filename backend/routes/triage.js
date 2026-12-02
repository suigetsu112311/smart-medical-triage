import express from "express";
import {
  DEMO_DOCTORS,
  ensureBaseResources,
  upsertTwPatient,
  saveRegistrationObservation,
} from "../services/fhirService.js";

const router = express.Router();

router.get("/doctors", (req, res) => {
  res.json({
    doctors: DEMO_DOCTORS.map(({ id, name, department }) => ({
      id,
      name,
      department,
    })),
  });
});

router.post("/register", async (req, res) => {
  const { appointmentDate, practitionerId, patient, symptomText } = req.body;

  if (
    !appointmentDate ||
    !practitionerId ||
    !patient?.name ||
    !patient?.birthDate ||
    !patient?.nationalId ||
    !symptomText?.trim()
  ) {
    return res.status(400).json({
      success: false,
      message:
        "請完整填寫看診日期、醫師、個人資料（姓名、出生年月日、身分證字號）與病情描述",
    });
  }

  try {
    await ensureBaseResources();

    const patRes = await upsertTwPatient({
      name: patient.name,
      birthDate: patient.birthDate,
      nationalId: patient.nationalId,
      practitionerId,
    });

    const obsRes = await saveRegistrationObservation({
      patientId: patRes.resource.id,
      practitionerId,
      appointmentDate,
      symptomText: symptomText.trim(),
    });

    const doctor = DEMO_DOCTORS.find((d) => d.id === practitionerId);

    res.json({
      success: true,
      registration: {
        appointmentDate,
        doctorName: doctor?.name || practitionerId,
        department: doctor?.department || "",
        patientId: patRes.resource.id,
        patientName: patient.name,
        observationId: obsRes.resource.id,
      },
    });
  } catch (error) {
    console.error(
      "❌ [Register] 掛號失敗:",
      error.response?.data || error.message,
    );
    res.status(500).json({
      success: false,
      message: "掛號失敗，請稍後再試",
      error: error.response?.data || error.message,
    });
  }
});

export default router;
