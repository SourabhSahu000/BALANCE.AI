import { GoogleGenerativeAI } from '@google/generative-ai';

let aiInstance: GoogleGenerativeAI | null = null;

export const getGeminiClient = (): GoogleGenerativeAI | null => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  if (!aiInstance) {
    aiInstance = new GoogleGenerativeAI(apiKey);
  }

  return aiInstance;
};

export const getGeminiStatus = (): { configured: boolean; apiKeyPresent: boolean } => {
  const apiKey = process.env.GEMINI_API_KEY;
  const apiKeyPresent = Boolean(apiKey && apiKey.trim().length > 0);
  return {
    configured: apiKeyPresent,
    apiKeyPresent
  };
};
