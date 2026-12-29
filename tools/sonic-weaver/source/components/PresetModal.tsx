import React, { useState } from 'react';
import { Preset, HealingSessionPreset } from '../types';
import { TrashIcon, PlayIcon } from './icons';

interface PresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPresets: Preset[];
  healingPresets: HealingSessionPreset[];
  userPresets: Preset[];
  userHealingSessions: HealingSessionPreset[];
  onLoadPreset: (preset: Preset) => void;
  onDeletePreset: (id: string) => void;
  onPlaySession: (session: HealingSessionPreset) => void;
  onDeleteSession: (id: string) => void;
}

const PresetItem: React.FC<{
  preset: Preset;
  onLoad: (preset: Preset) => void;
  onDelete?: (id: string) => void;
}> = ({ preset, onLoad, onDelete }) => (
    <div
      className="group flex items-center justify-between bg-gray-900/50 p-3 rounded-lg border border-gray-700 hover:border-teal-500 transition-all duration-200"
    >
      <span className="font-medium text-gray-200">{preset.name}</span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onLoad(preset)}
          className="text-sm font-semibold bg-teal-500 text-white px-4 py-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-teal-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-teal-500"
        >
          Load
        </button>
        {onDelete && (
          <button
            onClick={() => onDelete(preset.id)}
            aria-label={`Delete preset ${preset.name}`}
            className="p-2 text-red-500 rounded-full hover:bg-red-500/10 hover:text-red-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-red-500"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
);

const SessionItem: React.FC<{
  session: HealingSessionPreset;
  onPlay: (session: HealingSessionPreset) => void;
  onDelete?: (id: string) => void;
}> = ({ session, onPlay, onDelete }) => (
    <div
      className="group flex items-center justify-between bg-gray-900/50 p-3 rounded-lg border border-gray-700 hover:border-sky-500 transition-all duration-200"
    >
      <div>
        <span className="font-medium text-gray-200">{session.name}</span>
        <div className="text-xs text-gray-400 flex gap-2">
            <span>{session.duration} min</span>
            <span className="font-semibold">{session.goal}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPlay(session)}
          className="text-sm font-semibold bg-sky-500 text-white px-4 py-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-sky-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-sky-500 flex items-center gap-1"
        >
          <PlayIcon className="w-4 h-4"/> Play
        </button>
        {onDelete && (
          <button
              onClick={() => onDelete(session.id)}
              aria-label={`Delete session ${session.name}`}
              className="p-2 text-red-500 rounded-full hover:bg-red-500/10 hover:text-red-400 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-red-500"
          >
              <TrashIcon className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
);

export const PresetModal: React.FC<PresetModalProps> = ({
  isOpen,
  onClose,
  defaultPresets,
  healingPresets,
  userPresets,
  userHealingSessions,
  onLoadPreset,
  onDeletePreset,
  onPlaySession,
  onDeleteSession,
}) => {
  const [activeTab, setActiveTab] = useState<'soundscapes' | 'sessions'>('soundscapes');
  
  if (!isOpen) return null;

  const handleLoadPreset = (preset: Preset) => {
    onLoadPreset(preset);
    onClose();
  };

  const handlePlaySession = (session: HealingSessionPreset) => {
    onPlaySession(session);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preset-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm transition-opacity duration-300"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl m-4 bg-gray-800 rounded-2xl shadow-xl border border-gray-700 transform transition-all duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 id="preset-modal-title" className="text-2xl font-bold text-white">Manage Library</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="p-2 text-gray-400 rounded-full hover:bg-gray-700 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="border-b border-gray-700 mb-4">
              <nav className="flex -mb-px space-x-4">
                  <button onClick={() => setActiveTab('soundscapes')} className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'soundscapes' ? 'border-teal-400 text-teal-400' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>
                      Soundscapes
                  </button>
                  <button onClick={() => setActiveTab('sessions')} className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'sessions' ? 'border-sky-400 text-sky-400' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>
                      Listening Sessions
                  </button>
              </nav>
          </div>

          <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-2">
            {activeTab === 'soundscapes' && (
              <>
                <div>
                  <h3 className="text-lg font-semibold text-teal-400 mb-2 border-b border-gray-700 pb-1">Default Soundscapes</h3>
                  <div className="space-y-3">
                    {defaultPresets.map((preset) => (
                      <PresetItem key={preset.id} preset={preset} onLoad={handleLoadPreset} />
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-purple-400 mb-2 border-b border-gray-700 pb-1">Your Soundscapes</h3>
                  <div className="space-y-3">
                    {userPresets.length > 0 ? (
                      userPresets.map((preset) => (
                        <PresetItem key={preset.id} preset={preset} onLoad={handleLoadPreset} onDelete={onDeletePreset} />
                      ))
                    ) : (
                      <div className="text-center py-6 text-gray-500">
                        <p>You haven't saved any soundscapes yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
            
            {activeTab === 'sessions' && (
                <>
                  <div>
                    <h3 className="text-lg font-semibold text-teal-400 mb-2 border-b border-gray-700 pb-1">Default Listening Sessions</h3>
                    <div className="space-y-3">
                      {healingPresets.map((session) => (
                        <SessionItem key={session.id} session={session} onPlay={handlePlaySession} />
                      ))}
                    </div>
                  </div>

                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-sky-400 mb-2 border-b border-gray-700 pb-1">Your Saved Sessions</h3>
                    <div className="space-y-3">
                      {userHealingSessions.length > 0 ? (
                        userHealingSessions.map((session) => (
                          <SessionItem key={session.id} session={session} onPlay={handlePlaySession} onDelete={onDeleteSession} />
                        ))
                      ) : (
                        <div className="text-center py-6 text-gray-500">
                          <p>You haven't created any Listening Sessions.</p>
                          <p className="text-sm">Click "Create Session" on the main screen to begin.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};