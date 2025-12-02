import { GoogleGenAI } from "@google/genai";
import { DailyRecord } from "../types";

const initGenAI = () => {
  if (!process.env.API_KEY) {
    console.warn("API Key missing");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzePerformance = async (records: DailyRecord[], month: string) => {
  const ai = initGenAI();
  if (!ai) return "API Key not configured.";

  const dataContext = records.map(r => 
    `Día ${r.date}: Meta $${r.targetUsd}, Real $${r.actualUsd} (${r.actualBs} Bs)`
  ).join('\n');

  const prompt = `
    Actúa como un experto analista financiero de la plataforma FINIX.
    Analiza el rendimiento del mes de ${month} basado en estos datos diarios:
    ${dataContext}

    Provee un resumen ejecutivo corto (máximo 1 párrafo) enfocado en el cumplimiento de metas y desviaciones importantes.
    El tono debe ser profesional, elegante y directo.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "No se pudo generar el análisis en este momento.";
  }
};