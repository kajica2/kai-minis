import React, { useState, useEffect } from 'react';
import { PRESETS, WORD_LIST, STOP_WORDS, LOCAL_STORAGE_CUSTOM_PRESETS_KEY, LOCAL_STORAGE_SAVED_TEXTS_KEY } from '../constants';
import type { Preset, CustomPreset, SessionMode, SavedText } from '../types';

interface WelcomeScreenProps {
  onStart: (mode: SessionMode, config: any) => void;
}

const getCustomPresets = (): CustomPreset[] => {
    try {
        const saved = window.localStorage.getItem(LOCAL_STORAGE_CUSTOM_PRESETS_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.error("Failed to load custom presets", e);
        return [];
    }
};

const saveCustomPresets = (presets: CustomPreset[]) => {
    try {
        window.localStorage.setItem(LOCAL_STORAGE_CUSTOM_PRESETS_KEY, JSON.stringify(presets));
    } catch (e) {
        console.error("Failed to save custom presets", e);
    }
};

const getSavedTexts = (): SavedText[] => {
    try {
        const saved = window.localStorage.getItem(LOCAL_STORAGE_SAVED_TEXTS_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        console.error("Failed to load saved texts", e);
        return [];
    }
};

const saveSavedTexts = (texts: SavedText[]) => {
    try {
        window.localStorage.setItem(LOCAL_STORAGE_SAVED_TEXTS_KEY, JSON.stringify(texts));
    } catch (e) {
        console.error("Failed to save texts", e);
    }
};

const extractKeywords = (text: string, count: number = 25): string[] => {
    if (!text) return [];
    const cleanedText = text.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").replace(/\s\s+/g, ' ');
    const words = cleanedText.split(' ');
    const filteredWords = words.filter(word => !STOP_WORDS.includes(word) && word.length > 3);
    const wordFrequencies: { [key: string]: number } = Object.create(null);
    for (const word of filteredWords) { wordFrequencies[word] = (wordFrequencies[word] || 0) + 1; }
    const sortedWords = Object.keys(wordFrequencies).sort((a, b) => wordFrequencies[b] - wordFrequencies[a]);
    return sortedWords.slice(0, count);
};

const MODES_INFO: Record<SessionMode, { title: string, description: string }> = {
    kineticField: { title: 'Kinetic Field', description: 'Immerse yourself in a field of affirmations. The classic, full-screen kinetic typography experience.' },
    subliminalField: { title: 'Gentle Word Field', description: 'Build a persistent field of words with slowly changing, visible accent words.' },
    thoughtReframing: { title: 'Thought Reframing', description: 'Explore a thought alongside alternative words and perspectives.' },
    mindfulObservation: { title: 'Mindful Observation', description: 'Observe words drifting like clouds. Observe the changing typography at your own pace.' },
    somaticBreathing: { title: 'Somatic Breathing', description: 'Sync your breath with a visual pacemaker that influences the entire environment. Follow at a comfortable pace, or skip.' },
    wordStorm: { title: 'Word Storm', description: 'A high-energy session where words fly across the screen. An energetic typography experiment for brainstorming.' },
    textFocus: { title: 'Text Focus', description: 'Read your own text in paced short lines at a selectable reading speed.' },
    mindfulJournaling: { title: 'Mindful Journaling', description: 'A quiet space to write your thoughts. Entries are saved in browser storage on this site, not encrypted or synced.' }
};

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  const [selectedMode, setSelectedMode] = useState<SessionMode | null>(null);
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(getCustomPresets);
  const [savedTexts, setSavedTexts] = useState<SavedText[]>(getSavedTexts);
  
  // Config state
  const [affirmation, setAffirmation] = useState('');
  const [wordList, setWordList] = useState<string[]>(WORD_LIST);
  const [duration, setDuration] = useState(0); // 0 for continuous
  const [negativeThought, setNegativeThought] = useState('');
  const [focusText, setFocusText] = useState('');
  const [wpm, setWpm] = useState(250);
  
  // UI state
  const [view, setView] = useState<'presets' | 'fromText'>('presets');
  const [textFocusView, setTextFocusView] = useState<'paste' | 'saved'>('paste');
  const [pastedText, setPastedText] = useState('');
  const [keywordCount, setKeywordCount] = useState(25);
  const [showSaveButton, setShowSaveButton] = useState(false);

  const handleStart = () => {
    if (!selectedMode) return;
    let config: any = { duration, words: wordList.length ? wordList : WORD_LIST };
    switch (selectedMode) {
      case 'kineticField':
      case 'subliminalField':
        if (!affirmation.trim()) return;
        config = { ...config, affirmation: affirmation.trim() };
        break;
      case 'thoughtReframing':
        if (!negativeThought.trim()) return;
        config = { ...config, negativeThought: negativeThought.trim() };
        break;
      case 'textFocus':
        if(!focusText.trim()) return;
        config = { ...config, text: focusText, wpm: wpm };
        break;
    }
    onStart(selectedMode, config);
  };

  const handleBack = () => {
    setSelectedMode(null);
    setAffirmation('');
    setNegativeThought('');
    setWordList(WORD_LIST);
    setShowSaveButton(false);
  };
  
  const handlePresetClick = (preset: Preset | CustomPreset) => {
    if ('affirmation' in preset) setAffirmation(preset.affirmation);
    else setAffirmation(`My focus is on ${preset.words.slice(0,2).join(', ')}.`);
    setWordList(preset.words);
  };
  
  const handleAnalyzeText = () => {
      const keywords = extractKeywords(pastedText, keywordCount);
      setWordList(keywords.length ? keywords : WORD_LIST);
      setShowSaveButton(keywords.length > 0);
      if (!affirmation.trim() && keywords.length > 2) {
          const suggested = "I embody " + keywords.slice(0, 3).join(', ') + '.';
          setAffirmation(suggested);
      }
  };
  
  const handleSaveList = () => {
      const name = prompt("Enter a name for this word list:", "My Custom List");
      if(name && name.trim()) {
          const newList: CustomPreset = { name: name.trim(), words: wordList };
          const updatedPresets = [...customPresets, newList];
          setCustomPresets(updatedPresets);
          saveCustomPresets(updatedPresets);
          setShowSaveButton(false);
      }
  };

  const handleDeleteList = (listName: string) => {
      if (window.confirm(`Are you sure you want to delete the list "${listName}"?`)) {
          const updatedPresets = customPresets.filter(p => p.name !== listName);
          setCustomPresets(updatedPresets);
          saveCustomPresets(updatedPresets);
      }
  };

  const handleSaveText = () => {
      const name = prompt("Enter a name for this text:", "My Saved Text");
      if (name && name.trim() && focusText.trim()) {
          const newText: SavedText = { name: name.trim(), content: focusText.trim() };
          const updatedTexts = [...savedTexts, newText];
          setSavedTexts(updatedTexts);
          saveSavedTexts(updatedTexts);
      }
  };

  const handleDeleteText = (textName: string) => {
      if (window.confirm(`Are you sure you want to delete the text "${textName}"?`)) {
          const updatedTexts = savedTexts.filter(t => t.name !== textName);
          setSavedTexts(updatedTexts);
          saveSavedTexts(updatedTexts);
      }
  };

  const handleSelectText = (text: SavedText) => {
      setFocusText(text.content);
      setTextFocusView('paste'); // Switch back to the paste view to show the selected text
  };

  const durations = [ { label: '5 min', value: 5 }, { label: '15 min', value: 15 }, { label: '30 min', value: 30 }, { label: 'Continuous', value: 0 }];
  
  const renderWordListConfig = () => (
    <>
      <div className="flex justify-center bg-gray-900 border border-gray-700 rounded-md p-1">
          <button onClick={() => setView('presets')} className={`w-1/2 py-2 rounded text-sm transition-colors ${view === 'presets' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Use Saved Lists</button>
          <button onClick={() => setView('fromText')} className={`w-1/2 py-2 rounded text-sm transition-colors ${view === 'fromText' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Create from Text</button>
      </div>
      {view === 'presets' ? (
           <div className="text-center">
              <p className="text-sm text-gray-500 mb-3">Choose a preset or one of your saved lists:</p>
              <div className="flex flex-wrap justify-center gap-3">
              {PRESETS.map((preset) => ( <button key={preset.name} onClick={() => handlePresetClick(preset)} className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-md text-sm hover:bg-gray-700 hover:text-white transition-colors">{preset.name}</button> ))}
              {customPresets.map((preset) => ( 
                <div key={preset.name} className="relative group">
                    <button onClick={() => handlePresetClick(preset)} className="px-4 py-2 bg-indigo-900 border border-indigo-700 rounded-md text-sm hover:bg-indigo-800 hover:text-white transition-colors">{preset.name}</button>
                    <button onClick={() => handleDeleteList(preset.name)} className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 rounded-full text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">&times;</button>
                </div>
              ))}
              </div>
          </div>
      ) : (
           <div className="space-y-6">
               <div>
                  <p className="text-sm text-gray-500 mb-3 text-center">Paste any text below to extract keywords for your session.</p>
                  <textarea value={pastedText} onChange={(e) => setPastedText(e.target.value)} className="w-full h-40 p-3 bg-gray-800 border border-gray-600 rounded-md text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Paste your article, notes, or chapter here..."/>
              </div>
               <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-col space-y-2 w-full sm:w-auto">
                      <label htmlFor="keyword-count-slider" className="text-sm text-gray-400">Keyword Count: {keywordCount}</label>
                      <input id="keyword-count-slider" type="range" min="10" max="50" step="5" value={keywordCount} onChange={(e) => setKeywordCount(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                  </div>
                  <button onClick={handleAnalyzeText} disabled={!pastedText.trim()} className="w-full sm:w-auto px-6 py-2 bg-indigo-600 text-white rounded-md disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors">Analyze & Extract</button>
              </div>
               {wordList !== WORD_LIST && wordList.length > 0 && (
                   <div className="pt-4 border-t border-gray-800">
                       <div className="flex justify-between items-center mb-3">
                         <p className="text-sm text-gray-500 text-center">Extracted Keywords:</p>
                         {showSaveButton && <button onClick={handleSaveList} className="text-xs text-blue-400 hover:text-blue-300">Save this List</button>}
                       </div>
                       <div className="flex flex-wrap justify-center gap-2 bg-gray-900 p-3 rounded-md">
                           {wordList.map(word => <span key={word} className="px-3 py-1 bg-gray-700 text-gray-200 rounded-full text-xs">{word}</span>)}
                       </div>
                   </div>
               )}
          </div>
      )}
    </>
  );

  const renderTextFocusConfig = () => (
    <div className="space-y-6 animate-fade-in">
        <div className="flex justify-center bg-gray-900 border border-gray-700 rounded-md p-1">
            <button onClick={() => setTextFocusView('paste')} className={`w-1/2 py-2 rounded text-sm transition-colors ${textFocusView === 'paste' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Paste New Text</button>
            <button onClick={() => setTextFocusView('saved')} className={`w-1/2 py-2 rounded text-sm transition-colors ${textFocusView === 'saved' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>Use Saved Text</button>
        </div>
        
        {textFocusView === 'paste' ? (
            <div className="space-y-4">
                <p className="text-sm text-gray-500 text-center">Paste the text you want to focus on below.</p>
                <textarea value={focusText} onChange={(e) => setFocusText(e.target.value)} className="w-full h-48 p-3 bg-gray-800 border border-gray-600 rounded-md text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Paste your article, study notes, or any text here..."/>
                <div className="text-center">
                    <button onClick={handleSaveText} disabled={!focusText.trim()} className="px-5 py-2 bg-indigo-600 text-white rounded-md text-sm disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors">Save Text</button>
                </div>
            </div>
        ) : (
            <div className="text-center">
                <p className="text-sm text-gray-500 mb-3">Choose a saved text to read:</p>
                <div className="flex flex-wrap justify-center gap-3">
                    {savedTexts.length > 0 ? savedTexts.map((text) => ( 
                        <div key={text.name} className="relative group">
                            <button onClick={() => handleSelectText(text)} className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-md text-sm hover:bg-gray-700 hover:text-white transition-colors max-w-[200px] truncate" title={text.name}>{text.name}</button>
                            <button onClick={() => handleDeleteText(text.name)} className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 rounded-full text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">&times;</button>
                        </div>
                    )) : <p className="text-gray-600">You have no saved texts.</p>}
                </div>
            </div>
        )}

        <div className="flex flex-col space-y-2 pt-4 border-t border-gray-800">
            <label htmlFor="wpm-slider" className="text-sm text-gray-400 text-center">Reading Speed: {wpm} WPM</label>
            <input id="wpm-slider" type="range" min="100" max="900" step="25" value={wpm} onChange={(e) => setWpm(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
        </div>
    </div>
  );
  
  const renderModeSelection = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
        {Object.entries(MODES_INFO).map(([key, {title, description}]) => (
            <button key={key} onClick={() => setSelectedMode(key as SessionMode)} className="bg-gray-900 border border-gray-700 rounded-lg p-6 text-left hover:bg-gray-800 hover:border-blue-500 transition-all duration-300 transform hover:scale-105">
                <h3 className="text-xl text-white mb-2">{title}</h3>
                <p className="text-sm text-gray-500">{description}</p>
            </button>
        ))}
    </div>
  );

  const renderConfigScreen = () => (
    <div className="space-y-8">
        <header className="text-center animate-fade-in"> <h2 className="text-3xl text-white mb-2">{MODES_INFO[selectedMode!].title}</h2> <p className="text-gray-500">{MODES_INFO[selectedMode!].description}</p> </header>
        <main className="space-y-6">
            {(selectedMode === 'kineticField' || selectedMode === 'subliminalField') && <><input type="text" value={affirmation} onChange={(e) => setAffirmation(e.target.value)} placeholder="Enter your core affirmation..." className="w-full p-4 bg-gray-900 border border-gray-700 rounded-md text-center text-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" />{renderWordListConfig()}</>}
            {selectedMode === 'wordStorm' && renderWordListConfig()}
            {selectedMode === 'textFocus' && renderTextFocusConfig()}
            {selectedMode === 'thoughtReframing' && <div className="space-y-6 animate-fade-in"><p className="text-sm text-gray-500 text-center">What is a negative automatic thought on your mind?</p><input type="text" value={negativeThought} onChange={(e) => setNegativeThought(e.target.value)} placeholder="e.g., I am not good enough..." className="w-full p-4 bg-gray-900 border border-gray-700 rounded-md text-center text-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"/></div>}
            {(selectedMode === 'mindfulObservation' || selectedMode === 'somaticBreathing' || selectedMode === 'mindfulJournaling') && (<p className="text-center text-gray-400 animate-fade-in">Prepare for your session.</p>)}
            <div className="text-center pt-4 border-t border-gray-800 animate-fade-in">
                <p className="text-sm text-gray-500 mb-3">Session duration:</p>
                <div className="flex justify-center bg-gray-900 border border-gray-700 rounded-md p-1">
                    {durations.map(d => ( <button key={d.value} onClick={() => setDuration(d.value)} className={`w-1/4 py-2 rounded text-sm transition-colors ${duration === d.value ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800'}`}>{d.label}</button>))}
                </div>
            </div>
        </main>
        <footer className="flex justify-center items-center pt-4 space-x-6 animate-fade-in">
            <button onClick={handleBack} className="px-6 py-3 text-gray-500 hover:text-white transition-colors">Back</button>
            <button onClick={handleStart} className="px-10 py-3 bg-blue-600 text-white rounded-md disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-blue-500 transition-colors">Begin</button>
        </footer>
    </div>
  );

  return (
    <div className="w-full h-[100dvh] overflow-y-auto bg-black flex flex-col items-center font-mono text-gray-300">
      <nav className="w-full max-w-4xl px-6 pt-4"><a href="../../" className="text-gray-300 hover:text-white text-sm">← KAI Minis</a></nav><div className="w-11/12 max-w-4xl px-4 py-8 sm:p-8 rounded-lg space-y-8 my-auto">
        {!selectedMode ? (
            <>
            <header className="text-center animate-fade-in">
                <h1 className="text-3xl md:text-4xl text-white mb-2">Kinetic Affirmations</h1>
                <p className="text-gray-400">A creative reflection and typography studio. Not a treatment or a guaranteed health benefit.</p><p className="text-xs text-gray-500 mt-2">Animated text and optional sound. Choose a quieter mode or exit anytime.</p>
            </header>
            {renderModeSelection()}
            </>
        ) : renderConfigScreen()}
      </div>
       <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
       `}</style>
    </div>
  );
};