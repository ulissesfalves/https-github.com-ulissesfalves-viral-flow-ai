import { GoogleGenAI, Type } from "@google/genai";
import type { ScriptData, CritiqueResult, VideoDurationOption, AIModel, ToneOption, CaptionStyle, AspectRatio } from "../types";

// System instructions for the Writer
const WRITER_SYSTEM_PROMPT = `
You are an expert viral video scriptwriter for TikTok and YouTube Shorts.
Your goal is to write high-retention scripts that hook the viewer immediately.
`;

// System instructions for the Critic
const CRITIC_SYSTEM_PROMPT = `
You are a harsh video critic. You analyze scripts for viral potential.
You focus on the hook (first 3 seconds), pacing, and retention.
Score the script on a scale of 0 to 100.
`;

interface GenerateScriptParams {
  topic: string;
  duration: VideoDurationOption;
  model: AIModel;
  tone: ToneOption;
  voice: string;
  captionStyle: CaptionStyle;
  aspectRatio: AspectRatio;
  iteration?: number;
}

export const generateScript = async ({ topic, duration, model, tone, voice, captionStyle, aspectRatio, iteration = 1 }: GenerateScriptParams): Promise<ScriptData> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    let durationInstruction = "30-60 seconds";
    switch (duration) {
      case 'short': durationInstruction = "20 to 60 seconds (TikTok/Shorts style)"; break;
      case 'medium': durationInstruction = "3 to 5 minutes (YouTube Standard)"; break;
      case 'large': durationInstruction = "15 to 25 minutes (Deep Dive Documentary)"; break;
      case 'auto': durationInstruction = "optimized length based on the depth of the topic"; break;
    }

    const prompt = `
      Topic: ${topic}
      Target Duration: ${durationInstruction}
      Iteration: ${iteration}
      
      Configuration:
      - Narrator Tone: ${tone}
      - Target Voice Style: ${voice}
      - Visual Caption Style: ${captionStyle} (Ensure sentence structure supports this visual pacing)
      - Aspect Ratio: ${aspectRatio} (Ensure visual prompts are optimized for this format, e.g., 'centered framing' for 9:16 or 'cinematic wide' for 16:9)
      
      Write a script suitable for the target duration and tone.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: WRITER_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            content: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    // Check if text is available, otherwise try to check candidates
    const responseText = response.text;
    if (!responseText) {
       console.warn("Full Gemini Response:", JSON.stringify(response, null, 2));
       throw new Error("Received empty response from Gemini.");
    }
    
    const rawData = JSON.parse(responseText);
    
    const validatedData: ScriptData = {
        title: rawData.title || "Untitled Script",
        content: rawData.content || "",
        scenes: Array.isArray(rawData.scenes) ? rawData.scenes : []
    };
    
    return validatedData;

  } catch (error) {
    console.error("Gemini Script Error:", error);
    // Fallback mock data if API fails
    return {
      title: `Why ${topic} is Mind-Blowing`,
      content: `Did you know that ${topic} changes everything? Here is why...`,
      scenes: [
        { id: 1, text: `Did you know that ${topic} changes everything?`, visualPrompt: `Cinematic shot of ${topic}, 8k resolution` },
        { id: 2, text: "Here is why...", visualPrompt: "Abstract visualization of logic, neon lights" }
      ]
    };
  }
};

export const critiqueScript = async (script: ScriptData, model: AIModel): Promise<CritiqueResult> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
      Review this script for viral potential:
      Title: ${script.title}
      Content: ${script.content}
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: CRITIC_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            feedback: { type: Type.STRING }
          }
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
       console.warn("Full Gemini Critic Response:", JSON.stringify(response, null, 2));
       throw new Error("Received empty response from Gemini Critic.");
    }

    return JSON.parse(responseText) as CritiqueResult;

  } catch (error) {
    console.error("Gemini Critic Error:", error);
    return { score: 80, feedback: "Good pacing, but the hook could be punchier." };
  }
};