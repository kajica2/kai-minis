import React, { useState, useEffect } from 'react';
import { LOCAL_STORAGE_JOURNAL_ENTRIES_KEY } from '../../constants';
import type { JournalEntry, SessionSettings } from '../../types';

interface MindfulJournalingProps {
  sessionSettings: SessionSettings;
  onComplete: () => void;
  onBack: () => void;
}

const getSavedEntries = (): JournalEntry[] => {
    try {
        const saved = window.localStorage.getItem(LOCAL_STORAGE_JOURNAL_ENTRIES_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            // Basic validation
            if (Array.isArray(parsed)) {
                return parsed.sort((a, b) => b.id - a.id); // Sort newest first
            }
        }
    } catch (e) {
        console.error("Failed to load journal entries", e);
    }
    return [];
};

const saveEntries = (entries: JournalEntry[]) => {
    try {
        window.localStorage.setItem(LOCAL_STORAGE_JOURNAL_ENTRIES_KEY, JSON.stringify(entries));
    } catch (e) {
        console.error("Failed to save journal entries", e);
    }
};

export const MindfulJournaling: React.FC<MindfulJournalingProps> = ({ onComplete, onBack }) => {
    const [entries, setEntries] = useState<JournalEntry[]>(getSavedEntries);
    const [currentText, setCurrentText] = useState('');
    const [selectedEntryId, setSelectedEntryId] = useState<number | null>(null);
    const [feedback, setFeedback] = useState<string>('');

    const showFeedback = (message: string) => {
        setFeedback(message);
        setTimeout(() => setFeedback(''), 2000);
    };

    const handleSave = () => {
        if (!currentText.trim()) return;

        let updatedEntries;
        if (selectedEntryId) {
            // Update existing entry
            updatedEntries = entries.map(entry => 
                entry.id === selectedEntryId ? { ...entry, content: currentText.trim() } : entry
            );
            showFeedback("Entry updated.");
        } else {
            // Create new entry
            const newEntry: JournalEntry = {
                id: Date.now(),
                content: currentText.trim(),
                createdAt: new Date().toISOString(),
            };
            updatedEntries = [newEntry, ...entries];
            showFeedback("Entry saved.");
        }
        setEntries(updatedEntries);
        saveEntries(updatedEntries);
        handleClear();
    };

    const handleDelete = (id: number) => {
        if (window.confirm("Are you sure you want to delete this entry?")) {
            const updatedEntries = entries.filter(entry => entry.id !== id);
            setEntries(updatedEntries);
            saveEntries(updatedEntries);
            if (selectedEntryId === id) {
                handleClear();
            }
            showFeedback("Entry deleted.");
        }
    };

    const handleSelect = (entry: JournalEntry) => {
        setCurrentText(entry.content);
        setSelectedEntryId(entry.id);
    };

    const handleClear = () => {
        setCurrentText('');
        setSelectedEntryId(null);
    };

    const formatDate = (isoString: string) => {
        return new Date(isoString).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
        });
    };

    return (
        <div className="w-screen h-screen bg-black flex items-center justify-center font-mono text-gray-300 p-4 sm:p-8 animate-fade-in">
            <button 
                onClick={onBack} 
                className="absolute top-4 right-4 text-gray-600 hover:text-white transition-colors z-10"
                aria-label="Back to main menu"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
            <div className="w-full h-full max-w-6xl mx-auto flex flex-col md:flex-row gap-8">
                {/* Editor Side */}
                <div className="flex-1 min-h-0 md:flex-[2] flex flex-col">
                    <h2 className="text-2xl text-white mb-4">Mindful Journal</h2><p className="text-xs text-gray-400 mb-2">Saved on this browser only, in unencrypted site storage. Avoid sensitive details on shared devices.</p>
                    <textarea
                        value={currentText}
                        onChange={(e) => setCurrentText(e.target.value)}
                        placeholder="Write what's on your mind..."
                        className="w-full flex-grow p-4 bg-gray-900 border border-gray-700 rounded-md text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none text-lg leading-relaxed"
                    />
                    <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center space-x-4">
                           <button onClick={handleSave} className="px-6 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-500 transition-colors disabled:bg-gray-700" disabled={!currentText.trim()}>
                                {selectedEntryId ? 'Update Entry' : 'Save Entry'}
                           </button>
                           {selectedEntryId && (
                                <button onClick={handleClear} className="px-4 py-2 text-gray-400 hover:text-white transition-colors">
                                    New Entry
                                </button>
                           )}
                        </div>
                        <span className="text-sm text-green-400 transition-opacity duration-300">{feedback}</span>
                    </div>
                </div>

                {/* Entries List Side */}
                <div className="flex-1 min-h-0 flex flex-col md:max-h-full">
                    <h3 className="text-xl text-white mb-4">Past Entries</h3>
                    <div className="flex-grow bg-gray-900 border border-gray-800 rounded-md overflow-y-auto p-2">
                        {entries.length > 0 ? (
                            <ul className="space-y-2">
                                {entries.map(entry => (
                                    <li key={entry.id} className={`p-3 rounded-md cursor-pointer group transition-colors ${selectedEntryId === entry.id ? 'bg-blue-900' : 'hover:bg-gray-800'}`} onClick={() => handleSelect(entry)}>
                                        <div className="flex justify-between items-start">
                                            <div>
                                               <p className="text-sm text-gray-400">{formatDate(entry.createdAt)}</p>
                                               <p className="text-gray-200 mt-1 truncate pr-2">{entry.content}</p>
                                            </div>
                                            <button aria-label="Delete entry" onClick={(e) => { e.stopPropagation(); handleDelete(entry.id); }} className="text-gray-400 hover:text-red-500 transition-opacity p-1">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                            </button>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="h-full flex items-center justify-center">
                                <p className="text-gray-600">Your saved entries will appear here.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
             <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
             `}</style>
        </div>
    );
};
