import React, { useRef, useState } from 'react';
import { GenerateIcon, StopIcon, DownloadIcon, UndoIcon, RedoIcon } from './Icons';
import { AutocompleteSuggestions } from './AutocompleteSuggestions';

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

const VOICE_COMMANDS = [
    'enthusiastisch', 'fröhlich', 'traurig', 'wütend', 'überrascht', 'langsam', 
    'schnell', 'flüsternd', 'laut', 'monoton', 'mit einer tiefen, beruhigenden Stimme',
    'mit einem Lächeln in der Stimme', 'feierlich', 'dramatisch',
];

const ADVANCED_COMMANDS: Record<string, string[]> = {
    'Setze Tonhöhe auf': ['hoch', 'mittel', 'tief'],
    'Setze Sprechrate auf': ['langsam', 'normal', 'schnell'],
    'Setze Lautstärke auf': ['leise', 'normal', 'laut'],
};

const ALL_COMMAND_PREFIXES = ['Spreche', ...Object.keys(ADVANCED_COMMANDS)];

/**
 * A helper function to highlight voice direction syntax with advanced formatting and error handling.
 */
const highlightSyntax = (text: string): string => {
    const escapeHtml = (unsafe: string) => 
        unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    return text.split('\n').map(line => {
        const escapedLine = escapeHtml(line);
        const trimmedLine = line.trim();

        // Check for 'Spreche' command
        const sprecheMatch = trimmedLine.match(/^(Spreche\s)(.*?)(:)/);
        if (sprecheMatch) {
            const [_, prefix, content, colon] = sprecheMatch.map(escapeHtml);
            return escapedLine.replace(
                sprecheMatch[0],
                `<span class="text-purple-400 font-bold">${prefix}</span><span class="text-cyan-400">${content}</span><span class="text-purple-400 font-bold">${colon}</span>`
            );
        }

        // Check for advanced commands
        const advancedMatch = trimmedLine.match(/^(Setze (?:Tonhöhe|Sprechrate|Lautstärke) auf\s)(.*?)(:)/);
        if (advancedMatch) {
             const [_, prefix, content, colon] = advancedMatch.map(escapeHtml);
             return escapedLine.replace(
                advancedMatch[0],
                `<span class="text-yellow-400 font-bold">${prefix}</span><span class="text-green-400">${content}</span><span class="text-yellow-400 font-bold">${colon}</span>`
            );
        }

        // Handle invalid commands (missing colon)
        if (ALL_COMMAND_PREFIXES.some(prefix => trimmedLine.startsWith(prefix) && !trimmedLine.endsWith(':'))) {
             return `<span class="text-red-400/90 underline decoration-wavy decoration-red-500" title="Invalid command: Missing colon ':' at the end.">${escapedLine}</span>`;
        }
        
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
    const mirrorRef = useRef<HTMLDivElement>(null);

    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [activeSuggestion, setActiveSuggestion] = useState(0);
    const [suggestionPosition, setSuggestionPosition] = useState<{top: number; left: number} | null>(null);

    // Syncs the scrolling of the textarea, the highlighter, and the line numbers
    const syncScroll = () => {
        if (textareaRef.current && highlightRef.current && lineNumbersRef.current) {
            const top = textareaRef.current.scrollTop;
            highlightRef.current.scrollTop = top;
            lineNumbersRef.current.scrollTop = top;
        }
    };
    
    const updateSuggestionsVisibility = (target: HTMLTextAreaElement) => {
        const { value, selectionStart } = target;
        const currentLineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
        const currentLine = value.substring(currentLineStart, selectionStart);

        let commandMatch;
        let suggestionsSource: string[] = [];
        let query = '';

        for (const [command, values] of Object.entries(ADVANCED_COMMANDS)) {
            const regex = new RegExp(`^${command}\\s+(.*)`, 'i');
            commandMatch = currentLine.match(regex);
            if (commandMatch) {
                suggestionsSource = values;
                query = commandMatch[1];
                break;
            }
        }

        if (!commandMatch) {
            commandMatch = currentLine.match(/^Spreche\s+(.*)/i);
            if (commandMatch) {
                suggestionsSource = VOICE_COMMANDS;
                query = commandMatch[1];
            }
        }

        if (commandMatch) {
            const filteredSuggestions = suggestionsSource.filter(cmd => 
                cmd.toLowerCase().includes(query.toLowerCase())
            );

            if (filteredSuggestions.length > 0) {
                setSuggestions(filteredSuggestions);
                setActiveSuggestion(0);

                if (mirrorRef.current) {
                    const textUpToCursor = value.substring(0, selectionStart);
                    const safeHtml = textUpToCursor
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;")
                        .replace(/\n/g, '<br/>');
                    
                    mirrorRef.current.innerHTML = safeHtml + '<span></span>';
                    const span = mirrorRef.current.querySelector('span');
                    if (span) {
                        const lineHeight = 24; // Corresponds to leading-6
                        setSuggestionPosition({ top: span.offsetTop + lineHeight, left: span.offsetLeft });
                    }
                }
            } else {
                setSuggestions([]);
                setSuggestionPosition(null);
            }
        } else {
            setSuggestions([]);
            setSuggestionPosition(null);
        }
    };

    const handleScriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (status === 'playing') {
            stopPlayback();
        }
        setScript(e.target.value);
        updateSuggestionsVisibility(e.target);
    };

    const handleSelectSuggestion = (suggestion: string) => {
        if (!textareaRef.current) return;

        const { value, selectionStart } = textareaRef.current;
        const currentLineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;

        const lineContentBeforeCursor = value.substring(currentLineStart, selectionStart);
        const commandMatch = lineContentBeforeCursor.match(/(Spreche |Setze .*? auf )/i);
        if (!commandMatch) return;

        const commandStartPos = currentLineStart + (commandMatch.index || 0);
        const textBefore = value.substring(0, commandStartPos);
        const textAfter = value.substring(selectionStart);
        const commandPrefix = commandMatch[0];
        
        const newScript = `${textBefore}${commandPrefix}${suggestion}: ${textAfter}`;
        setScript(newScript);
        
        setSuggestions([]);
        setSuggestionPosition(null);

        setTimeout(() => {
            if(textareaRef.current) {
                const newCursorPos = `${textBefore}${commandPrefix}${suggestion}: `.length;
                textareaRef.current.focus();
                textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
            }
        }, 0);
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (suggestions.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveSuggestion(prev => (prev + 1) % suggestions.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveSuggestion(prev => (prev - 1 + suggestions.length) % suggestions.length);
        } else if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault();
            handleSelectSuggestion(suggestions[activeSuggestion]);
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setSuggestions([]);
            setSuggestionPosition(null);
        }
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
       if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
            updateSuggestionsVisibility(e.target as HTMLTextAreaElement);
        }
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
                    <pre ref={highlightRef} aria-hidden="true" className="absolute inset-0 p-4 text-gray-200 whitespace-pre-wrap break-words overflow-y-hidden pointer-events-none"
                         dangerouslySetInnerHTML={{ __html: highlightedHtml + '\n' }} />
                    <textarea
                        ref={textareaRef}
                        id="script"
                        className="absolute inset-0 w-full h-full p-4 bg-transparent text-transparent caret-white resize-none outline-none"
                        placeholder="e.g., Spreche fröhlich: Hallo Welt!"
                        value={script}
                        onChange={handleScriptChange}
                        onKeyDown={handleKeyDown}
                        onKeyUp={handleKeyUp}
                        onClick={(e) => updateSuggestionsVisibility(e.target as HTMLTextAreaElement)}
                        disabled={isLoading}
                        onScroll={syncScroll}
                        spellCheck="false"
                        autoCapitalize="off"
                        autoComplete="off"
                        autoCorrect="off"
                    />
                     <div ref={mirrorRef} aria-hidden="true" className="absolute inset-0 p-4 whitespace-pre-wrap break-words overflow-y-hidden pointer-events-none invisible"></div>
                     {suggestions.length > 0 && suggestionPosition && (
                        <AutocompleteSuggestions
                            suggestions={suggestions}
                            activeSuggestion={activeSuggestion}
                            onSelect={handleSelectSuggestion}
                            position={suggestionPosition}
                        />
                     )}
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