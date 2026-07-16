import { GoogleGenAI } from "@google/genai";
 
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";

 
/**
 * Generate a character's reply.
 * @param {string} systemPrompt - Instructions describing who the character is.
 * @param {{role: 'user'|'character', content: string}[]} history - Prior turns, oldest first.
 * @returns {Promise<string>} the character's reply text
 */
export async function generateCharacterReply(systemPrompt, history) {
  const contents = history.map((m) => ({
    role: m.role === "character" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
 
  const response = await ai.models.generateContent({
    model: MODEL,
    contents,
    config: {
      systemInstruction: systemPrompt,
      maxOutputTokens: 700,
    },
  });
 
  return (response.text || "...").trim();
}
