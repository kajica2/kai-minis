
import React from 'react';

interface SessionCompleteScreenProps {
  onRestart: () => void;
}

export const SessionCompleteScreen: React.FC<SessionCompleteScreenProps> = ({ onRestart }) => {
  return (
    <div className="w-screen h-screen bg-black flex items-center justify-center font-mono text-gray-300 animate-fade-in">
       <div className="text-center space-y-8">
        <h1 className="text-3xl text-white">Session Complete</h1>
        <button
            onClick={onRestart}
            className="px-6 py-3 bg-gray-800 border border-gray-700 text-white rounded-md hover:bg-gray-700 transition-colors"
        >
            Start New Session
        </button>
       </div>
       <style>{`
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        .animate-fade-in {
            animation: fadeIn 1s ease-in-out;
        }
       `}</style>
    </div>
  );
};