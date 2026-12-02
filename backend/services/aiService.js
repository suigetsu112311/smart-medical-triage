import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeSymptomWithGemini(symptomText) {
  console.log(
    `\n[AI Service] 開始呼叫 Google Gemini 分析主訴: "${symptomText}"`,
  );

  const prompt = `
你是一位專業的台灣急診檢傷分類 AI 助理。請分析以下病人的主訴，評估其情緒狀態、緊急程度分數 (1-10分，10分為最危急)、主要症狀摘要，以及給醫師的臨床建議。
病人主訴：「${symptomText}」
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          emotion: {
            type: Type.STRING,
            description: "病人情緒狀態，例如：恐慌、焦慮、平靜、痛苦",
          },
          urgency_score: {
            type: Type.INTEGER,
            description: "緊急程度分數 1 到 10",
          },
          summary: { type: Type.STRING, description: "給醫師看的簡短臨床摘要" },
          possible_condition: {
            type: Type.STRING,
            description: "可能風險提示，例如：疑似急性冠心症或肺栓塞",
          },
        },
        required: ["emotion", "urgency_score", "summary", "possible_condition"],
      },
    },
  });

  const result = JSON.parse(response.text);
  console.log("[AI Service] Gemini 回傳結果:", JSON.stringify(result, null, 2));
  return result;
}
