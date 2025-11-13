import React, { useState, useRef, useCallback } from 'react';
import { Header } from './components/Header';
import { ScriptEditor } from './components/ScriptEditor';
import { AudioStatusDisplay } from './components/AudioStatusDisplay';
import { generateAudioFromScript } from './services/geminiService';
import { decode, decodeAudioData, pcmToWavBlob } from './utils/audioUtils';
import { useHistory } from './hooks/useHistory';

const App: React.FC = () => {
    const defaultScript = `Spreche mit einer tiefen, beruhigenden Stimme: Willkommen bei unserem Podcast. Heute sprechen wir über die Wunder der künstlichen Intelligenz.

Setze Sprechrate auf schnell:
Setze Tonhöhe auf hoch:
Spreche enthusiastisch: Lassen Sie uns direkt eintauchen!

Setze Sprechrate auf normal:
Setze Tonhöhe auf normal:
Jetzt wieder mit normaler Stimme.`;

    const {
        state: script,
        setState: setScript,
        undo,
        redo,
        canUndo,
        canRedo,
    } = useHistory<string>(defaultScript);
    const [voice, setVoice] = useState<string>('Kore');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<'idle' | 'playing' | 'generated'>('idle');
    const [generatedAudioData, setGeneratedAudioData] = useState<Uint8Array | null>(null);

    const audioContextRef = useRef<AudioContext | null>(null);
    const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

    const stopPlayback = useCallback(() => {
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
            audioSourceRef.current.disconnect();
            audioSourceRef.current = null;
        }
        setStatus('idle');
        setGeneratedAudioData(null);
    }, []);

    const handleGenerateAudio = async () => {
        if (isLoading) return;
        setIsLoading(true);
        setError(null);
        stopPlayback();
        setGeneratedAudioData(null); // Clear previous audio on new generation

        try {
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
            // Resume context if it's suspended
            if (audioContextRef.current.state === 'suspended') {
                await audioContextRef.current.resume();
            }

            const base64Audio = await generateAudioFromScript(script, voice);
            if (!base64Audio) {
                throw new Error("The API did not return any audio data.");
            }

            const pcmData = decode(base64Audio);
            setGeneratedAudioData(pcmData); // Save raw audio data for download
            const audioBuffer = await decodeAudioData(pcmData, audioContextRef.current, 24000, 1);
            
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);
            
            source.onended = () => {
                // Only set to generated if it wasn't stopped manually
                if (audioSourceRef.current) {
                    setStatus('generated');
                    audioSourceRef.current = null;
                }
            };

            source.start();
            audioSourceRef.current = source;
            setStatus('playing');

        } catch (err: any) {
            console.error(err);
            setError(err.message || "An unknown error occurred. Check the console for details.");
            setStatus('idle');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownloadAudio = () => {
        if (!generatedAudioData) return;

        const blob = pcmToWavBlob(generatedAudioData, 24000, 1, 16);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'podcast.wav';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    };

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 font-sans flex flex-col items-center p-4 sm:p-6 lg:p-8">
            <div className="w-full max-w-3xl mx-auto">
                <Header />
                <main className="mt-8 bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-2xl shadow-indigo-500/10 border border-gray-700">
                    <ScriptEditor
                        script={script}
                        setScript={setScript}
                        onGenerate={handleGenerateAudio}
                        isLoading={isLoading}
                        status={status}
                        stopPlayback={stopPlayback}
                        voice={voice}
                        setVoice={setVoice}
                        onDownload={handleDownloadAudio}
                        canDownload={!!generatedAudioData}
                        undo={undo}
                        redo={redo}
                        canUndo={canUndo}
                        canRedo={canRedo}
                    />
                    <AudioStatusDisplay
                        isLoading={isLoading}
                        error={error}
                        status={status}
                    />
                </main>
                 <footer className="text-center mt-8 text-sm text-gray-500">
                    <p>Powered by Gemini. Enter your script with voice directions to create your podcast.</p>
                </footer>
            </div>
        </div>
    );
};

export default App;