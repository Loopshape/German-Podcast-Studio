import React, { useRef } from 'react';
import { GenerateIcon, StopIcon, DownloadIcon, UndoIcon, RedoIcon } from './Icons';

interface ScriptEditorProps {
    script: string;
    setScript: (script: string) => void;
    onGenerate: () => void;
    isLoading: boolean;
    status: 'idle' | 'playing' | 'generated';
    stopPlayback: () => void;
    voice: string;
    setVoice: (voice: string) => void;
    onDownload: () => void;
    canDownload: boolean;
    undo: () => void;
    redo: () => void;
    canUndo: boolean;
    canRedo: boolean;
}

/**
 * A helper function to highlight voice direction syntax with advanced formatting and error handling.
 * - Highlights valid commands with multiple colors.
 * - Highlights invalid commands (e.g., missing colon) in red.
 */
const highlightSyntax = (text: string): string => {
    // Basic HTML escaping to prevent XSS
    const escapeHtml = (unsafe: string) => 
        unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    return text.split('\n').map(line => {
        const escapedLine = escapeHtml(line);
        const trimmedLine = line.trim();

        // Check if the line is a potential voice command
        if (trimmedLine.startsWith('Spreche ')) {
            // Check if the command is valid (ends with a colon)
            if (trimmedLine.endsWith(':')) {
                // Apply advanced highlighting for valid commands
                return escapedLine.replace(
                    /(^\s*)(Spreche)(.*?)(:)/,
                    `$1<span class="text-purple-400 font-bold">$2</span><span class="text-cyan-400">$3</span><span class="text-purple-400 font-bold">$4</span>`
                );
            } else {
                // Apply error highlighting for invalid commands
                return `<span class="text-red-400/90 underline decoration-wavy decoration-red-500" title="Invalid command: Missing colon ':' at the end.">${escapedLine}</span>`;
            }
        }
        
        // Return the line as-is if it's not a command
        return escapedLine;
    }).join('\n');
};


/**
 * A custom editor component that provides line numbers and syntax highlighting.
 */
const EditorWithHighlighting: React.FC<{
    script: string;
    setScript: (s: string) => void;
    isLoading: boolean;
    status: 'idle' | 'playing' | 'generated';
    stopPlayback: () => void;
}> = ({ script, setScript, isLoading, status, stopPlayback }) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const highlightRef = useRef<HTMLPreElement>(null);
    const lineNumbersRef = useRef<HTMLDivElement>(null);

    // Syncs the scrolling of the textarea, the highlighter, and the line numbers
    const syncScroll = () => {
        if (textareaRef.current && highlightRef.current && lineNumbersRef.current) {
            const top = textareaRef.current.scrollTop;
            highlightRef.current.scrollTop = top;
            lineNumbersRef.current.scrollTop = top;
        }
    };
    
    const handleScriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (status === 'playing') {
            stopPlayback();
        }
        setScript(e.target.value);
    };

    const lineCount = script.split('\n').length;
    const lineNumbers = Array.from({ length: lineCount }, (_, i) => i + 1);
    const highlightedHtml = highlightSyntax(script);

    return (
        <div className="relative bg-gray-900 border border-gray-600 rounded-lg focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition-shadow duration-200 overflow-hidden font-mono text-base leading-6">
            <div className="flex" style={{minHeight: '14rem'}}>
                <div ref={lineNumbersRef} className="line-numbers text-right py-4 pr-4 text-gray-500 select-none bg-gray-800/30 border-r border-gray-700 overflow-y-hidden" aria-hidden="true">
                    {lineNumbers.map(n => <div key={n}>{n}</div>)}
                </div>
                <div className="relative flex-1 h-full">
                    {/* The visible, styled text */}
                    <pre ref={highlightRef} aria-hidden="true" className="absolute inset-0 p-4 text-gray-200 whitespace-pre-wrap break-words overflow-y-hidden pointer-events-none"
                         dangerouslySetInnerHTML={{ __html: highlightedHtml + '\n' }} />

                    {/* The invisible, functional textarea */}
                    <textarea
                        ref={textareaRef}
                        id="script"
                        className="absolute inset-0 w-full h-full p-4 bg-transparent text-transparent caret-white resize-none outline-none"
                        placeholder="e.g., Spreche fröhlich: Hallo Welt!"
                        value={script}
                        onChange={handleScriptChange}
                        disabled={isLoading}
                        onScroll={syncScroll}
                        spellCheck="false"
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                    />
                </div>
            </div>
        </div>
    );
};


export const ScriptEditor: React.FC<ScriptEditorProps> = ({ script, setScript, onGenerate, isLoading, status, stopPlayback, voice, setVoice, onDownload, canDownload, undo, redo, canUndo, canRedo }) => {
    const handleGenerateClick = () => {
        if (!isLoading) {
            onGenerate();
        }
    };
    
    const handleStopClick = () => {
      if(status === 'playing') {
        stopPlayback();
      }
    }

    const isPlaying = status === 'playing';
    const availableVoices = ['Kore', 'Puck', 'Charon', 'Zephyr', 'Fenrir'];

    return (
        <div>
            <div className="mb-4">
                <label htmlFor="voice-select" className="block text-sm font-medium text-gray-300 mb-2">
                    Voice Actor
                </label>
                <div className="relative">
                    <select
                        id="voice-select"
                        value={voice}
                        onChange={(e) => setVoice(e.target.value)}
                        disabled={isLoading || isPlaying}
                        className="w-full bg-gray-700/80 border border-gray-600 rounded-lg py-2.5 pl-3 pr-10 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors duration-200 appearance-none text-gray-200 disabled:opacity-70"
                        aria-label="Select voice actor"
                    >
                        {availableVoices.map((v) => (
                            <option key={v} value={v}>{v}</option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>
            </div>

            <label htmlFor="script" className="block text-sm font-medium text-gray-300 mb-2">
                Your Podcast Script
            </label>
            <EditorWithHighlighting
              script={script}
              setScript={setScript}
              isLoading={isLoading}
              status={status}
              stopPlayback={stopPlayback}
            />
            <div className="mt-4 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <button
                        onClick={undo}
                        disabled={!canUndo || isLoading}
                        className="p-2 rounded-md text-gray-300 bg-gray-700/80 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        aria-label="Undo change"
                        title="Undo"
                    >
                        <UndoIcon className="w-5 h-5" />
                    </button>
                    <button
                        onClick={redo}
                        disabled={!canRedo || isLoading}
                        className="p-2 rounded-md text-gray-300 bg-gray-700/80 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        aria-label="Redo change"
                        title="Redo"
                    >
                        <RedoIcon className="w-5 h-5" />
                    </button>
                </div>
                <div className="flex items-center gap-4">
                    {canDownload && (
                        <button
                            onClick={onDownload}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 focus:ring-offset-gray-800 transition-all duration-200 transform hover:scale-105"
                            aria-label="Download generated audio"
                        >
                            <DownloadIcon className="w-5 h-5" />
                            <span>Download WAV</span>
                        </button>
                    )}
                    {isPlaying ? (
                        <button
                            onClick={handleStopClick}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white font-semibold rounded-lg shadow-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-gray-800 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <StopIcon className="w-5 h-5" />
                            <span>Stop</span>
                        </button>
                    ) : (
                        <button
                            onClick={handleGenerateClick}
                            disabled={isLoading || !script.trim()}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-800 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <GenerateIcon className="w-5 h-5" />
                            <span>{isLoading ? 'Generating...' : 'Generate Audio'}</span>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
