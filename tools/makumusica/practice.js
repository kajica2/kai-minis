import { createRecording } from './recording.js';
import { createTimingFeedback } from './practice-timing.js';

const planKey = 'makumusica.practice.plan.v1';
const historyKey = 'makumusica.practice.history.v1';
const micUnavailable = 'The microphone requires a secure browser connection.';

const instruments = {
  'Piano': 'Play a familiar scale hands separately, then together. Match the attack in each hand.',
  'Alto saxophone': 'Sustain three comfortable notes at an even volume. Rest and repeat.',
  'Tenor saxophone': 'Sustain three comfortable notes at an even volume. Rest and repeat.',
  'Guitar': 'Move through a familiar fingering slowly, with a clean attack on each string.',
  'Bass': 'Alternate fingers on an open string, then play the same pulse across two strings.',
  'Trumpet': 'Use relaxed airflow to sustain three comfortable notes. Rest between repetitions.',
  'Drums': 'Alternate hands on eighth notes and match the sound and height of each stroke.',
  'Voice': 'Hum gently, then move through a comfortable five-note pattern on a single vowel.',
  'Violin': 'Draw slow open-string bows with an even sound and a relaxed right hand.',
};

const goals = {
  'Improvisation': [
    ['Melodic cells', 'Develop one short phrase by changing its ending while keeping the same pulse.'],
    ['Call and response', 'Play or sing a short phrase, leave a full bar of space, then answer it.'],
    ['Guide tones', 'Find the third and seventh of each chord in a progression and connect them smoothly.'],
  ],
  'Technique': [
    ['Clean repetitions', 'Repeat a difficult movement at a tempo where every note is clear.'],
    ['Slow shifts', 'Isolate a transition and practise arriving at the next position without tension.'],
    ['Dynamic control', 'Play the same phrase at three volumes and keep the articulation even.'],
  ],
  'Repertoire': [
    ['Phrase by phrase', 'Choose a passage from your repertoire and work through two bars at a time.'],
    ['Recall from memory', 'Play a section without looking, then use the music to check your recall.'],
    ['Make a transition', 'Join the last phrase of one section to the first phrase of the next.'],
  ],
  'Rhythm': [
    ['Subdivision study', 'Count aloud while moving from quarters to eighth notes and back.'],
    ['Offbeat accents', 'Keep a steady pulse and put the emphasis on the spaces between clicks.'],
    ['Sparse click', 'Set the click to half your target tempo and keep the missing beats steady yourself.'],
  ],
};

const levels = ['Beginner', 'Intermediate', 'Advanced'];
const levelTempos = {Beginner: 60, Intermediate: 76, Advanced: 92};
const ratings = ['Needs work', 'Developing', 'Steady', 'Confident'];
const demo = [
  {instrument: 'Piano', level: 'Intermediate', goal: 'Improvisation', minutes: 25},
  {instrument: 'Alto saxophone', level: 'Beginner', goal: 'Technique', minutes: 20},
  {instrument: 'Bass', level: 'Intermediate', goal: 'Rhythm', minutes: 15},
];

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function dateKey(day) {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

function loadPlan() {
  const saved = readStorage(planKey, []);
  const valid = Array.isArray(saved) ? saved.filter(track => track &&
    Object.hasOwn(instruments, track.instrument) && levels.includes(track.level) &&
    Object.hasOwn(goals, track.goal) && Number.isInteger(track.minutes) && track.minutes >= 5 && track.minutes <= 120) : [];
  return valid.length ? valid : demo;
}

function loadHistory() {
  const saved = readStorage(historyKey, []);
  return Array.isArray(saved) ? saved.filter(entry => entry && typeof entry.title === 'string' &&
    Number.isFinite(entry.seconds) && typeof entry.instrument === 'string' && typeof entry.date === 'string') : [];
}

function element(tag, className, content) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (content != null) item.textContent = content;
  return item;
}

function choice(className, label, selected, action) {
  const button = element('button', className, label);
  button.type = 'button';
  button.setAttribute('aria-pressed', String(selected));
  button.addEventListener('click', action);
  return button;
}

function timeText(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
}

function makeDrills(track, dayId) {
  const warmup = Math.max(1, Math.round(track.minutes * 0.2));
  const application = Math.max(1, Math.round(track.minutes * 0.3));
  const [year, month, day] = dayId.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const [title, description] = goals[track.goal][weekday % 3];
  return [
    {id: 'warmup', category: 'Warm-up', title: 'Sound & touch', description: instruments[track.instrument], minutes: warmup},
    {id: 'focus', category: track.goal, title, description, minutes: track.minutes - warmup - application},
    {id: 'apply', category: 'Apply it', title: 'Play it in context', description: 'Play a short piece or groove and apply one thing from the focus drill. Repeat the spot that needs the most attention.', minutes: application},
  ];
}

function setOptions(select, values, selected, placeholder) {
  if (placeholder) {
    const option = element('option', null, placeholder);
    option.value = '';
    select.append(option);
  }
  for (const value of values) {
    const option = element('option', null, value);
    option.selected = value === selected;
    select.append(option);
  }
}

// Compare the waveform to shifted copies, using the first strong peak as the period.
function findPitch(samples, sampleRate) {
  const stride = 2;
  const maxLag = Math.ceil(sampleRate / 55 / stride) + 1;
  const count = Math.floor(samples.length / stride) - maxLag;
  if (count < 1) return null;
  let energy = 0;
  for (let i = 0; i < count; i += 1) energy += samples[i * stride] ** 2;
  if (Math.sqrt(energy / count) < 0.008) return null;

  let beforePrevious = 0;
  let previous = 0;
  let foundDip = false;
  for (let lag = 1; lag <= maxLag; lag += 1) {
    let product = 0;
    let shiftedEnergy = 0;
    for (let i = 0; i < count; i += 1) {
      const shifted = samples[(i + lag) * stride];
      product += samples[i * stride] * shifted;
      shiftedEnergy += shifted * shifted;
    }
    const correlation = shiftedEnergy ? product / Math.sqrt(energy * shiftedEnergy) : 0;
    if (correlation < 0.65) foundDip = true;
    if (foundDip && previous > 0.83 && previous >= beforePrevious && previous > correlation) {
      const offset = 0.5 * (beforePrevious - correlation) / (beforePrevious + correlation - 2 * previous);
      const frequency = sampleRate / ((lag - 1 + offset) * stride);
      return frequency <= 1300 ? frequency : null;
    }
    beforePrevious = previous;
    previous = correlation;
  }
  return null;
}

export function createPractice({root, toast = () => {}, drill: libraryDrill}) {
  let tracks = loadPlan();
  let history = loadHistory();
  let localHistory = [];
  let trackIndex = 0;
  let dayIndex = 0;
  let active;
  let destroyed = false;
  let audio;
  let metronomeTimer;
  let nextClick;
  let clickIndex = 0;
  let pendingBeatChange = 0;
  let bpm = 76;
  let microphone;
  let openingMicrophone;
  let pitchClaim;
  let recordingClaim;
  let timingClaim;
  let timingFeedback;
  let timingTimer;
  let micTimer;
  const days = Array.from({length: 7}, (_, i) => {
    const day = new Date();
    day.setDate(day.getDate() + i);
    return day;
  });

  root.innerHTML = `
    <section class="practice-panel" aria-label="Practice planner">
      <div class="practice-heading">
        <div>
          <p class="practice-kicker">MY PRACTICE</p>
          <h1>Your practice week</h1>
          <p class="practice-context">Choose a day and instrument to start a drill.</p>
        </div>
        <button type="button" class="practice-button practice-button-secondary" data-practice="edit">Edit plan</button>
      </div>
      <div class="practice-days" aria-label="Practice days"></div>
      <div class="practice-instruments" aria-label="Instruments"></div>
      <div class="practice-grid${libraryDrill ? ' practice-grid-library' : ''}">
        <div>
          <div class="practice-drill-heading">
            <h3 data-practice="instrument"></h3>
            <span data-practice="total"></span>
          </div>
          <div class="practice-drills"></div>
          <section class="practice-history" aria-label="Recent sessions">
            <h2>Recent sessions</h2>
            <div data-practice="history"></div>
          </section>
        </div>
        <section class="practice-session" aria-label="Practice session">
          <p class="practice-kicker">CURRENT SESSION</p>
          <h2 data-practice="active"></h2>
          <p class="practice-context" data-practice="active-meta"></p>
          <div class="practice-library-instructions" data-practice="instructions" hidden></div>
          <p class="practice-clock"><strong data-practice="clock">00:00</strong><span data-practice="target"></span></p>
          <div class="practice-session-actions">
            <button type="button" class="practice-button practice-button-primary" data-practice="timer">Start practice</button>
            <button type="button" class="practice-button practice-button-secondary" data-practice="reset">Reset</button>
          </div>
          <div class="practice-tool">
            <div><h4>Metronome</h4><p>Set a steady pulse for the drill.</p></div>
            <button type="button" class="practice-button practice-button-secondary" data-practice="click" aria-pressed="false">Start click</button>
            <label class="practice-tempo">
              <span>Tempo <output data-practice="bpm-value">76 BPM</output></span>
              <input type="range" min="35" max="220" value="76" data-practice="bpm">
            </label>
            <div class="practice-beats" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          </div>
          <div class="practice-tool">
            <div><h4>Pitch monitor</h4><p data-practice="pitch" aria-live="polite">Audio stays in this browser.</p></div>
            <button type="button" class="practice-button practice-button-secondary" data-practice="mic" aria-pressed="false">Use mic</button>
          </div>
          <div class="practice-tool">
            <div>
              <h4>Timing feedback</h4>
              <p>Use headphones and play short notes on the click. Device latency can shift this estimate.</p>
            </div>
            <button type="button" class="practice-button practice-button-secondary" data-practice="timing" aria-pressed="false" disabled>Check timing</button>
            <p class="practice-timing-state" data-practice="timing-state" role="status">Start the metronome to check timing.</p>
            <p class="practice-timing-result" data-practice="timing-result" hidden></p>
          </div>
          <section class="recording" data-practice="recording" aria-label="Practice recording"></section>
          <div class="practice-ratings">
            <label>Tone <select data-practice="tone"></select></label>
            <label>Style <select data-practice="style"></select></label>
          </div>
          <button type="button" class="practice-button practice-button-secondary practice-log" data-practice="log" disabled>Log session</button>
        </section>
      </div>
    </section>
    <dialog class="practice-dialog" aria-labelledby="practice-edit-title">
      <form class="practice-form">
        <div class="practice-heading">
          <div><h2 id="practice-edit-title">Edit your practice plan</h2><p class="practice-context">Set the level, goal and daily time for each instrument.</p></div>
          <button type="button" class="practice-button practice-button-secondary" data-practice="close" aria-label="Close planner">Close</button>
        </div>
        <div data-practice="tracks"></div>
        <p class="practice-form-error" data-practice="error" role="alert"></p>
        <div class="practice-form-actions">
          <button type="button" class="practice-button practice-button-secondary" data-practice="add">Add instrument</button>
          <button type="submit" class="practice-button practice-button-primary">Save plan</button>
        </div>
      </form>
    </dialog>`;

  const field = name => root.querySelector(`[data-practice="${name}"]`);
  const beats = Array.from(root.querySelectorAll('.practice-beats i'));
  const dialog = root.querySelector('.practice-dialog');
  const tracksRoot = field('tracks');
  const dayRoot = root.querySelector('.practice-days');
  const instrumentRoot = root.querySelector('.practice-instruments');
  const drillsRoot = root.querySelector('.practice-drills');
  const today = dateKey(days[0]);
  setOptions(field('tone'), ratings, null, 'Self-assess');
  setOptions(field('style'), ratings, null, 'Self-assess');

  function setTempo(value) {
    bpm = value;
    field('bpm').value = value;
    field('bpm-value').textContent = `${value} BPM`;
  }

  function selectDrill(track, date, drill) {
    active = {track, date, drill, elapsed: 0, since: null};
    field('active').textContent = drill.title;
    field('active-meta').textContent = `${track.instrument} · ${drill.category}`;
    field('target').textContent = ` / ${timeText(drill.minutes * 60)}`;
    const instructions = field('instructions');
    instructions.hidden = !drill.fromLibrary;
    instructions.replaceChildren();
    if (drill.fromLibrary) {
      if (drill.description) instructions.append(element('p', null, drill.description));
      if (drill.steps.length) {
        const list = element('ol');
        list.append(...drill.steps.map(step => element('li', null, step)));
        instructions.append(list);
      }
    }
    field('tone').value = '';
    field('style').value = '';
    setTempo(drill.bpm || levelTempos[track.level]);
    updateTimer();
  }

  function renderPlan() {
    const track = tracks[trackIndex];
    const date = dateKey(days[dayIndex]);
    const drills = makeDrills(track, date);
    dayRoot.replaceChildren(...days.map((day, index) => {
      const label = index === 0 ? 'Today' : new Intl.DateTimeFormat('en', {weekday: 'short'}).format(day);
      const button = choice('practice-day', null, dayIndex === index, () => {
        dayIndex = index;
        renderPlan();
        dayRoot.children[index].focus();
      });
      button.append(element('span', null, label), element('strong', null, day.getDate()));
      button.setAttribute('aria-label', index === 0 ? 'Today' : new Intl.DateTimeFormat('en', {dateStyle: 'full'}).format(day));
      return button;
    }));
    instrumentRoot.replaceChildren(...tracks.map((item, index) =>
      choice('practice-instrument', item.instrument, trackIndex === index, () => {
        trackIndex = index;
        renderPlan();
        instrumentRoot.children[index].focus();
      })));
    field('instrument').textContent = track.instrument;
    field('total').textContent = `${track.level} · ${track.minutes} min`;
    drillsRoot.replaceChildren(...drills.map((drill, index) => {
      const isActive = active.date === date && active.track.instrument === track.instrument && active.drill.id === drill.id;
      const isLogged = history.some(entry => entry.date === date && entry.instrument === track.instrument && entry.drillId === drill.id && entry.title === drill.title);
      const card = element('article', 'practice-drill');
      const content = element('div', 'practice-drill-copy');
      content.append(element('p', 'practice-kicker', drill.category), element('h4', null, drill.title), element('p', null, drill.description));
      const action = element('div', 'practice-drill-action');
      const button = choice('practice-button practice-button-secondary', isActive ? 'Selected' : 'Select', isActive, () => {
        if (isActive) return;
        if (active.elapsed > 0 || active.since !== null) {
          toast('Log or reset the current session before selecting another drill.');
          return;
        }
        selectDrill(track, date, drill);
        renderPlan();
        drillsRoot.children[index].querySelector('button').focus();
      });
      button.setAttribute('aria-label', `Select ${drill.title}`);
      action.append(element('span', null, isLogged ? `${drill.minutes} min · Logged` : `${drill.minutes} min`), button);
      card.append(content, action);
      return card;
    }));
  }

  function renderHistory() {
    const container = field('history');
    if (!history.length) {
      container.replaceChildren(element('p', 'practice-context', 'Your logged drills will appear here.'));
      return;
    }
    container.replaceChildren(...history.slice(0, 5).map(entry => {
      const row = element('div', 'practice-history-row');
      const details = [entry.instrument, `${Math.floor(entry.seconds / 60)}m ${entry.seconds % 60}s`, entry.date];
      if (ratings.includes(entry.tone)) details.push(`Tone ${entry.tone.toLowerCase()}`);
      if (ratings.includes(entry.style)) details.push(`Style ${entry.style.toLowerCase()}`);
      row.append(element('strong', null, entry.title), element('span', null, details.join(' · ')));
      return row;
    }));
  }

  function elapsedSeconds() {
    const current = active.since === null ? 0 : (performance.now() - active.since) / 1000;
    return Math.min(active.drill.minutes * 60, active.elapsed + current);
  }

  function pause() {
    active.elapsed = elapsedSeconds();
    active.since = null;
  }

  function updateTimer() {
    const elapsed = elapsedSeconds();
    const isDone = elapsed >= active.drill.minutes * 60;
    if (isDone && active.since !== null) {
      pause();
      toast('Drill complete. Log this session to add it to your history.');
    }
    field('clock').textContent = timeText(elapsed);
    field('timer').textContent = active.since !== null ? 'Pause practice' : active.elapsed ? 'Resume practice' : 'Start practice';
    field('timer').disabled = isDone;
    field('log').disabled = elapsed < 1;
    field('reset').disabled = active.since === null && !active.elapsed;
  }

  async function getAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Web Audio unavailable');
    audio ||= new Audio();
    await audio.resume();
    return audio;
  }

  function ensureMicrophoneNeeded() {
    if (destroyed || (!pitchClaim && !recordingClaim && !timingClaim)) {
      throw new DOMException('Microphone request was cancelled.', 'AbortError');
    }
  }

  async function requestMicrophone() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new DOMException(micUnavailable, 'NotSupportedError');
    }
    const context = await getAudio();
    ensureMicrophoneNeeded();
    const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, autoGainControl: false, noiseSuppression: false}});
    try {
      ensureMicrophoneNeeded();
      const analyser = context.createAnalyser();
      analyser.fftSize = 4096;
      const source = context.createMediaStreamSource(stream);
      source.connect(analyser);
      microphone = {stream, analyser, source, context, sampleRate: context.sampleRate};
      return microphone;
    } catch (error) {
      stream.getTracks().forEach(track => track.stop());
      throw error;
    }
  }

  function openMicrophone() {
    if (microphone) return Promise.resolve(microphone);
    openingMicrophone ||= requestMicrophone().finally(() => { openingMicrophone = null; });
    return openingMicrophone;
  }

  function releaseUnusedMicrophone() {
    if (pitchClaim || recordingClaim || timingClaim || !microphone) return;
    const {stream, source} = microphone;
    microphone = null;
    stream.getTracks().forEach(track => track.stop());
    source.disconnect();
  }

  async function acquireAudio() {
    const claim = {};
    recordingClaim = claim;
    try {
      const input = await openMicrophone();
      if (destroyed || recordingClaim !== claim) {
        throw new DOMException('Microphone request was cancelled.', 'AbortError');
      }
      return input;
    } catch (error) {
      if (recordingClaim === claim) releaseAudio();
      throw error;
    }
  }

  function releaseAudio() {
    recordingClaim = null;
    releaseUnusedMicrophone();
  }

  function stopClick() {
    clearInterval(metronomeTimer);
    metronomeTimer = null;
    clearTimeout(pendingBeatChange);
    for (const beat of beats) beat.classList.remove('practice-beat-active');
    field('click').textContent = 'Start click';
    field('click').setAttribute('aria-pressed', 'false');
    stopTiming('Start the metronome to check timing.');
  }

  function scheduleClick(context) {
    if (nextClick < context.currentTime) nextClick = context.currentTime + 0.02;
    while (nextClick < context.currentTime + 0.1) {
      const beat = clickIndex++ % 4;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = beat === 0 ? 1150 : 820;
      gain.gain.setValueAtTime(0.13, nextClick);
      gain.gain.exponentialRampToValueAtTime(0.001, nextClick + 0.04);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(nextClick);
      oscillator.stop(nextClick + 0.045);
      pendingBeatChange = setTimeout(() => {
        beats.forEach((node, index) => node.classList.toggle('practice-beat-active', index === beat));
      }, Math.max(0, (nextClick - context.currentTime) * 1000));
      const period = 60 / bpm;
      timingFeedback?.scheduleBeat(nextClick, period);
      nextClick += period;
    }
  }

  function stopMic(message = 'Audio stays in this browser.') {
    pitchClaim = null;
    clearInterval(micTimer);
    releaseUnusedMicrophone();
    field('mic').textContent = 'Use mic';
    field('mic').setAttribute('aria-pressed', 'false');
    field('mic').disabled = false;
    field('pitch').textContent = message;
  }

  async function startMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      stopMic(micUnavailable);
      return;
    }
    const claim = {};
    pitchClaim = claim;
    field('mic').disabled = true;
    field('pitch').textContent = 'Waiting for microphone permission…';
    try {
      const {analyser, sampleRate} = await openMicrophone();
      if (destroyed || pitchClaim !== claim) return;
      const samples = new Float32Array(analyser.fftSize);
      const pitchField = field('pitch');
      micTimer = setInterval(() => {
        analyser.getFloatTimeDomainData(samples);
        const frequency = findPitch(samples, sampleRate);
        if (!frequency) {
          if (pitchField.textContent !== 'Listening for a steady note…') pitchField.textContent = 'Listening for a steady note…';
          return;
        }
        const midi = 69 + 12 * Math.log2(frequency / 440);
        const closest = Math.round(midi);
        const name = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'][closest % 12];
        const cents = Math.round((midi - closest) * 100);
        pitchField.textContent = `${name}${Math.floor(closest / 12) - 1} · ${Math.round(frequency)} Hz · ${cents > 0 ? '+' : ''}${cents} cents`;
      }, 300);
      field('mic').disabled = false;
      field('mic').textContent = 'Stop mic';
      field('mic').setAttribute('aria-pressed', 'true');
    } catch (error) {
      if (destroyed || pitchClaim !== claim) return;
      const messages = {
        NotAllowedError: 'Microphone access was declined.',
        NotSupportedError: micUnavailable,
      };
      stopMic(messages[error.name] || 'A microphone could not be started.');
    }
  }

  function updateTimingControl(message) {
    const button = field('timing');
    button.disabled = !metronomeTimer || Boolean(timingClaim && !timingFeedback);
    button.textContent = timingFeedback ? 'Stop timing' : 'Check timing';
    button.setAttribute('aria-pressed', String(Boolean(timingFeedback)));
    field('timing-state').textContent = message;
  }

  function stopTiming(message) {
    timingClaim = null;
    timingFeedback = null;
    clearInterval(timingTimer);
    releaseUnusedMicrophone();
    updateTimingControl(message);
  }

  async function startTiming() {
    const claim = {};
    timingClaim = claim;
    const result = field('timing-result');
    result.hidden = true;
    updateTimingControl('Waiting for microphone permission…');
    try {
      const {analyser, sampleRate} = await openMicrophone();
      if (destroyed || timingClaim !== claim) return;
      const samples = new Float32Array(analyser.fftSize);
      timingFeedback = createTimingFeedback(sampleRate, audio.currentTime);
      updateTimingControl('Listening for clear attacks near the click.');
      let shownCount = 0;
      timingTimer = setInterval(() => {
        const endTime = audio.currentTime;
        analyser.getFloatTimeDomainData(samples);
        const {count, meanOffsetMs, meanErrorMs} = timingFeedback.read(samples, endTime);
        if (count === shownCount) return;
        shownCount = count;
        const offset = Math.round(meanOffsetMs);
        const estimate = offset ? `${Math.abs(offset)} ms ${offset < 0 ? 'early' : 'late'} on average` : '0 ms average offset';
        result.textContent = `${estimate} · ${Math.round(meanErrorMs)} ms average error · ${count} matched ${count === 1 ? 'attack' : 'attacks'}`;
        result.hidden = false;
      }, 20);
    } catch (error) {
      if (destroyed || timingClaim !== claim) return;
      const message = error.name === 'NotAllowedError' ? 'Microphone access was declined.' : 'The timing microphone could not start.';
      stopTiming(message);
    }
  }

  function trackRow(track) {
    const row = element('fieldset', 'practice-track');
    const instrument = element('select');
    const level = element('select');
    const goal = element('select');
    const minutes = element('input');
    setOptions(instrument, Object.keys(instruments), track.instrument);
    setOptions(level, levels, track.level);
    setOptions(goal, Object.keys(goals), track.goal);
    minutes.type = 'number';
    minutes.min = 5;
    minutes.max = 120;
    minutes.required = true;
    minutes.value = track.minutes;
    for (const [label, control, name] of [['Instrument', instrument, 'instrument'], ['Level', level, 'level'],
      ['Goal', goal, 'goal'], ['Daily minutes', minutes, 'minutes']]) {
      const wrapper = element('label', null, label);
      control.name = name;
      wrapper.append(control);
      row.append(wrapper);
    }
    const remove = element('button', 'practice-button practice-button-secondary', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove instrument');
    remove.addEventListener('click', () => {
      row.remove();
      updateTrackActions();
      field('add').focus();
    });
    row.append(remove);
    return row;
  }

  function updateTrackActions() {
    field('add').disabled = tracksRoot.children.length >= Object.keys(instruments).length;
    for (const row of tracksRoot.children) row.querySelector('button').disabled = tracksRoot.children.length === 1;
    field('error').textContent = '';
  }

  function openPlanner() {
    if (dialog.open) return;
    tracksRoot.replaceChildren(...tracks.map(trackRow));
    updateTrackActions();
    dialog.showModal();
  }

  field('edit').addEventListener('click', openPlanner);
  field('close').addEventListener('click', () => dialog.close());
  field('add').addEventListener('click', () => {
    const used = Array.from(tracksRoot.querySelectorAll('[name=instrument]'), select => select.value);
    const instrument = Object.keys(instruments).find(name => !used.includes(name));
    if (!instrument) return;
    const row = trackRow({instrument, level: 'Beginner', goal: 'Technique', minutes: 15});
    tracksRoot.append(row);
    updateTrackActions();
    row.querySelector('select').focus();
  });
  dialog.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    const next = Array.from(tracksRoot.children, row => {
      const controls = Object.fromEntries(Array.from(row.querySelectorAll('[name]'), control => [control.name, control.value]));
      return {...controls, minutes: Number(controls.minutes)};
    });
    if (new Set(next.map(track => track.instrument)).size !== next.length) {
      field('error').textContent = 'Choose a different instrument for each track.';
      return;
    }
    tracks = next;
    trackIndex = 0;
    if (active.since === null && !active.elapsed) selectDrill(tracks[0], dateKey(days[dayIndex]), makeDrills(tracks[0], dateKey(days[dayIndex]))[0]);
    renderPlan();
    dialog.close();
    toast(writeStorage(planKey, tracks) ? 'Practice plan saved.' : 'Plan updated for this visit.');
    root.dispatchEvent(new CustomEvent('practice:updated', {bubbles: true}));
  });

  field('timer').addEventListener('click', () => {
    if (active.since === null) active.since = performance.now();
    else pause();
    updateTimer();
  });
  field('reset').addEventListener('click', () => {
    active.elapsed = 0;
    active.since = null;
    updateTimer();
  });
  field('bpm').addEventListener('input', event => setTempo(Number(event.target.value)));
  field('click').addEventListener('click', async event => {
    const button = event.currentTarget;
    if (metronomeTimer) {
      stopClick();
      return;
    }
    button.disabled = true;
    try {
      const context = await getAudio();
      if (destroyed) return;
      nextClick = context.currentTime + 0.05;
      clickIndex = 0;
      scheduleClick(context);
      metronomeTimer = setInterval(() => scheduleClick(context), 30);
      button.textContent = 'Stop click';
      button.setAttribute('aria-pressed', 'true');
      updateTimingControl('Check timing when you are ready to play.');
    } catch {
      if (!destroyed) toast('This browser could not start the metronome.');
    } finally {
      button.disabled = false;
    }
  });
  field('mic').addEventListener('click', () => pitchClaim ? stopMic() : void startMic());
  field('timing').addEventListener('click', () => timingClaim
    ? stopTiming('Timing check paused.')
    : void startTiming());
  field('log').addEventListener('click', () => {
    pause();
    if (active.elapsed < 1) return;
    const entry = {
      date: active.date,
      loggedAt: new Date().toISOString(),
      instrument: active.track.instrument,
      drillId: active.drill.id,
      title: active.drill.title,
      seconds: Math.floor(active.elapsed),
      tone: field('tone').value,
      style: field('style').value,
    };
    history = [entry, ...localHistory, ...loadHistory()].slice(0, 100);
    const saved = writeStorage(historyKey, history);
    localHistory = saved ? [] : [entry, ...localHistory].slice(0, 100);
    active.elapsed = 0;
    field('tone').value = '';
    field('style').value = '';
    stopClick();
    stopMic();
    updateTimer();
    renderPlan();
    renderHistory();
    toast(saved ? 'Practice session logged.' : 'Session logged for this visit.');
    root.dispatchEvent(new CustomEvent('practice:updated', {bubbles: true}));
  });

  const firstTrack = tracks[0];
  if (libraryDrill && typeof libraryDrill.title === 'string') {
    const instrumentAliases = {Keys: 'Piano', Saxophone: 'Alto saxophone'};
    const preferredInstrument = instrumentAliases[libraryDrill.instrument] || libraryDrill.instrument;
    const match = tracks.findIndex(track => track.instrument === preferredInstrument);
    if (match >= 0) trackIndex = match;
    const track = tracks[trackIndex];
    const minutes = Number(libraryDrill.minutes);
    const suggestedBpm = Number(libraryDrill.bpm);
    selectDrill({
      ...track,
      instrument: match >= 0 ? track.instrument : libraryDrill.instrument || track.instrument,
      level: levels.includes(libraryDrill.level) ? libraryDrill.level : track.level,
    }, today, {
      id: 'library-' + (libraryDrill.id || libraryDrill.title),
      title: libraryDrill.title,
      category: libraryDrill.category || 'Library',
      description: libraryDrill.description,
      steps: Array.isArray(libraryDrill.steps) ? libraryDrill.steps : [],
      minutes: Number.isFinite(minutes) && minutes > 0 ? Math.min(minutes, 120) : 5,
      bpm: suggestedBpm >= 35 && suggestedBpm <= 220 ? suggestedBpm : null,
      fromLibrary: true,
    });
  } else {
    selectDrill(firstTrack, today, makeDrills(firstTrack, today)[0]);
  }
  renderPlan();
  renderHistory();
  const recorder = createRecording({root: field('recording'), toast, acquireAudio, releaseAudio});
  const clock = setInterval(updateTimer, 250);

  return {
    openPlanner,
    destroy() {
      destroyed = true;
      clearInterval(clock);
      recorder.destroy();
      releaseAudio();
      if (dialog.open) dialog.close();
      stopClick();
      stopMic();
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {});
      root.replaceChildren();
    },
  };
}
