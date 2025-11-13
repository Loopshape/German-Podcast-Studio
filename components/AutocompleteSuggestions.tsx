import React from 'react';

interface AutocompleteSuggestionsProps {
    suggestions: string[];
    activeSuggestion: number;
    onSelect: (suggestion: string) => void;
    position: { top: number; left: number };
}

export const AutocompleteSuggestions: React.FC<AutocompleteSuggestionsProps> = ({
    suggestions,
    activeSuggestion,
    onSelect,
    position,
}) => {
    return (
        <ul
            className="absolute z-10 w-max max-h-60 overflow-auto bg-gray-800 border border-gray-600 rounded-md shadow-lg py-1"
            style={{ top: position.top, left: position.left }}
            role="listbox"
        >
            {suggestions.map((suggestion, index) => (
                <li
                    key={suggestion}
                    className={`px-3 py-1.5 text-sm cursor-pointer ${
                        index === activeSuggestion ? 'bg-indigo-600 text-white' : 'text-gray-300'
                    } hover:bg-indigo-600 hover:text-white`}
                    onClick={() => onSelect(suggestion)}
                    role="option"
                    aria-selected={index === activeSuggestion}
                >
                    {suggestion}
                </li>
            ))}
        </ul>
    );
};