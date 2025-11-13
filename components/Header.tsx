
import React from 'react';
import { SpeakerIcon } from './Icons';

export const Header: React.FC = () => {
    return (
        <header className="text-center">
            <div className="flex items-center justify-center gap-4">
                 <div className="bg-indigo-500 p-3 rounded-full shadow-lg">
                    <SpeakerIcon className="w-8 h-8 text-white"/>
                </div>
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
                    German Podcast Studio
                </h1>
            </div>
            <p className="mt-4 text-lg text-gray-400">
                Craft professional German audio with AI-powered voice direction.
            </p>
        </header>
    );
};
