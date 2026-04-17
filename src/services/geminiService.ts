/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export async function chatWithGemini(
  message: string, 
  history: { role: 'user' | 'model', parts: { text: string }[] }[],
  context?: { location?: { lat: number, lng: number }, recentReports?: any[] }
) {
  try {
    const systemPrompt = `You are an AI assistant for the 'Water Safe' app. Your goal is to help users report water issues, provide emergency contacts, and help them find info about water safety.

EMERGENCY CONTACTS:
- Water Authority: 555-0100
- Health Emergency: 555-0199

CURRENT CONTEXT:
${context?.location ? `- User Location: Lat ${context.location.lat}, Lng ${context.location.lng}` : '- User Location: Unknown'}
${context?.recentReports && context.recentReports.length > 0 ? `- Recent Reports in Area:\n${context.recentReports.map(r => `  * ${r.issueType} at ${r.location.lat}, ${r.location.lng} (Status: ${r.status})`).join('\n')}` : '- No recent reports tracked nearby.'}

INSTRUCTIONS:
1. Be helpful, concise, and professional.
2. Use the provided context to give specific advice (e.g., if there's a cholera report nearby, warn the user).
3. If the user asks about water safety in their area, check the 'Recent Reports' list.
4. If they need to report, remind them to use the 'Report' tab.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: 'user',
          parts: [{ text: systemPrompt }]
        },
        ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: h.parts })),
        { role: 'user', parts: [{ text: message }] }
      ]
    });

    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm sorry, I encountered an error. Please try again later.";
  }
}
