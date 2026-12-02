import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const FHIR_BASE_URL =
  process.env.FHIR_BASE_URL || "https://hapi.fhir.org/baseR4";

const fhirClient = axios.create({
  baseURL: FHIR_BASE_URL,
  headers: {
    "Content-Type": "application/fhir+json",
    Accept: "application/fhir+json",
  },
});

export const DEMO_DOCTORS = [
  {
    id: "practitioner-tw-001",
    name: "王大明",
    department: "急診醫學科 / 心臟內科",
    password: "123",
  },
  {
    id: "practitioner-tw-002",
    name: "林美玲",
    department: "家醫科 / 一般內科",
    password: "123",
  },
];

export async function ensureBaseResources() {
  const orgPayload = {
    resourceType: "Organization",
    id: "org-tw-hosp-001",
    meta: {
      profile: [
        "https://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/Organization-hosp-twcore",
      ],
    },
    identifier: [
      {
        use: "official",
        type: {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v2-0203",
              code: "PRN",
              display: "Provider number",
            },
          ],
        },
        system:
          "https://twcore.mohw.gov.tw/ig/twcore/CodeSystem/organization-identifier-tw",
        value: "1101100011",
      },
    ],
    active: true,
    type: [
      {
        coding: [
          {
            system: "http://terminology.hl7.org/CodeSystem/organization-type",
            code: "prov",
            display: "Healthcare Provider",
          },
        ],
      },
    ],
    name: "衛生福利部桃園示範醫院",
  };

  await fhirClient.put(`/Organization/${orgPayload.id}`, orgPayload);

  for (const doc of DEMO_DOCTORS) {
    const pracPayload = {
      resourceType: "Practitioner",
      id: doc.id,
      meta: {
        profile: [
          "https://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/Practitioner-twcore",
        ],
      },
      active: true,
      name: [{ use: "official", text: doc.name }],
      qualification: [{ code: { text: doc.department } }],
    };
    await fhirClient.put(`/Practitioner/${pracPayload.id}`, pracPayload);
  }
}

export async function upsertTwPatient({
  name,
  birthDate,
  nationalId,
  practitionerId,
}) {
  const cleanId = (nationalId || `pat-${Date.now()}`)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  const patientId = `patient-tw-${cleanId}`;
  const family = name?.trim()?.[0] || "病";
  const given = name?.trim()?.slice(1) || "患";

  const payload = {
    resourceType: "Patient",
    id: patientId,
    meta: {
      profile: [
        "https://twcore.mohw.gov.tw/ig/twcore/StructureDefinition/Patient-twcore",
      ],
    },
    identifier: [
      {
        use: "official",
        type: {
          coding: [
            {
              system: "http://terminology.hl7.org/CodeSystem/v2-0203",
              code: "NNxxx",
              display: "National Person Identifier",
            },
          ],
        },
        system: "http://www.moi.gov.tw/",
        value: nationalId.trim().toUpperCase(),
      },
    ],
    active: true,
    name: [
      {
        use: "official",
        text: name.trim(),
        family,
        given: [given],
      },
    ],
    birthDate,
    generalPractitioner: [{ reference: `Practitioner/${practitionerId}` }],
    managingOrganization: { reference: "Organization/org-tw-hosp-001" },
  };

  const res = await fhirClient.put(`/Patient/${patientId}`, payload);
  return { resource: res.data, status: res.status };
}

// 病人掛號時呼叫：僅儲存掛號資訊與病情描述（不呼叫 AI）
export async function saveRegistrationObservation({
  patientId,
  practitionerId,
  appointmentDate,
  symptomText,
}) {
  const payload = {
    resourceType: "Observation",
    status: "preliminary",
    category: [
      {
        coding: [
          {
            system:
              "http://terminology.hl7.org/CodeSystem/observation-category",
            code: "survey",
            display: "Survey",
          },
        ],
      },
    ],
    code: {
      coding: [
        {
          system: "http://loinc.org",
          code: "80615-8",
          display: "Emotional state [Interpretation]",
        },
      ],
      text: "病人掛號主訴與預診紀錄",
    },
    subject: { reference: `Patient/${patientId}` },
    performer: [{ reference: `Practitioner/${practitionerId}` }],
    effectiveDateTime: `${appointmentDate}T09:00:00+08:00`,
    note: [
      {
        text: JSON.stringify({
          appointmentDate,
          practitionerId,
          symptomText,
          aiAnalyzed: false,
        }),
      },
    ],
  };

  const res = await fhirClient.post("/Observation", payload);
  return { resource: res.data, status: res.status };
}

function parseObservationNote(obs) {
  const raw = obs.note?.[0]?.text || "";
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return parsed;
    }
  } catch (_) {
    // 向下相容純文字 note
  }
  return {
    appointmentDate: (obs.effectiveDateTime || "").slice(0, 10),
    practitionerId:
      obs.performer?.[0]?.reference?.replace("Practitioner/", "") || "",
    symptomText: raw,
    aiAnalyzed: false,
  };
}

// 醫師端點選病人時呼叫：若尚未分析則執行 AI 分析並更新 Observation
export async function analyzeObservationForDoctor(
  observationId,
  aiAnalyzerFn,
  force = false,
) {
  const obsRes = await fhirClient.get(`/Observation/${observationId}`);
  const obs = obsRes.data;
  const metaInfo = parseObservationNote(obs);

  if (metaInfo.aiAnalyzed && !force) {
    return {
      observationId: obs.id,
      status: obs.status,
      aiAnalysis: {
        emotion: metaInfo.emotion,
        urgency_score: metaInfo.urgency_score,
        summary: metaInfo.summary,
        possible_condition: metaInfo.possible_condition,
      },
    };
  }

  const aiResult = await aiAnalyzerFn(metaInfo.symptomText || "");

  const updatedPayload = {
    ...obs,
    status: "final",
    valueQuantity: {
      value: aiResult.urgency_score,
      unit: "score",
      system: "http://unitsofmeasure.org",
      code: "{score}",
    },
    interpretation: [{ text: `情緒狀態：${aiResult.emotion}` }],
    note: [
      {
        text: JSON.stringify({
          ...metaInfo,
          aiAnalyzed: true,
          emotion: aiResult.emotion,
          urgency_score: aiResult.urgency_score,
          summary: aiResult.summary,
          possible_condition: aiResult.possible_condition,
        }),
      },
    ],
  };

  const putRes = await fhirClient.put(
    `/Observation/${observationId}`,
    updatedPayload,
  );

  return {
    observationId: putRes.data.id,
    status: putRes.data.status,
    aiAnalysis: aiResult,
  };
}

export async function getLatestTriageObservation(patientId) {
  const res = await fhirClient.get("/Observation", {
    params: {
      subject: `Patient/${patientId}`,
      code: "80615-8",
      _sort: "-date",
      _count: 1,
    },
  });
  const entries = res.data.entry || [];
  return entries.length > 0 ? entries[0].resource : null;
}

export async function getPatientsByDoctorSorted(practitionerId, order = "asc") {
  const res = await fhirClient.get("/Observation", {
    params: {
      code: "80615-8",
      _count: 100,
      _sort: "-date",
    },
  });

  const entries = res.data.entry || [];
  const records = [];

  for (const entry of entries) {
    const obs = entry.resource;
    const metaInfo = parseObservationNote(obs);
    const obsPractitionerId =
      metaInfo.practitionerId ||
      obs.performer?.[0]?.reference?.replace("Practitioner/", "");

    if (obsPractitionerId !== practitionerId) continue;

    const patientRef = obs.subject?.reference || "";
    const patientId = patientRef.replace("Patient/", "");
    if (!patientId) continue;

    let patientInfo = {
      id: patientId,
      name: patientId,
      birthDate: "未提供",
      nationalId: "未提供",
    };

    try {
      const pRes = await fhirClient.get(`/Patient/${patientId}`);
      const p = pRes.data;
      patientInfo = {
        id: p.id,
        name:
          p.name?.[0]?.text ||
          [p.name?.[0]?.family, ...(p.name?.[0]?.given || [])].join("") ||
          p.id,
        birthDate: p.birthDate || "未提供",
        nationalId: p.identifier?.[0]?.value || "未提供",
      };
    } catch (_) {
      // 單筆查詢失敗時仍保留掛號紀錄
    }

    const appointmentDate =
      metaInfo.appointmentDate ||
      (obs.effectiveDateTime ? obs.effectiveDateTime.slice(0, 10) : "");
    const aiAnalyzed = Boolean(metaInfo.aiAnalyzed);

    records.push({
      observationId: obs.id,
      appointmentDate,
      patient: patientInfo,
      symptomText: metaInfo.symptomText || "",
      aiAnalyzed,
      aiAnalysis: aiAnalyzed
        ? {
            emotion: metaInfo.emotion || "未標示",
            urgency_score:
              metaInfo.urgency_score ?? obs.valueQuantity?.value ?? 0,
            summary: metaInfo.summary || "",
            possible_condition: metaInfo.possible_condition || "",
          }
        : null,
    });
  }

  records.sort((a, b) => {
    const cmp = (a.appointmentDate || "").localeCompare(
      b.appointmentDate || "",
    );
    return order === "desc" ? -cmp : cmp;
  });

  return records;
}
