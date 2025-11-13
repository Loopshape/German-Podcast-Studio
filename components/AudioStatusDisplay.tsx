
import React from 'react';
import { Loader } from './Loader';
import { PlayIcon, CheckIcon } from './Icons';

interface AudioStatusDisplayProps {
    isLoading: boolean;
    error: string | null;
    status: 'idle' | 'playing' | 'generated';
}

export const AudioStatusDisplay: React.FC<AudioStatusDisplayProps> = ({ isLoading, error, status }) => {
    return (
        <div className="mt-6 min-h-[60px] flex items-center justify-center p-4 bg-gray-900/50 rounded-lg border border-gray-700">
            {isLoading && (
                <div className="flex items-center gap-3 text-gray-400">
                    <Loader />
                    <span>AI is warming up its vocal cords...</span>
                </div>
            )}
            {!isLoading && error && (
                <div className="text-red-400 text-center">
                    <p><strong>Error:</strong> {error}</p>
                </div>
            )}
            {!isLoading && !error && status === 'playing' && (
                <div className="flex items-center gap-3 text-green-400">
                    <PlayIcon className="w-6 h-6 animate-pulse" />
                    <span>Playing audio...</span>
                </div>
            )}
             {!isLoading && !error && status === 'generated' && (
                <div className="flex items-center gap-3 text-indigo-400">
                    <CheckIcon className="w-6 h-6" />
                    <span>Audio generated successfully. Press Generate to play again.</span>
                </div>
            )}
            {!isLoading && !error && status === 'idle' && (
                <div className="text-gray-500">
                    <span>Ready to generate your podcast.</span>
                </div>
            )}
        </div>
    );
};
