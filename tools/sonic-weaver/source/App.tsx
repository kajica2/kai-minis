import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAudioEngine } from './hooks/useAudioEngine';
import { MixRecorder } from './components/MixRecorder';
import { ActiveSoundscape, SoundscapeCollection } from './components/SoundscapeCollection';
import { Soundscape, layersAt } from './soundscapeCollection';
import { NoiseType, Preset, HealingSessionPreset, HealingGoal, BinauralSettings, IsochronicSettings, NoiseSettings, BreathingSettings, BreathingPatternName, BreathingPattern } from './types';
import { GeneratorControl } from './components/GeneratorControl';
import { Slider } from './components/Slider';
import { SaveIcon, ManagePresetsIcon, PlusCircleIcon, StopIcon, LungsIcon } from './components/icons';
import { PresetModal } from './components/PresetModal';
import { CreateSessionModal } from './components/CreateSessionModal';
import { defaultPresets } from './defaultPresets';
import { healingPresets } from './healingPresets';
import { Visualizer } from './components/Visualizer';
import { BreathingPacer } from './components/BreathingPacer';
import { Tooltip } from './components/Tooltip';

const WAVEFORMS: OscillatorType[] = ['sine', 'square', 'sawtooth', 'triangle'];
const BREATHING_PATTERNS: Record<BreathingPatternName, BreathingPattern> = {
    'Calm': { name: 'Calm', sequence: [{ phase: 'inhale', duration: 4 }, { phase: 'exhale', duration: 6 }] },
    'Box': { name: 'Box', sequence: [{ phase: 'inhale', duration: 4 }, { phase: 'hold-in', duration: 4 }, { phase: 'exhale', duration: 4 }, { phase: 'hold-out', duration: 4 }] },
    '4-7-8': { name: '4-7-8', sequence: [{ phase: 'inhale', duration: 4 }, { phase: 'hold-in', duration: 7 }, { phase: 'exhale', duration: 8 }] },
};

// --- Default Layer Settings ---
const defaultBinaural: Omit<BinauralSettings, 'id'> = { isPlaying: false, baseFreq: 136.1, beatFreq: 8.0, vol: 0.1, waveform: 'sine' };
const defaultIsochronic: Omit<IsochronicSettings, 'id'> = { isPlaying: false, toneFreq: 136.1, pulseFreq: 12.0, vol: 0.1, waveform: 'sine' };
const defaultNoise: Omit<NoiseSettings, 'id'> = { isPlaying: false, type: NoiseType.Pink, vol: 0.05, filterFreq: 4000, filterQ: 1 };

const WaveformSelector: React.FC<{
    value: OscillatorType;
    onChange: (value: OscillatorType) => void;
    accentColor: string;
}> = ({ value, onChange, accentColor }) => (
    <div>
        <label className="text-sm font-medium text-gray-300 mb-2 block">Waveform</label>
        <div className="grid grid-cols-4 gap-2 rounded-lg bg-gray-700 p-1">
            {WAVEFORMS.map(type => (
                <button 
                    key={type} 
                    onClick={() => onChange(type)} 
                    className={`w-full py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-700 ${value === type ? `${accentColor} text-white shadow` : 'text-gray-300 hover:bg-gray-600'}`}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
            ))}
        </div>
    </div>
);

interface AdvancedControlsProps {
    waveform: OscillatorType;
    onWaveformChange: (value: OscillatorType) => void;
    isDisabled: boolean;
    accentColor: string;
}

const WaveformAdvancedControls: React.FC<AdvancedControlsProps> = ({ waveform, onWaveformChange, isDisabled, accentColor}) => (
    <fieldset disabled={isDisabled}>
        <WaveformSelector value={waveform} onChange={onWaveformChange} accentColor={accentColor} />
    </fieldset>
);


interface NoiseAdvancedControlsProps {
    filterFreq: number;
    onFilterFreqChange: (value: number) => void;
    filterQ: number;
    onFilterQChange: (value: number) => void;
    isDisabled: boolean;
    noiseType: NoiseType;
}

const NoiseAdvancedControls: React.FC<NoiseAdvancedControlsProps> = ({ filterFreq, onFilterFreqChange, filterQ, onFilterQChange, isDisabled, noiseType, }) => {
    const isFilterDisabled = isDisabled || noiseType === NoiseType.White;
    return (
        <div className="space-y-4">
            <fieldset disabled={isFilterDisabled} className="space-y-4 disabled:opacity-50">
                <Slider label="Filter Frequency" value={filterFreq} min={20} max={20000} step={10} unit="Hz" onChange={e => onFilterFreqChange(parseFloat(e.target.value))} accentColor="accent-sky-500" />
                <Slider label="Filter Q" value={filterQ} min={0.1} max={20} step={0.1} unit="" onChange={e => onFilterQChange(parseFloat(e.target.value))} accentColor="accent-sky-500" />
            </fieldset>
            {noiseType === NoiseType.White && <p className="text-xs text-gray-500 text-center -mt-2">Filter controls are not applicable to White Noise.</p>}
        </div>
    );
};

const AddLayerButton: React.FC<{ onClick: () => void, text: string }> = ({ onClick, text }) => (
    <button onClick={onClick} className="w-full py-2.5 text-center text-sm font-semibold text-gray-300 bg-gray-700/50 border-2 border-dashed border-gray-600 rounded-lg hover:bg-gray-700 hover:border-gray-500 transition-colors duration-200">
        {text}
    </button>
);


const BrainIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}> <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547a2 2 0 00-.547 1.806l.477 2.387a6 6 0 00.517 3.86l.158.318a6 6 0 00.517 3.86l2.387.477a2 2 0 001.806-.547a2 2 0 00.547-1.806l-.477-2.387a6 6 0 00-.517-3.86l-.158-.318a6 6 0 01-.517-3.86l-.477-2.387a2 2 0 01.547-1.806zM15 12a3 3 0 11-6 0 3 3 0 016 0z" /> </svg>);
const PulseIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}> <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /> </svg>);
const WaveIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}> <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7" /> </svg>);


const App: React.FC = () => {
    const audioEngine = useAudioEngine();

    // Layer States
    const [binauralLayers, setBinauralLayers] = useState<BinauralSettings[]>([{ id: crypto.randomUUID(), ...defaultBinaural }]);
    const [isochronicLayers, setIsochronicLayers] = useState<IsochronicSettings[]>([{ id: crypto.randomUUID(), ...defaultIsochronic }]);
    const [noiseLayers, setNoiseLayers] = useState<NoiseSettings[]>([{ id: crypto.randomUUID(), ...defaultNoise }]);
    const [advancedControlsOpen, setAdvancedControlsOpen] = useState<Record<string, boolean>>({});

    // Breathing Pacer State
    const [breathingSettings, setBreathingSettings] = useState<BreathingSettings>({ isPlaying: false, pattern: 'Calm' });
    const [breathingPhaseIndex, setBreathingPhaseIndex] = useState(0);

    // Preset & Session State
    const [userPresets, setUserPresets] = useState<Preset[]>([]);
    const [presetName, setPresetName] = useState('');
    const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
    const [userHealingSessions, setUserHealingSessions] = useState<HealingSessionPreset[]>([]);
    const [isCreateSessionModalOpen, setCreateSessionModalOpen] = useState(false);

    // Session Playback State
    const [activeSession, setActiveSession] = useState<HealingSessionPreset | null>(null);
    const [sessionProgress, setSessionProgress] = useState(0);
    const [sessionTimeRemaining, setSessionTimeRemaining] = useState('');

    // Curated collection playback shares the normal layer graph and recorder.
    const [activeCollection, setActiveCollection] = useState<ActiveSoundscape | null>(null);
    const collectionTimer = useRef<number | null>(null);
    const releaseCollection = () => {
        if (collectionTimer.current !== null) window.clearInterval(collectionTimer.current);
        collectionTimer.current = null;
        setActiveCollection(null);
    };
    const stopCollection = () => {
        releaseCollection();
        setBinauralLayers(layers => layers.map(layer => ({ ...layer, isPlaying: false })));
        setIsochronicLayers(layers => layers.map(layer => ({ ...layer, isPlaying: false })));
        setNoiseLayers(layers => layers.map(layer => ({ ...layer, isPlaying: false })));
    };
    useEffect(() => () => {
        if (collectionTimer.current !== null) window.clearInterval(collectionTimer.current);
    }, []);
    const playCollection = (preset: Soundscape) => {
        releaseCollection();
        if (activeSession) handleStopSession();
        const started = performance.now();
        const runId = crypto.randomUUID();
        const tick = () => {
            const elapsed = (performance.now() - started) / 1000;
            if (preset.duration !== null && elapsed >= preset.duration) {
                stopCollection();
                return;
            }
            const frame = layersAt(preset, elapsed, runId);
            setBinauralLayers(frame.binaural);
            setIsochronicLayers(frame.isochronic);
            setNoiseLayers(frame.noise);
            setActiveCollection({ preset, elapsed });
        };
        tick();
        if (preset.duration !== null) collectionTimer.current = window.setInterval(tick, 100);
    };

    // --- Breathing Pacer Logic ---
    const currentPatternSequence = BREATHING_PATTERNS[breathingSettings.pattern].sequence;
    const currentPhase = breathingSettings.isPlaying ? currentPatternSequence[breathingPhaseIndex] : null;

    useEffect(() => {
        if (!breathingSettings.isPlaying || !currentPhase) return;

        const timer = setTimeout(() => {
            setBreathingPhaseIndex((prevIndex) => (prevIndex + 1) % currentPatternSequence.length);
        }, currentPhase.duration * 1000);

        return () => clearTimeout(timer);
    }, [breathingSettings.isPlaying, breathingPhaseIndex, currentPatternSequence, currentPhase]);
    
    useEffect(() => {
        setBreathingPhaseIndex(0);
    }, [breathingSettings.pattern]);


    // --- Data Persistence ---
    useEffect(() => {
        try {
            const savedPresets = localStorage.getItem('sonic-weaver-presets');
            if (savedPresets) setUserPresets(JSON.parse(savedPresets));
            const savedSessions = localStorage.getItem('sonic-weaver-sessions');
            if (savedSessions) setUserHealingSessions(JSON.parse(savedSessions));
        } catch (error) {
            console.error("Failed to load data from localStorage", error);
        }
    }, []);

    useEffect(() => { localStorage.setItem('sonic-weaver-presets', JSON.stringify(userPresets)); }, [userPresets]);
    useEffect(() => { localStorage.setItem('sonic-weaver-sessions', JSON.stringify(userHealingSessions)); }, [userHealingSessions]);

    // --- Layer Management ---
    const addLayer = <T extends { id: string }>(setter: React.Dispatch<React.SetStateAction<T[]>>, defaults: Omit<T, 'id'>) => {
        if (activeCollection) releaseCollection();
        setter(layers => [...layers, { id: crypto.randomUUID(), ...defaults } as T]);
    };
    const removeLayer = <T,>(setter: React.Dispatch<React.SetStateAction<T[]>>, id: string) => {
        if (activeCollection) releaseCollection();
        setter(layers => layers.filter((l: any) => l.id !== id));
    };
    const updateLayer = <T,>(setter: React.Dispatch<React.SetStateAction<T[]>>, id: string, updates: Partial<T>) => {
        if (activeCollection) releaseCollection();
        setter(layers => layers.map((l: any) => l.id === id ? { ...l, ...updates } : l));
    };
    
    // --- Audio Engine Sync ---
    useEffect(() => {
        if (activeSession) return;
        const engineIds = new Set(audioEngine.getBinauralIds());
        const stateIds = new Set();
        binauralLayers.forEach(layer => {
            stateIds.add(layer.id);
            if (layer.isPlaying) audioEngine.syncBinaural(layer, activeCollection ? 0.035 : 0);
            else audioEngine.removeBinaural(layer.id);
        });
        engineIds.forEach(id => !stateIds.has(id) && audioEngine.removeBinaural(id));
    }, [binauralLayers, activeSession, audioEngine]);
    
    useEffect(() => {
        if (activeSession) return;
        const engineIds = new Set(audioEngine.getIsochronicIds());
        const stateIds = new Set();
        isochronicLayers.forEach(layer => {
            stateIds.add(layer.id);
            if (layer.isPlaying) audioEngine.syncIsochronic(layer, activeCollection ? 0.035 : 0);
            else audioEngine.removeIsochronic(layer.id);
        });
        engineIds.forEach(id => !stateIds.has(id) && audioEngine.removeIsochronic(id));
    }, [isochronicLayers, activeSession, audioEngine]);

    useEffect(() => {
        if (activeSession) return;
        const engineIds = new Set(audioEngine.getNoiseIds());
        const stateIds = new Set();
        noiseLayers.forEach(layer => {
            stateIds.add(layer.id);
            if (layer.isPlaying) audioEngine.syncNoise(layer, activeCollection ? 0.035 : 0);
            else audioEngine.removeNoise(layer.id);
        });
        engineIds.forEach(id => !stateIds.has(id) && audioEngine.removeNoise(id));
    }, [noiseLayers, activeSession, audioEngine]);

    // --- Preset & Session Management ---
    const getCurrentPreset = (): Omit<Preset, 'id' | 'name'> => ({
        binaural: binauralLayers,
        isochronic: isochronicLayers,
        noise: noiseLayers,
    });

    const handleSavePreset = () => {
        if (!presetName.trim()) return alert('Please enter a name for the preset.');
        const newPreset = { ...getCurrentPreset(), id: crypto.randomUUID(), name: presetName.trim() };
        setUserPresets(current => [...current.filter(p => p.name !== newPreset.name), newPreset]);
        setPresetName('');
    };

    const handleSaveSession = (name: string, duration: number, goal: HealingGoal) => {
        const newSession: HealingSessionPreset = {
            id: crypto.randomUUID(), name, duration, goal,
            baseSettings: { id: '', name: 'session-base', ...getCurrentPreset() },
        };
        setUserHealingSessions(current => [...current, newSession]);
    };

    const handleLoadPreset = (preset: Preset) => {
        if (activeCollection) releaseCollection();
        if (activeSession) handleStopSession();
        // Ensure at least one layer exists, even if preset is empty.
        setBinauralLayers(preset.binaural.length ? preset.binaural : [{ id: crypto.randomUUID(), ...defaultBinaural }]);
        setIsochronicLayers(preset.isochronic.length ? preset.isochronic : [{ id: crypto.randomUUID(), ...defaultIsochronic }]);
        setNoiseLayers(preset.noise.length ? preset.noise : [{ id: crypto.randomUUID(), ...defaultNoise }]);
    };

    const handleDeletePreset = (id: string) => setUserPresets(current => current.filter(p => p.id !== id));
    const handleDeleteSession = (id: string) => setUserHealingSessions(current => current.filter(s => s.id !== id));

    const handlePlaySession = (session: HealingSessionPreset) => {
        handleLoadPreset(session.baseSettings);
        setActiveSession(session);
        audioEngine.playHealingSession(session, (progress, remaining) => {
            setSessionProgress(progress);
            setSessionTimeRemaining(remaining);
            if (progress >= 1) setActiveSession(null);
        });
    };

    const handleStopSession = () => {
        audioEngine.stopHealingSession();
        setActiveSession(null);
        setSessionProgress(0);
        setSessionTimeRemaining('');
    };

    const isAnythingPlaying = [...binauralLayers, ...isochronicLayers, ...noiseLayers].some(l => l.isPlaying);

    return (
        <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
            <PresetModal isOpen={isPresetModalOpen} onClose={() => setIsPresetModalOpen(false)} defaultPresets={defaultPresets} healingPresets={healingPresets} userPresets={userPresets} userHealingSessions={userHealingSessions} onLoadPreset={handleLoadPreset} onDeletePreset={handleDeletePreset} onPlaySession={handlePlaySession} onDeleteSession={handleDeleteSession} />
            <CreateSessionModal isOpen={isCreateSessionModalOpen} onClose={() => setCreateSessionModalOpen(false)} onSave={handleSaveSession} />

            <div className="max-w-4xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-500 pb-2">Sonic Weaver</h1>
                    <p className="text-lg text-gray-400">Explore layered sound, pulses and noise. Creative listening only; not a treatment or a guaranteed effect.</p>
                </header>

                <main className="space-y-10">
                    <MixRecorder captureMix={audioEngine.captureMix} hasPlayingSound={isAnythingPlaying || !!activeSession} />
                    <SoundscapeCollection active={activeCollection} onPlay={playCollection} onStop={stopCollection} />
                    {activeSession && (
                        <div className="bg-sky-900/50 backdrop-blur-sm p-4 rounded-2xl shadow-lg border border-sky-500/50">
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-bold text-sky-300">{activeSession.name}</h3>
                                <span className="font-mono text-sky-300">{sessionTimeRemaining}</span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-2.5">
                                <div className="bg-sky-400 h-2.5 rounded-full" style={{ width: `${sessionProgress * 100}%` }}></div>
                            </div>
                             <button onClick={handleStopSession} className="w-full mt-4 bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-md transition-colors duration-200 flex items-center justify-center gap-2">
                                <StopIcon className="w-5 h-5" /> Stop Session
                            </button>
                        </div>
                    )}
                    
                    <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-700">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <h3 className="text-lg font-bold text-white mb-2">Save Soundscape</h3>
                                <div className="flex gap-2">
                                     <input type="text" value={presetName} onChange={e => setPresetName(e.target.value)} placeholder="Name this soundscape..." className="w-full bg-gray-700 text-white rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500 border border-gray-600 flex-grow" />
                                     <button onClick={handleSavePreset} className="bg-teal-500 hover:bg-teal-600 text-white font-bold p-2.5 rounded-md transition-colors" aria-label="Save soundscape"><SaveIcon className="w-5 h-5" /></button>
                                </div>
                            </div>
                             <div>
                                <h3 className="text-lg font-bold text-white mb-2">Manage & Create</h3>
                                <div className="flex gap-2">
                                    <button onClick={() => setCreateSessionModalOpen(true)} disabled={!isAnythingPlaying} className="w-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-4 rounded-md transition-colors flex items-center justify-center gap-2 disabled:bg-gray-600 disabled:cursor-not-allowed">
                                        <PlusCircleIcon className="w-5 h-5" /> Create Session
                                    </button>
                                    <button onClick={() => setIsPresetModalOpen(true)} className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors flex items-center justify-center gap-2">
                                        <ManagePresetsIcon className="w-5 h-5" /> Library
                                    </button>
                                </div>
                                {!isAnythingPlaying && <p className="text-xs text-gray-500 mt-1">Play a sound to create a session from it.</p>}
                            </div>
                        </div>
                    </div>

                    {/* --- Breathing Pacer Section --- */}
                    <section>
                         <GeneratorControl title="Breathing Pacer" icon={<LungsIcon className="h-8 w-8" />} isActive={breathingSettings.isPlaying} onToggle={() => setBreathingSettings(s => ({...s, isPlaying: !s.isPlaying}))} accentColor="accent-green">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                <div>
                                    <div className="flex items-center gap-1.5 mb-2">
                                        <label className="text-sm font-medium text-gray-300 block">Technique</label>
                                        <Tooltip text="Optional breath timing patterns: follow only a comfortable pace, or turn the guide off." />
                                    </div>
                                    <div className="flex flex-col space-y-2 rounded-lg bg-gray-700 p-1">
                                        {(Object.keys(BREATHING_PATTERNS) as BreathingPatternName[]).map(patternName => (
                                            <button key={patternName} onClick={() => setBreathingSettings(s => ({ ...s, pattern: patternName }))} className={`w-full py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-700 ${breathingSettings.pattern === patternName ? 'bg-green-500 text-white shadow' : 'text-gray-300 hover:bg-gray-600'}`}>
                                                {patternName}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <BreathingPacer 
                                    key={breathingPhaseIndex}
                                    phase={currentPhase?.phase ?? 'exhale'}
                                    duration={currentPhase?.duration ?? 0}
                                    isPlaying={breathingSettings.isPlaying}
                                />
                            </div>
                        </GeneratorControl>
                    </section>
                    
                    {/* --- Generator Sections --- */}
                    <section>
                        <div className="flex items-center gap-3 mb-4 text-teal-400"><BrainIcon /><h2 className="text-2xl font-bold text-white tracking-wider">Binaural Beats</h2></div>
                        <div className="space-y-6">
                            {binauralLayers.map((layer, index) => (
                                <GeneratorControl key={layer.id} title={`Binaural Beats #${index + 1}`} icon={<></>} isActive={layer.isPlaying} onToggle={() => updateLayer(setBinauralLayers, layer.id, { isPlaying: !layer.isPlaying })} accentColor="accent-teal" onRemove={binauralLayers.length > 1 ? () => removeLayer(setBinauralLayers, layer.id) : undefined} visualizer={<Visualizer analyserNode={audioEngine.binauralAnalysers.get(layer.id) || null} isActive={layer.isPlaying} barColor="#14b8a6" />} isAdvancedVisible={advancedControlsOpen[layer.id]} onToggleAdvanced={() => setAdvancedControlsOpen(p => ({...p, [layer.id]: !p[layer.id]}))} advancedControls={<WaveformAdvancedControls waveform={layer.waveform} onWaveformChange={v => updateLayer(setBinauralLayers, layer.id, { waveform: v })} isDisabled={!!activeSession} accentColor="bg-teal-500" />}>
                                    <fieldset disabled={!!activeSession} className="space-y-4">
                                        <Slider label="Base Freq" value={layer.baseFreq} min={20} max={500} step={0.1} unit="Hz" onChange={e => updateLayer(setBinauralLayers, layer.id, { baseFreq: parseFloat(e.target.value) })} accentColor="accent-teal-500" tooltipText="The carrier frequency for the binaural beat." />
                                        <Slider label="Beat Freq" value={layer.beatFreq} min={0.1} max={30} step={0.1} unit="Hz" onChange={e => updateLayer(setBinauralLayers, layer.id, { beatFreq: parseFloat(e.target.value) })} accentColor="accent-teal-500" tooltipText="The difference between the left and right ear frequencies, in Hz." />
                                        <Slider label="Volume" value={layer.vol} min={0} max={0.5} step={0.01} unit="" onChange={e => updateLayer(setBinauralLayers, layer.id, { vol: parseFloat(e.target.value) })} accentColor="accent-teal-500" />
                                    </fieldset>
                                </GeneratorControl>
                            ))}
                            <AddLayerButton onClick={() => addLayer(setBinauralLayers, defaultBinaural)} text="+ Add Binaural Beat Layer" />
                        </div>
                    </section>
                    
                    <section>
                        <div className="flex items-center gap-3 mb-4 text-purple-400"><PulseIcon /><h2 className="text-2xl font-bold text-white tracking-wider">Isochronic Tones</h2></div>
                        <div className="space-y-6">
                             {isochronicLayers.map((layer, index) => (
                                <GeneratorControl key={layer.id} title={`Isochronic Tones #${index + 1}`} icon={<></>} isActive={layer.isPlaying} onToggle={() => updateLayer(setIsochronicLayers, layer.id, { isPlaying: !layer.isPlaying })} accentColor="accent-purple" onRemove={isochronicLayers.length > 1 ? () => removeLayer(setIsochronicLayers, layer.id) : undefined} visualizer={<Visualizer analyserNode={audioEngine.isochronicAnalysers.get(layer.id) || null} isActive={layer.isPlaying} barColor="#a855f7" />} isAdvancedVisible={advancedControlsOpen[layer.id]} onToggleAdvanced={() => setAdvancedControlsOpen(p => ({...p, [layer.id]: !p[layer.id]}))} advancedControls={<WaveformAdvancedControls waveform={layer.waveform} onWaveformChange={v => updateLayer(setIsochronicLayers, layer.id, { waveform: v })} isDisabled={!!activeSession} accentColor="bg-purple-500" />}>
                                    <fieldset disabled={!!activeSession} className="space-y-4">
                                        <Slider label="Tone Freq" value={layer.toneFreq} min={20} max={500} step={0.1} unit="Hz" onChange={e => updateLayer(setIsochronicLayers, layer.id, { toneFreq: parseFloat(e.target.value) })} accentColor="accent-purple-500" tooltipText="The core pitch of the isochronic tone." />
                                        <Slider label="Pulse Rate" value={layer.pulseFreq} min={0.1} max={30} step={0.1} unit="Hz" onChange={e => updateLayer(setIsochronicLayers, layer.id, { pulseFreq: parseFloat(e.target.value) })} accentColor="accent-purple-500" tooltipText="How many times per second the tone pulses." />
                                        <Slider label="Volume" value={layer.vol} min={0} max={0.5} step={0.01} unit="" onChange={e => updateLayer(setIsochronicLayers, layer.id, { vol: parseFloat(e.target.value) })} accentColor="accent-purple-500" />
                                    </fieldset>
                                </GeneratorControl>
                            ))}
                            <AddLayerButton onClick={() => addLayer(setIsochronicLayers, defaultIsochronic)} text="+ Add Isochronic Tone Layer" />
                        </div>
                    </section>

                    <section>
                        <div className="flex items-center gap-3 mb-4 text-sky-400"><WaveIcon /><h2 className="text-2xl font-bold text-white tracking-wider">Stochastic Noise</h2></div>
                        <div className="space-y-6">
                            {noiseLayers.map((layer, index) => (
                                <GeneratorControl key={layer.id} title={`Stochastic Noise #${index + 1}`} icon={<></>} isActive={layer.isPlaying} onToggle={() => updateLayer(setNoiseLayers, layer.id, { isPlaying: !layer.isPlaying })} accentColor="accent-sky" onRemove={noiseLayers.length > 1 ? () => removeLayer(setNoiseLayers, layer.id) : undefined} visualizer={<Visualizer analyserNode={audioEngine.noiseAnalysers.get(layer.id) || null} isActive={layer.isPlaying} barColor="#0ea5e9" />} isAdvancedVisible={advancedControlsOpen[layer.id]} onToggleAdvanced={() => setAdvancedControlsOpen(p => ({...p, [layer.id]: !p[layer.id]}))} advancedControls={<NoiseAdvancedControls filterFreq={layer.filterFreq} onFilterFreqChange={v => updateLayer(setNoiseLayers, layer.id, { filterFreq: v })} filterQ={layer.filterQ} onFilterQChange={v => updateLayer(setNoiseLayers, layer.id, { filterQ: v })} isDisabled={!!activeSession} noiseType={layer.type} />}>
                                    <fieldset disabled={!!activeSession} className="space-y-4">
                                        <div>
                                            <div className="flex items-center gap-1.5 mb-2">
                                                <label className="text-sm font-medium text-gray-300 block">Noise Type</label>
                                                <Tooltip text="White: Equal energy across frequencies, effective for blocking distracting sounds. Pink: Balanced with more bass, resembling rainfall and often found soothing. Brown: A deep rumble, like a waterfall, excellent for masking low-frequency noise." />
                                            </div>
                                            <div className="grid grid-cols-3 gap-2 rounded-lg bg-gray-700 p-1">
                                                {(Object.values(NoiseType)).map(type => (
                                                    <button key={type} onClick={() => updateLayer(setNoiseLayers, layer.id, { type })} className={`w-full py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-700 ${layer.type === type ? 'bg-sky-500 text-white shadow' : 'text-gray-300 hover:bg-gray-600'}`}>
                                                        {type.charAt(0).toUpperCase() + type.slice(1)}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <Slider label="Volume" value={layer.vol} min={0} max={0.5} step={0.01} unit="" onChange={e => updateLayer(setNoiseLayers, layer.id, { vol: parseFloat(e.target.value) })} accentColor="accent-sky-500" />
                                    </fieldset>
                                </GeneratorControl>
                            ))}
                           <AddLayerButton onClick={() => addLayer(setNoiseLayers, defaultNoise)} text="+ Add Noise Layer" />
                        </div>
                    </section>
                </main>
                <footer className="text-center mt-12 text-gray-500 text-sm">
                    <p>Built with React, TypeScript, and the Web Audio API.</p>
                    <p>Use headphones for the best Binaural Beats experience.</p>
                </footer>
            </div>
        </div>
    );
};

export default App;