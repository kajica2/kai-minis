import React, { useState, useEffect, useCallback } from 'react';
import { WelcomeScreen } from './components/WelcomeScreen';
import { SessionCompleteScreen } from './components/SessionCompleteScreen';
import { BreathingPacemaker } from './components/BreathingPacemaker';
import { useAudioManager } from './hooks/useAudioManager';
import { LOCAL_STORAGE_KEY, LOCAL_STORAGE_SETTINGS_KEY, WORD_LIST } from './constants';
import type { SessionSettings, SessionMode, AmbientSoundType, BinauralBeatType, FontFamily } from './types';

// Import session mode components
import { KineticField } from './components/modes/KineticField';
import { ThoughtReframing } from './components/modes/ThoughtReframing';
import { MindfulObservation } from './components/modes/MindfulObservation';
import { SomaticBreathing } from './components/modes/SomaticBreathing';
import { WordStorm } from './components/modes/WordStorm';
import { TextFocus } from './components/modes/TextFocus';
import { SubliminalField } from './components/modes/SubliminalField';
import { MindfulJournaling } from './components/modes/MindfulJournaling';


const getInitialWordList = (): string[] => {
  try {
    const savedWords = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedWords) {
      const parsedWords = JSON.parse(savedWords);
      if (Array.isArray(parsedWords) && parsedWords.length > 0) return parsedWords;
    }
  } catch (error) { console.error("Failed to parse words from localStorage", error); }
  return WORD_LIST;
};

const getInitialSettings = (): SessionSettings => {
    try {
        const savedSettings = window.localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
        if (savedSettings) {
            const parsed = JSON.parse(savedSettings);
            return {
                ambient: parsed.ambient || 'none', binaural: parsed.binaural || 'none',
                subliminal: false, visualSubliminal: parsed.visualSubliminal || false,
                fontFamily: parsed.fontFamily || 'serif',
            };
        }
    } catch (error) { console.error("Failed to parse settings from localStorage", error); }
    return { ambient: 'none', binaural: 'none', subliminal: false, visualSubliminal: false, fontFamily: 'serif' };
};


const SettingsPanel: React.FC<{
  isOpen: boolean; onClose: () => void; onSaveWords: (words: string[]) => void;
  onResetWords: () => void; currentWords: string[]; wordDensity: number;
  onDensityChange: (density: number) => void; animationSpeed: number; onSpeedChange: (speed: number) => void;
  sessionSettings: SessionSettings; onSettingsChange: (settings: Partial<SessionSettings>) => void;
}> = ({ isOpen, onClose, onSaveWords, onResetWords, currentWords, wordDensity, onDensityChange, animationSpeed, onSpeedChange, sessionSettings, onSettingsChange, }) => {
  const [text, setText] = useState(currentWords.join(', '));
  useEffect(() => { setText(currentWords.join(', ')); }, [currentWords, isOpen]);
  if (!isOpen) return null;

  const handleSave = () => {
    const newWords = text.split(',').map(w => w.trim()).filter(Boolean);
    if (newWords.length > 0) onSaveWords(newWords);
    onClose();
  };
  const handleReset = () => { onResetWords(); setText(WORD_LIST.join(', ')); }

  const renderToggleButton = (label: string, value: string, currentValue: string, setter: (val: string) => void) => (
    <button onClick={() => setter(value)} className={`px-3 py-1 rounded text-xs transition-colors ${currentValue === value ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>{label}</button>
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 w-11/12 max-w-2xl max-h-[90dvh] overflow-y-auto text-white font-mono shadow-2xl space-y-6">
        <div>
            <h2 className="text-xl mb-2 text-gray-300">Customize Word List</h2>
            <p className="text-sm text-gray-500 mb-4">Enter your own words, affirmations, or concepts below, separated by commas.</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} className="w-full h-32 p-3 bg-gray-800 border border-gray-600 rounded-md text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g. Focus, Create, Learn..." />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-700">
          <div className="flex flex-col space-y-2">
            <label htmlFor="density-slider" className="text-sm text-gray-400">Word Density: {wordDensity}</label>
            <input id="density-slider" type="range" min="50" max="300" step="10" value={wordDensity} onChange={(e) => onDensityChange(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
          </div>
          <div className="flex flex-col space-y-2">
            <label htmlFor="speed-slider" className="text-sm text-gray-400">Animation Speed: {animationSpeed.toFixed(1)}x</label>
            <input id="speed-slider" type="range" min="0.5" max="2.0" step="0.1" value={animationSpeed} onChange={(e) => onSpeedChange(parseFloat(e.target.value))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
          </div>
        </div>
        <div className="pt-4 border-t border-gray-700 space-y-4">
            <h3 className="text-lg text-gray-300">Audio Immersion</h3><p className="text-xs text-gray-400">Start at a low volume. Spoken words use a local voice only, if available.</p>
             <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-400">Ambient Sound</p>
                    <div className="flex space-x-2">
                        {renderToggleButton('None', 'none', sessionSettings.ambient, (val) => onSettingsChange({ ambient: val as AmbientSoundType }))}
                        {renderToggleButton('Brown Noise', 'brown-noise', sessionSettings.ambient, (val) => onSettingsChange({ ambient: val as AmbientSoundType }))}
                    </div>
                </div>
                 <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-400">Binaural Beats</p>
                    <div className="flex space-x-2">
                        {renderToggleButton('None', 'none', sessionSettings.binaural, (val) => onSettingsChange({ binaural: val as BinauralBeatType }))}
                        {renderToggleButton('10 Hz', 'alpha', sessionSettings.binaural, (val) => onSettingsChange({ binaural: val as BinauralBeatType }))}
                        {renderToggleButton('6 Hz', 'theta', sessionSettings.binaural, (val) => onSettingsChange({ binaural: val as BinauralBeatType }))}
                    </div>
                </div>
                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-400">Spoken words (local voice)</p>
                    <button onClick={() => onSettingsChange({ subliminal: !sessionSettings.subliminal })} className={`px-3 py-1 rounded text-xs transition-colors ${sessionSettings.subliminal ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>{sessionSettings.subliminal ? 'On' : 'Off'}</button>
                </div>
            </div>
        </div>
        <div className="pt-4 border-t border-gray-700 space-y-4">
            <h3 className="text-lg text-gray-300">Visual Reinforcement</h3>
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">Visible accent word</p>
                <button onClick={() => onSettingsChange({ visualSubliminal: !sessionSettings.visualSubliminal })} className={`px-3 py-1 rounded text-xs transition-colors ${sessionSettings.visualSubliminal ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>{sessionSettings.visualSubliminal ? 'On' : 'Off'}</button>
            </div>
        </div>
        <div className="pt-4 border-t border-gray-700 space-y-4">
            <h3 className="text-lg text-gray-300">Typography</h3>
            <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">Font Style</p>
                <div className="flex space-x-2">
                    {renderToggleButton('Serif', 'serif', sessionSettings.fontFamily, (val) => onSettingsChange({ fontFamily: val as FontFamily }))}
                    {renderToggleButton('Sans-Serif', 'sans', sessionSettings.fontFamily, (val) => onSettingsChange({ fontFamily: val as FontFamily }))}
                    {renderToggleButton('Monospace', 'mono', sessionSettings.fontFamily, (val) => onSettingsChange({ fontFamily: val as FontFamily }))}
                </div>
            </div>
        </div>
        <div className="flex justify-end mt-6 space-x-4">
          <button onClick={handleReset} className="px-4 py-2 rounded-md text-gray-400 hover:bg-gray-700 transition-colors">Reset Words</button>
          <button onClick={handleSave} className="px-4 py-2 bg-blue-600 rounded-md text-white hover:bg-blue-500 transition-colors">Save & Close</button>
        </div>
      </div>
    </div>
  );
};


const App: React.FC = () => {
  const [sessionState, setSessionState] = useState<'welcome' | 'breathing' | 'running' | 'finished'>('welcome');
  const [sessionMode, setSessionMode] = useState<SessionMode | null>(null);
  const [sessionConfig, setSessionConfig] = useState<any>({});
  const [sessionEndTime, setSessionEndTime] = useState<number | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeWordList, setActiveWordList] = useState<string[]>(getInitialWordList);
  const [wordDensity, setWordDensity] = useState(120);
  const [animationSpeed, setAnimationSpeed] = useState(1.0);
  
  const audioManager = useAudioManager();
  const [sessionSettings, setSessionSettings] = useState<SessionSettings>(getInitialSettings);

  const handleSettingsChange = (newSettings: Partial<SessionSettings>) => {
      setSessionSettings(prev => {
          const updated = { ...prev, ...newSettings };
          try { window.localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(updated)); } 
          catch (error) { console.error("Failed to save settings", error); }
          return updated;
      });
  };

  useEffect(() => {
    if (sessionState === 'running') {
      audioManager.updateSettings({ ...sessionSettings, wordList: activeWordList });
    }
  }, [sessionSettings, sessionState, audioManager, activeWordList]);

  useEffect(() => {
    if (sessionState === 'running') audioManager.start({ ...sessionSettings, wordList: activeWordList });
    else if (sessionState === 'welcome' || sessionState === 'finished') audioManager.stop();
  }, [sessionState, audioManager, sessionSettings, activeWordList]);

  useEffect(() => { return () => { audioManager.stop(); } }, [audioManager]);
  
  useEffect(() => {
    if (sessionState !== 'running' || !sessionEndTime) return;
    const remainingTime = sessionEndTime - Date.now();
    if (remainingTime <= 0) {
      setSessionState('finished');
      return;
    }
    const timer = setTimeout(() => setSessionState('finished'), remainingTime);
    return () => clearTimeout(timer);
  }, [sessionState, sessionEndTime]);

  const handleSaveWords = (newWords: string[]) => {
      setActiveWordList(newWords);
      try { window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newWords)); } 
      catch (error) { console.error("Failed to save words to localStorage", error); }
  };
  
  const handleResetWords = () => {
      setActiveWordList(WORD_LIST);
       try { window.localStorage.removeItem(LOCAL_STORAGE_KEY); } 
       catch (error) { console.error("Failed to remove words from localStorage", error); }
  };
  
  const handleStartSession = (mode: SessionMode, config: any) => {
    setSessionMode(mode);
    setSessionConfig(config);
    if (Array.isArray(config.words) && config.words.length) setActiveWordList(config.words);
    setSessionEndTime(null);

    // Enable visible accent words in the gentle field mode
    if (mode === 'subliminalField') {
      handleSettingsChange({ visualSubliminal: true });
    }

    audioManager.initialize();
    if (mode === 'somaticBreathing' || mode === 'mindfulJournaling') {
      setSessionEndTime(config.duration > 0 ? Date.now() + config.duration * 60000 : null);
      setSessionState('running');
    } else setSessionState('breathing');
  };

  const handleBreathingComplete = useCallback(() => {
    setSessionEndTime(sessionConfig.duration > 0 ? Date.now() + sessionConfig.duration * 60000 : null);
    setSessionState('running');
  }, [sessionConfig.duration]);
  const handleSessionComplete = useCallback(() => setSessionState('finished'), []);

  const handleRestart = () => {
    audioManager.stop();
    setIsSettingsOpen(false);
    setSessionState('welcome');
    setSessionMode(null);
    setSessionConfig({});
    setSessionEndTime(null);
  };

  const renderSession = () => {
    const props = {
      ...sessionConfig,
      words: activeWordList,
      sessionSettings,
      animationSpeed,
      wordDensity,
      onComplete: handleSessionComplete,
      onBack: handleRestart,
    };
    switch(sessionMode) {
      case 'kineticField': return <KineticField {...props} />;
      case 'thoughtReframing': return <ThoughtReframing {...props} />;
      case 'mindfulObservation': return <MindfulObservation {...props} />;
      case 'somaticBreathing': return <SomaticBreathing {...props} />;
      case 'wordStorm': return <WordStorm {...props} />;
      case 'textFocus': return <TextFocus {...props} />;
      case 'subliminalField': return <SubliminalField {...props} />;
      case 'mindfulJournaling': return <MindfulJournaling {...props} />;
      default: return <SessionCompleteScreen onRestart={handleRestart} />; // Fallback
    }
  }

  return (
    <main className="relative w-full h-[100dvh] bg-black overflow-hidden">
      {sessionState === 'welcome' && <WelcomeScreen onStart={handleStartSession} />}
      {sessionState === 'breathing' && <><BreathingPacemaker onComplete={handleBreathingComplete} /><button className="absolute top-4 right-4 text-gray-300 z-50" onClick={handleRestart}>Exit session</button></>}
      {sessionState === 'running' && renderSession()}
      {sessionState === 'finished' && <SessionCompleteScreen onRestart={handleRestart} />}

      {(sessionState === 'running' || sessionState === 'breathing') && (
        <>
        <SettingsPanel 
            isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)}
            onSaveWords={handleSaveWords} onResetWords={handleResetWords}
            currentWords={activeWordList} wordDensity={wordDensity} onDensityChange={setWordDensity}
            animationSpeed={animationSpeed} onSpeedChange={setAnimationSpeed}
            sessionSettings={sessionSettings} onSettingsChange={handleSettingsChange}
        />
        <div className="absolute bottom-4 right-4 z-50 flex items-center space-x-4">
            <button onClick={() => setIsSettingsOpen(true)} className="text-gray-600 hover:text-white transition-colors" aria-label="Settings">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0L8.21 5.15c-.5.38-1.02.7-1.59.94L4.1 5.5c-1.51-.21-2.65 1.09-2.24 2.56l.56 1.98c.15.53.22 1.09.22 1.66s-.07 1.13-.22 1.66l-.56 1.98c-.41 1.47.73 2.77 2.24 2.56l2.52-.59c.57-.24 1.09-.56 1.59-.94l.3 1.98c.38 1.56 2.6 1.56 2.98 0l.3-1.98c.5-.38 1.02-.7 1.59-.94l2.52.59c1.51.21 2.65-1.09 2.24-2.56l-.56-1.98a7.72 7.72 0 00-.22-1.66c0-.57.07-1.13.22-1.66l.56-1.98c.41-1.47-.73-2.77-2.24-2.56l-2.52.59a7.68 7.68 0 00-1.59.94L11.49 3.17zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" /></svg>
            </button>
        </div>
        </>
      )}
    </main>
  );
};

export default App;