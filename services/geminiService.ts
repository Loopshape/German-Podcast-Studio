import { GoogleGenAI, Modality } from "@google/genai";

/**
 * Escapes special characters in a string for use in SSML.
 * @param text The text to escape.
 * @returns The escaped text.
 */
const escapeSsml = (text: string): string => {
    return text.replace(/&/g, '&amp;')
               .replace(/</g, '&lt;')
               .replace(/>/g, '&gt;')
               .replace(/"/g, '&quot;')
               .replace(/'/g, '&apos;');
};

/**
 * Transforms a script with custom commands into SSML.
 * @param script The user-provided script.
 * @returns An SSML string.
 */
const transformScriptToSsml = (script: string): string => {
    const lines = script.split('\n');
    let ssml = '<speak>\n';

    const pitchMap: { [key: string]: string } = { hoch: 'high', mittel: 'medium', tief: 'low' };
    const rateMap: { [key: string]: string } = { langsam: 'slow', normal: 'medium', schnell: 'fast' };
    const volumeMap: { [key: string]: string } = { leise: 'soft', normal: 'medium', laut: 'loud' };

    let currentProsody = {
        pitch: 'medium',
        rate: 'medium',
        volume: 'medium',
    };

    for (const line of lines) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        let match;
        let isCommand = false;

        if (match = trimmedLine.match(/^Setze Tonhöhe auf (hoch|mittel|tief):/i)) {
            currentProsody.pitch = pitchMap[match[1].toLowerCase()];
            isCommand = true;
        } else if (match = trimmedLine.match(/^Setze Sprechrate auf (langsam|normal|schnell):/i)) {
            currentProsody.rate = rateMap[match[1].toLowerCase()];
            isCommand = true;
        } else if (match = trimmedLine.match(/^Setze Lautstärke auf (leise|normal|laut):/i)) {
            currentProsody.volume = volumeMap[match[1].toLowerCase()];
            isCommand = true;
        }

        if (!isCommand) {
            ssml += `  <prosody pitch="${currentProsody.pitch}" rate="${currentProsody.rate}" volume="${currentProsody.volume}">${escapeSsml(trimmedLine)}</prosody>\n`;
        }
    }

    ssml += '</speak>';
    return ssml;
};

export const generateAudioFromScript = async (script: string, voiceName: string): Promise<string | null> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set.");
    }
     if (!script.trim()) {
        throw new Error("Script cannot be empty.");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        const ssmlScript = transformScriptToSsml(script);

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: ssmlScript }] }],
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