
import { GoogleGenAI, Modality } from "@google/genai";

export const generateAudioFromScript = async (script: string, voiceName: string): Promise<string | null> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
     if (!script.trim()) {
        throw new Error("Script cannot be empty.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: script }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: voiceName },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        return base64Audio || null;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to generate audio. Please check your script and API key.");
    }
};
