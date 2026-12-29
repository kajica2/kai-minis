import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AudioManager } from './services/audioManager';
import { PlatonicSolid, CelestialBase, NoiseType, type SolidData, BiorhythmValues } from './types';
import { PLATONIC_SOLIDS_DATA } from './constants';
import { Icon } from './components/Icon';
import { ControlSlider } from './components/ControlSlider';
import { NoiseGeneratorControl } from './components/NoiseGeneratorControl';
import { calculateBiorhythms } from './services/biorhythm';

const App: React.FC = () => {
  const audioManagerRef = useRef<AudioManager | null>(null);
  const [isAudioInitialized, setIsAudioInitialized] = useState(false);
  const [isPlayingSequence, setIsPlayingSequence] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [lastRecordingUrl, setLastRecordingUrl] = useState<string | null>(null);

  // State for controls
  const [celestialBase, setCelestialBase] = useState<CelestialBase>(CelestialBase.Moon);
  const [masterVolume, setMasterVolume] = useState(0.7);
  const [temperature, setTemperature] = useState(0.1);
  const [variationRange, setVariationRange] = useState(1.0);
  const [noisePersistence, setNoisePersistence] = useState(1.0);
  
  const [whiteNoiseVolume, setWhiteNoiseVolume] = useState(0);
  const [whiteNoiseFilter, setWhiteNoiseFilter] = useState(20000);
  const [brownNoiseVolume, setBrownNoiseVolume] = useState(0);
  const [brownNoiseFilter, setBrownNoiseFilter] = useState(20000);
  
  const [wavesEnabled, setWavesEnabled] = useState(false);
  const [isSweepEnabled, setIsSweepEnabled] = useState(false);
  const [sweepDuration, setSweepDuration] = useState(30);

  const [birthDate, setBirthDate] = useState<string>('');
  const [biorhythmEnabled, setBiorhythmEnabled] = useState(false);
  const [currentBiorhythms, setCurrentBiorhythms] = useState<BiorhythmValues | null>(null);

  const isDisabled = isPlayingSequence || !isAudioInitialized;
  const isBiorhythmActive = biorhythmEnabled && !!birthDate;

  const initializeAudio = useCallback(async () => {
    if (!isAudioInitialized) {
      const manager = new AudioManager();
      const success = await manager.initialize();
      if (success) {
        audioManagerRef.current = manager;
        setIsAudioInitialized(true);
        manager.setMasterVolume(0.7);
        manager.setNoisePersistence(1.0);
      } else {
        alert("Failed to initialize Web Audio API. Please use a modern browser and allow audio playback.");
      }
    }
  }, [isAudioInitialized]);
  
  const handlePlaySolid = (solid: PlatonicSolid) => {
    if (!isAudioInitialized || !audioManagerRef.current) return;
    audioManagerRef.current.playSolid(solid, celestialBase, temperature, variationRange);
  };
  
  const handlePlaySequence = async () => {
    if (isPlayingSequence || !isAudioInitialized) return;
    setIsPlayingSequence(true);
    setLastRecordingUrl(null);

    const solidsInOrder = Object.values(PLATONIC_SOLIDS_DATA);
    for (const solid of solidsInOrder) {
      handlePlaySolid(solid.name);
      await new Promise(resolve => setTimeout(resolve, 6000));
    }
    
    setIsPlayingSequence(false);
  };

  const handlePanicStop = () => {
    if (!isAudioInitialized || !audioManagerRef.current) return;
    audioManagerRef.current.panicStop();
    setIsPlayingSequence(false);
  };
  
  const handleToggleRecording = async () => {
    if (!isAudioInitialized || !audioManagerRef.current) return;
    if (isRecording) {
      const url = await audioManagerRef.current.stopRecording();
      setLastRecordingUrl(url);
      setIsRecording(false);
    } else {
      setLastRecordingUrl(null);
      audioManagerRef.current.startRecording();
      setIsRecording(true);
    }
  };

  const handleToggleWaves = () => {
    if (!audioManagerRef.current) return;
    const newWavesState = !wavesEnabled;
    audioManagerRef.current.toggleWaves(newWavesState);
    setWavesEnabled(newWavesState);
  };

  // Effects to update audio parameters
  useEffect(() => { audioManagerRef.current?.setMasterVolume(masterVolume); }, [masterVolume]);
  useEffect(() => { audioManagerRef.current?.setNoisePersistence(noisePersistence); }, [noisePersistence]);
  useEffect(() => { audioManagerRef.current?.setNoiseVolume(NoiseType.White, whiteNoiseVolume); }, [whiteNoiseVolume]);
  useEffect(() => { audioManagerRef.current?.setNoiseFilter(NoiseType.White, whiteNoiseFilter); }, [whiteNoiseFilter]);
  useEffect(() => { audioManagerRef.current?.setNoiseVolume(NoiseType.Brown, brownNoiseVolume); }, [brownNoiseVolume]);
  useEffect(() => { audioManagerRef.current?.setNoiseFilter(NoiseType.Brown, brownNoiseFilter); }, [brownNoiseFilter]);

  useEffect(() => {
    const manager = audioManagerRef.current;
    if (!manager) return;
    
    manager.toggleFilterSweep(isSweepEnabled, sweepDuration);

    if (!isSweepEnabled) {
      manager.setNoiseFilter(NoiseType.White, whiteNoiseFilter);
      manager.setNoiseFilter(NoiseType.Brown, brownNoiseFilter);
    }
  }, [isSweepEnabled, sweepDuration, whiteNoiseFilter, brownNoiseFilter, isAudioInitialized]);

  // Effect for biorhythm
  useEffect(() => {
    const manager = audioManagerRef.current;
    if (!manager) return;

    if (isBiorhythmActive) {
      const [year, month, day] = birthDate.split('-').map(Number);
      const dateOfBirth = new Date(year, month - 1, day);
      
      const biorhythms = calculateBiorhythms(dateOfBirth);
      setCurrentBiorhythms(biorhythms);
      manager.setBiorhythmModulation(biorhythms);
    } else {
      setCurrentBiorhythms(null);
      manager.setBiorhythmModulation(null);
    }
  }, [isBiorhythmActive, birthDate, isAudioInitialized]);

  const SolidButton: React.FC<{ solidData: SolidData }> = ({ solidData }) => (
    <button
      onClick={() => handlePlaySolid(solidData.name)}
      disabled={isDisabled}
      className={`px-4 py-3 font-bold text-white rounded-lg shadow-md transition-all duration-200 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none ${solidData.color}`}
    >
      <div className="flex flex-col items-center">
        <span>{solidData.name}</span>
        <span className="text-xs font-normal opacity-80">{solidData.element}</span>
      </div>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex items-center justify-center p-4 font-sans" onClick={initializeAudio}>
      {!isAudioInitialized ? (
          <div className="text-center p-8 border-2 border-dashed border-gray-600 rounded-lg">
              <h1 className="text-3xl font-bold text-indigo-400 mb-4">Welcome to the Sirenic Engine</h1>
              <p className="text-lg text-gray-300">Click anywhere to activate the audio context and begin your sonic journey.</p>
          </div>
      ) : (
        <div className="w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 bg-gray-800 p-6 rounded-xl shadow-lg flex flex-col space-y-4">
              <h2 className="text-2xl font-bold text-center text-indigo-400">Platonic Solids</h2>
              <div className="grid grid-cols-2 gap-3">
                {Object.values(PLATONIC_SOLIDS_DATA).map(solid => <SolidButton key={solid.name} solidData={solid} />)}
              </div>
              <div className="pt-4 space-y-3">
                <button onClick={handlePlaySequence} disabled={isDisabled} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-md transition-colors duration-200 disabled:bg-indigo-900 disabled:opacity-50 disabled:cursor-not-allowed">
                  <Icon name="sequence"/> Play Sequence
                </button>
                <button onClick={handlePanicStop} className="w-full px-4 py-3 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-md transition-colors duration-200">
                  Panic Stop
                </button>
              </div>
          </div>

          <div className="md:col-span-2 bg-gray-800 p-6 rounded-xl shadow-lg flex flex-col space-y-5">
            <h2 className="text-2xl font-bold text-center text-indigo-400">Sirenic Engine Controls</h2>
            
            <div className="flex items-center justify-center space-x-4 bg-gray-900/50 p-3 rounded-lg">
                <span className="font-medium">Celestial Base:</span>
                <div className="flex gap-2">
                  {(Object.values(CelestialBase)).map(base => (
                    <button key={base} onClick={() => setCelestialBase(base)} disabled={isDisabled} className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors duration-200 ${celestialBase === base ? 'bg-indigo-600 text-white' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'} disabled:opacity-50 disabled:cursor-not-allowed`}>
                      {base}
                    </button>
                  ))}
                </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <ControlSlider label="Master Volume" value={masterVolume} onChange={e => setMasterVolume(Number(e.target.value))} />
              <ControlSlider label="Temperature" value={temperature} onChange={e => setTemperature(Number(e.target.value))} max={2} disabled={isBiorhythmActive} />
              <ControlSlider label="Variation Range" value={variationRange} onChange={e => setVariationRange(Number(e.target.value))} max={10} step={0.1} disabled={isBiorhythmActive} />
              <ControlSlider label="Noise Persistence" value={noisePersistence} onChange={e => setNoisePersistence(Number(e.target.value))} min={0} max={20} step={0.1} />
            </div>

            <div className="pt-2">
              <h3 className="text-lg font-semibold text-center mb-3 text-indigo-300">Date-cycle Modulation</h3><p className="text-xs text-gray-400 text-center mb-3">Creative date-based modulation only; not a measure of health, mood or ability. Your date stays in this page.</p>
              <div className="flex flex-col space-y-4 bg-gray-900/50 p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                      <span className="font-medium">Enable date cycles</span>
                      <button
                          onClick={() => setBiorhythmEnabled(!biorhythmEnabled)}
                          disabled={isDisabled}
                          className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors duration-300 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${biorhythmEnabled ? 'bg-indigo-600' : 'bg-gray-700'}`}
                          aria-pressed={biorhythmEnabled}
                      >
                          <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform duration-300 ${biorhythmEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                  </div>
                  <div>
                      <label htmlFor="birthdate" className="block text-sm font-medium text-gray-300 mb-2">Reference date (optional)</label>
                      <input
                          type="date"
                          id="birthdate"
                          value={birthDate}
                          onChange={e => setBirthDate(e.target.value)}
                          disabled={isDisabled || !biorhythmEnabled}
                          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-gray-200 focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                  </div>
                  {isBiorhythmActive && currentBiorhythms && (
                      <div className="text-xs font-mono text-gray-400 space-y-1 pt-2 border-t border-gray-700">
                          <p>23-day cycle: <span className="font-bold text-green-400">{currentBiorhythms.physical.toFixed(3)}</span></p>
                          <p>28-day cycle: <span className="font-bold text-blue-400">{currentBiorhythms.emotional.toFixed(3)}</span></p>
                          <p>33-day cycle: <span className="font-bold text-purple-400">{currentBiorhythms.intellectual.toFixed(3)}</span></p>
                      </div>
                  )}
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-lg font-semibold text-center mb-3 text-indigo-300">Ambiance</h3>
              <div className="flex items-center justify-between bg-gray-900/50 p-3 rounded-lg">
                <span className="font-medium">Ocean Waves</span>
                <button
                  onClick={handleToggleWaves}
                  disabled={isDisabled}
                  className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors duration-300 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${wavesEnabled ? 'bg-indigo-600' : 'bg-gray-700'}`}
                  aria-pressed={wavesEnabled}
                >
                  <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform duration-300 ${wavesEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-lg font-semibold text-center mb-3 text-indigo-300">Filter Sweep</h3>
              <div className="flex flex-col space-y-4 bg-gray-900/50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Enable Sweep</span>
                  <button
                    onClick={() => setIsSweepEnabled(!isSweepEnabled)}
                    disabled={isDisabled}
                    className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors duration-300 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${isSweepEnabled ? 'bg-indigo-600' : 'bg-gray-700'}`}
                    aria-pressed={isSweepEnabled}
                  >
                    <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform duration-300 ${isSweepEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                </div>
                <ControlSlider
                  label="Sweep Duration (s)"
                  value={sweepDuration}
                  onChange={e => setSweepDuration(Number(e.target.value))}
                  min={5}
                  max={120}
                  step={1}
                  disabled={isDisabled || !isSweepEnabled}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <NoiseGeneratorControl type={NoiseType.White} volume={whiteNoiseVolume} onVolumeChange={e => setWhiteNoiseVolume(Number(e.target.value))} filter={whiteNoiseFilter} onFilterChange={e => setWhiteNoiseFilter(Number(e.target.value))} disabled={isDisabled} sweepActive={isSweepEnabled} />
              <NoiseGeneratorControl type={NoiseType.Brown} volume={brownNoiseVolume} onVolumeChange={e => setBrownNoiseVolume(Number(e.target.value))} filter={brownNoiseFilter} onFilterChange={e => setBrownNoiseFilter(Number(e.target.value))} disabled={isDisabled} sweepActive={isSweepEnabled} />
            </div>

            <div className="flex items-center justify-center gap-4 pt-2">
              <button onClick={handleToggleRecording} disabled={isPlayingSequence} className={`flex items-center justify-center gap-2 px-5 py-2 font-bold rounded-lg shadow-md transition-all duration-200 ${isRecording ? 'bg-red-600 hover:bg-red-700 animate-pulse' : 'bg-gray-600 hover:bg-gray-500'}`}>
                <Icon name="record" className="w-5 h-5"/>
                {isRecording ? 'Stop Recording' : 'Record'}
              </button>
              {lastRecordingUrl && (
                <a href={lastRecordingUrl} download="sirenic_engine_scape.mp3" className="flex items-center justify-center gap-2 px-5 py-2 bg-green-600 hover:bg-green-700 font-bold rounded-lg shadow-md transition-colors duration-200">
                  <Icon name="download" className="w-5 h-5" />
                  Download
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
