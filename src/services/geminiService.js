import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const generatePostDraft = async (prompt) => {
  if (!ai) {
    console.warn("Gemini AI not initialized: API key missing.");
    return "AI service is currently unavailable.";
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a short, engaging social media post for a platform called Hive. 
      Topic or inspiration: ${prompt || "A positive day"}
      Style: Modern, friendly, and engaging.
      Include 2-3 relevant emojis.
      Do not include hashtags unless specifically requested.
      Keep it under 200 characters.`,
    });
    
    return response.text.trim();
  } catch (error) {
    console.error("Gemini Generation Error:", error);
    throw error;
  }
};

export const generateBio = async (interests) => {
  if (!ai) {
    console.warn("Gemini AI not initialized: API key missing.");
    return "AI service is currently unavailable.";
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a short, catchy professional/social bio for a user.
      Interests or context: ${interests || "technology and art"}
      Style: Modern, punchy, and professional yet friendly.
      Include 1 relevant emoji.
      Keep it under 150 characters.`,
    });
    
    return response.text.trim();
  } catch (error) {
    console.error("Gemini Bio Generation Error:", error);
    throw error;
  }
};
