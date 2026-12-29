import React, { useState } from 'react';
import { HealingGoal } from '../types';
import { Slider } from './Slider';

interface CreateSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, duration: number, goal: HealingGoal) => void;
}

export const CreateSessionModal: React.FC<CreateSessionModalProps> = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(15); // in minutes
  const [goal, setGoal] = useState<HealingGoal>(HealingGoal.Relax);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!name.trim()) {
      alert('Please enter a name for the session.');
      return;
    }
    onSave(name, duration, goal);
    setName('');
    setDuration(15);
    setGoal(HealingGoal.Relax);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-session-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg m-4 bg-gray-800 rounded-2xl shadow-xl border border-gray-700 p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center">
            <h2 id="create-session-modal-title" className="text-2xl font-bold text-white">Create Listening Session</h2>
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
        
        <div>
            <label htmlFor="session-name" className="text-sm font-medium text-gray-300">Session Name</label>
            <input 
                id="session-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Morning Focus, Evening Wind Down"
                className="mt-1 w-full bg-gray-700 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500 border border-gray-600"
            />
        </div>

        <Slider label="Duration" value={duration} min={1} max={120} step={1} unit="min" onChange={e => setDuration(parseInt(e.target.value))} />

        <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Goal</label>
            <div className="grid grid-cols-3 gap-2 rounded-lg bg-gray-700 p-1">
                {(Object.values(HealingGoal)).map(g => (
                    <button key={g} onClick={() => setGoal(g)} className={`w-full py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-700 ${goal === g ? 'bg-teal-500 text-white shadow' : 'text-gray-300 hover:bg-gray-600'}`}>
                        {g}
                    </button>
                ))}
            </div>
        </div>
        
        <div className="flex justify-end gap-2 pt-4">
            <button onClick={onClose} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors">
                Cancel
            </button>
            <button onClick={handleSave} className="bg-teal-500 hover:bg-teal-600 text-white font-bold py-2 px-4 rounded-md transition-colors">
                Save Session
            </button>
        </div>

      </div>
    </div>
  );
};