import { Home } from "./Home";
import { Prompt } from "./Prompt";
import { read, save, MODES_INFO, type Stage } from "../studio";
import { LOCAL_STORAGE_KEY } from "../constants";
import React, { useState, useEffect } from "react";
import {
  PRESETS,
  WORD_LIST,
  STOP_WORDS,
  LOCAL_STORAGE_CUSTOM_PRESETS_KEY,
  LOCAL_STORAGE_SAVED_TEXTS_KEY,
} from "../constants";
import type { Preset, CustomPreset, SessionMode, SavedText } from "../types";

type WelcomeScreenProps = Omit<
  React.ComponentProps<typeof Home>,
  "pick" | "run"
> & {
  onStart: (items: Stage[], quick?: boolean, intro?: boolean) => void;
};

const getCustomPresets = (): CustomPreset[] => {
  try {
    const saved = window.localStorage.getItem(LOCAL_STORAGE_CUSTOM_PRESETS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Failed to load custom presets", e);
    return [];
  }
};

const saveCustomPresets = (presets: CustomPreset[]) => {
  try {
    window.localStorage.setItem(
      LOCAL_STORAGE_CUSTOM_PRESETS_KEY,
      JSON.stringify(presets),
    );
  } catch (e) {
    console.error("Failed to save custom presets", e);
  }
};

const getSavedTexts = (): SavedText[] => {
  try {
    const saved = window.localStorage.getItem(LOCAL_STORAGE_SAVED_TEXTS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Failed to load saved texts", e);
    return [];
  }
};

const saveSavedTexts = (texts: SavedText[]) => {
  try {
    window.localStorage.setItem(
      LOCAL_STORAGE_SAVED_TEXTS_KEY,
      JSON.stringify(texts),
    );
  } catch (e) {
    console.error("Failed to save texts", e);
  }
};

const extractKeywords = (text: string, count: number = 25): string[] => {
  if (!text) return [];
  const cleanedText = text
    .toLowerCase()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "")
    .replace(/\s\s+/g, " ");
  const words = cleanedText.split(" ");
  const filteredWords = words.filter(
    (word) => !STOP_WORDS.includes(word) && word.length > 3,
  );
  const wordFrequencies: { [key: string]: number } = Object.create(null);
  for (const word of filteredWords) {
    wordFrequencies[word] = (wordFrequencies[word] || 0) + 1;
  }
  const sortedWords = Object.keys(wordFrequencies).sort(
    (a, b) => wordFrequencies[b] - wordFrequencies[a],
  );
  return sortedWords.slice(0, count);
};

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStart,
  ...home
}) => {
  const [selectedMode, setSelectedMode] = useState<SessionMode | null>(null);
  const [customPresets, setCustomPresets] =
    useState<CustomPreset[]>(getCustomPresets);
  const [savedTexts, setSavedTexts] = useState<SavedText[]>(getSavedTexts);

  // Config state
  const [affirmation, setAffirmation] = useState("");
  const [wordList, setWordList] = useState<string[]>(WORD_LIST);
  const [duration, setDuration] = useState(3);
  const [intro, setIntro] = useState(() => read("intro", false));
  useEffect(() => {
    document.querySelector(".welcome")?.scrollTo(0, 0);
  }, [selectedMode, home.steps]);
  const [negativeThought, setNegativeThought] = useState("");
  const [focusText, setFocusText] = useState("");
  const [wpm, setWpm] = useState(250);

  // UI state
  const [view, setView] = useState<"presets" | "fromText">("presets");
  const [textFocusView, setTextFocusView] = useState<"paste" | "saved">(
    "paste",
  );
  const [pastedText, setPastedText] = useState("");
  const [keywordCount, setKeywordCount] = useState(25);
  const [showSaveButton, setShowSaveButton] = useState(false);

  const handleStart = (add = false) => {
    if (!selectedMode) return;
    let config: Omit<Stage, "mode"> = {
      duration,
      words: wordList.length ? wordList : WORD_LIST,
    };
    switch (selectedMode) {
      case "kineticField":
      case "subliminalField":
        if (!affirmation.trim()) return;
        config = { ...config, affirmation: affirmation.trim() };
        break;
      case "thoughtReframing":
        if (!negativeThought.trim()) return;
        config = { ...config, negativeThought: negativeThought.trim() };
        break;
      case "textFocus":
        if (!focusText.trim()) return;
        config = { ...config, text: focusText, wpm: wpm };
        break;
    }
    if (add) {
      home.change([...home.steps, { mode: selectedMode, ...config }]);
      handleBack();
    } else onStart([{ mode: selectedMode, ...config }], false, intro);
  };

  const handleBack = () => {
    setSelectedMode(null);
    setAffirmation("");
    setNegativeThought("");
    setWordList(WORD_LIST);
    setShowSaveButton(false);
  };

  const handlePresetClick = (preset: Preset | CustomPreset) => {
    if ("affirmation" in preset) setAffirmation(preset.affirmation);
    else
      setAffirmation(
        `My focus is on ${preset.words.slice(0, 2).join(", ")}.`.slice(0, 300),
      );
    setWordList(preset.words);
  };

  const handleAnalyzeText = () => {
    const keywords = extractKeywords(pastedText, keywordCount).map((w) =>
      w.slice(0, 500),
    );
    setWordList(keywords.length ? keywords : WORD_LIST);
    setShowSaveButton(keywords.length > 0);
    if (!affirmation.trim() && keywords.length > 2) {
      const suggested = "I embody " + keywords.slice(0, 3).join(", ") + ".";
      setAffirmation(suggested.slice(0, 300));
    }
  };

  const handleSaveList = () => {
    const name = prompt("Enter a name for this word list:", "My Custom List");
    if (name && name.trim()) {
      const newList: CustomPreset = { name: name.trim(), words: wordList };
      const updatedPresets = [...customPresets, newList];
      setCustomPresets(updatedPresets);
      saveCustomPresets(updatedPresets);
      setShowSaveButton(false);
    }
  };

  const handleDeleteList = (listName: string) => {
    if (
      window.confirm(`Are you sure you want to delete the list "${listName}"?`)
    ) {
      const updatedPresets = customPresets.filter((p) => p.name !== listName);
      setCustomPresets(updatedPresets);
      saveCustomPresets(updatedPresets);
    }
  };

  const handleSaveText = () => {
    const name = prompt("Enter a name for this text:", "My Saved Text");
    if (name && name.trim() && focusText.trim()) {
      const newText: SavedText = {
        name: name.trim(),
        content: focusText.trim(),
      };
      const updatedTexts = [...savedTexts, newText];
      setSavedTexts(updatedTexts);
      saveSavedTexts(updatedTexts);
    }
  };

  const handleDeleteText = (textName: string) => {
    if (
      window.confirm(`Are you sure you want to delete the text "${textName}"?`)
    ) {
      const updatedTexts = savedTexts.filter((t) => t.name !== textName);
      setSavedTexts(updatedTexts);
      saveSavedTexts(updatedTexts);
    }
  };

  const handleSelectText = (text: SavedText) => {
    setFocusText(text.content);
    setTextFocusView("paste"); // Switch back to the paste view to show the selected text
  };

  const durations = [0.5, 1, 3, 5, 10, 15, 30, 0].map((value) => ({
    value,
    label: value === 0.5 ? "30 sec" : value ? value + " min" : "Continuous",
  }));
  const ready =
    (duration === 0 || duration >= 0.5) &&
    duration <= 180 &&
    (selectedMode === "textFocus"
      ? focusText.trim()
      : selectedMode === "thoughtReframing"
        ? negativeThought.trim()
        : ["kineticField", "subliminalField"].includes(selectedMode)
          ? affirmation.trim()
          : true);
  const previous = React.useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "null");
    } catch {
      return null;
    }
  }, []);
  const renderWordListConfig = () => (
    <>
      <div className="flex justify-center bg-gray-900 border border-gray-700 rounded-md p-1">
        <button
          onClick={() => setView("presets")}
          className={`w-1/2 py-2 rounded text-sm transition-colors ${view === "presets" ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-800"}`}
        >
          Word lists
        </button>
        <button
          onClick={() => setView("fromText")}
          className={`w-1/2 py-2 rounded text-sm transition-colors ${view === "fromText" ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-800"}`}
        >
          Create from Text
        </button>
      </div>
      {view === "presets" ? (
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-3">
            Choose a preset or one of your saved lists:
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {Array.isArray(previous) && previous.length > 0 && (
              <button onClick={() => setWordList(previous)}>
                Last edited list
              </button>
            )}
            {PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => handlePresetClick(preset)}
                className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-md text-sm hover:bg-gray-700 hover:text-white transition-colors"
              >
                {preset.name}
              </button>
            ))}
            {customPresets.map((preset) => (
              <div key={preset.name} className="relative group">
                <button
                  onClick={() => handlePresetClick(preset)}
                  className="px-4 py-2 bg-indigo-900 border border-indigo-700 rounded-md text-sm hover:bg-indigo-800 hover:text-white transition-colors"
                >
                  {preset.name}
                </button>
                <button
                  aria-label={"Delete list " + preset.name}
                  onClick={() => handleDeleteList(preset.name)}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 rounded-full text-white text-xs opacity-100 transition-opacity flex items-center justify-center"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <p className="text-sm text-gray-500 mb-3 text-center">
              Paste any text below to extract keywords for your session.
            </p>
            <textarea
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              className="w-full h-40 p-3 bg-gray-800 border border-gray-600 rounded-md text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Paste your article, notes, or chapter here..."
            />
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-col space-y-2 w-full sm:w-auto">
              <label
                htmlFor="keyword-count-slider"
                className="text-sm text-gray-400"
              >
                Keyword Count: {keywordCount}
              </label>
              <input
                id="keyword-count-slider"
                type="range"
                min="10"
                max="50"
                step="5"
                value={keywordCount}
                onChange={(e) => setKeywordCount(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <button
              onClick={handleAnalyzeText}
              disabled={!pastedText.trim()}
              className="w-full sm:w-auto px-6 py-2 bg-indigo-600 text-white rounded-md disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors"
            >
              Analyze & Extract
            </button>
          </div>
          {wordList !== WORD_LIST && wordList.length > 0 && (
            <div className="pt-4 border-t border-gray-800">
              <div className="flex justify-between items-center mb-3">
                <p className="text-sm text-gray-500 text-center">
                  Extracted Keywords:
                </p>
                {showSaveButton && (
                  <button
                    onClick={handleSaveList}
                    className="text-xs text-blue-400 hover:text-blue-300"
                  >
                    Save this List
                  </button>
                )}
              </div>
              <div className="flex flex-wrap justify-center gap-2 bg-gray-900 p-3 rounded-md">
                {wordList.map((word) => (
                  <span
                    key={word}
                    className="px-3 py-1 bg-gray-700 text-gray-200 rounded-full text-xs"
                  >
                    {word}
                  </span>
                ))}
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
        <button
          onClick={() => setTextFocusView("paste")}
          className={`w-1/2 py-2 rounded text-sm transition-colors ${textFocusView === "paste" ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-800"}`}
        >
          Paste New Text
        </button>
        <button
          onClick={() => setTextFocusView("saved")}
          className={`w-1/2 py-2 rounded text-sm transition-colors ${textFocusView === "saved" ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-800"}`}
        >
          Use Saved Text
        </button>
      </div>

      {textFocusView === "paste" ? (
        <div className="space-y-4">
          <p className="text-sm text-gray-500 text-center">
            Paste the text you want to focus on below.
          </p>
          <textarea
            maxLength={200000}
            aria-label="Reading text"
            value={focusText}
            onChange={(e) => setFocusText(e.target.value)}
            className="w-full h-48 p-3 bg-gray-800 border border-gray-600 rounded-md text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Paste your article, study notes, or any text here..."
          />
          <div className="text-center">
            <button
              onClick={handleSaveText}
              disabled={!focusText.trim()}
              className="px-5 py-2 bg-indigo-600 text-white rounded-md text-sm disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-indigo-500 transition-colors"
            >
              Save Text
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-3">
            Choose a saved text to read:
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {savedTexts.length > 0 ? (
              savedTexts.map((text) => (
                <div key={text.name} className="relative group">
                  <button
                    onClick={() => handleSelectText(text)}
                    className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-md text-sm hover:bg-gray-700 hover:text-white transition-colors max-w-[200px] truncate"
                    title={text.name}
                  >
                    {text.name}
                  </button>
                  <button
                    aria-label={"Delete text " + text.name}
                    onClick={() => handleDeleteText(text.name)}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-600 rounded-full text-white text-xs opacity-100 transition-opacity flex items-center justify-center"
                  >
                    &times;
                  </button>
                </div>
              ))
            ) : (
              <p className="text-gray-600">You have no saved texts.</p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col space-y-2 pt-4 border-t border-gray-800">
        <label
          htmlFor="wpm-slider"
          className="text-sm text-gray-400 text-center"
        >
          Reading Speed: {wpm} WPM
        </label>
        <input
          id="wpm-slider"
          type="range"
          min="100"
          max="900"
          step="25"
          value={wpm}
          onChange={(e) => setWpm(parseInt(e.target.value, 10))}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
        />
      </div>
    </div>
  );

  const renderConfigScreen = () => (
    <div className="space-y-8">
      <header className="text-center animate-fade-in">
        {" "}
        <h2 className="text-3xl text-white mb-2">
          {MODES_INFO[selectedMode!].title}
        </h2>{" "}
        <p className="text-gray-500">
          {MODES_INFO[selectedMode!].description}
        </p>{" "}
      </header>
      <main className="space-y-6">
        {(selectedMode === "kineticField" ||
          selectedMode === "subliminalField") && (
          <>
            <input
              type="text"
              aria-label="Core affirmation"
              maxLength={300}
              value={affirmation}
              onChange={(e) => setAffirmation(e.target.value)}
              placeholder="Enter your core affirmation..."
              className="w-full p-4 bg-gray-900 border border-gray-700 rounded-md text-center text-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
            <Prompt choose={setAffirmation} />
            {renderWordListConfig()}
          </>
        )}
        {selectedMode === "wordStorm" && renderWordListConfig()}
        {selectedMode === "textFocus" && renderTextFocusConfig()}
        {selectedMode === "thoughtReframing" && (
          <div className="space-y-6 animate-fade-in">
            <p className="text-sm text-gray-500 text-center">
              What is a negative automatic thought on your mind?
            </p>
            <input
              type="text"
              maxLength={300}
              aria-label="Thought"
              value={negativeThought}
              onChange={(e) => setNegativeThought(e.target.value)}
              placeholder="e.g., I am not good enough..."
              className="w-full p-4 bg-gray-900 border border-gray-700 rounded-md text-center text-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>
        )}
        {(selectedMode === "mindfulObservation" ||
          selectedMode === "somaticBreathing" ||
          selectedMode === "mindfulJournaling") && (
          <p className="text-center text-gray-400 animate-fade-in">
            Prepare for your session.
          </p>
        )}
        <div className="text-center pt-4 border-t border-gray-800 animate-fade-in">
          <p className="text-sm text-gray-500 mb-3">Session duration:</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {durations.map((d) => (
              <button
                key={d.value}
                aria-pressed={duration === d.value}
                onClick={() => setDuration(d.value)}
                className={`py-2 rounded text-sm transition-colors ${duration === d.value ? "bg-blue-600 text-white" : "text-gray-400 hover:bg-gray-800"}`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        <label>
          Custom minutes (0 for continuous){" "}
          <input
            type="number"
            min="0"
            max="180"
            step=".5"
            value={Number.isNaN(duration) ? "" : duration}
            onChange={(e) => setDuration(e.target.valueAsNumber)}
          />
        </label>
        {selectedMode !== "somaticBreathing" &&
          selectedMode !== "mindfulJournaling" && (
            <label className="block">
              <input
                type="checkbox"
                checked={intro}
                onChange={() => {
                  save("intro", !intro);
                  setIntro(!intro);
                }}
              />{" "}
              Start with guided breathing
            </label>
          )}
        {!ready && (
          <p role="status">
            Add the required text and choose a duration from 0 to 180 minutes.
          </p>
        )}
      </main>
      <footer className="row justify-center pt-4 animate-fade-in">
        <button
          onClick={handleBack}
          className="px-6 py-3 text-gray-500 hover:text-white transition-colors"
        >
          Back
        </button>
        <button
          disabled={!ready || home.steps.length >= 50}
          onClick={() => handleStart(true)}
        >
          Add stage
        </button>
        <button
          disabled={!ready}
          onClick={() => handleStart()}
          className="px-10 py-3 bg-blue-600 text-white rounded-md disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed hover:bg-blue-500 transition-colors"
        >
          Begin
        </button>
      </footer>
    </div>
  );

  return (
    <div className="welcome shell">
      {selectedMode ? (
        <div className="config stack">
          <button onClick={handleBack}>← All experiences</button>
          {renderConfigScreen()}
        </div>
      ) : (
        <Home {...home} run={onStart} pick={setSelectedMode} />
      )}
    </div>
  );
};
