const LANG_KEY = 'beatcanvas-lang';

const STRINGS = {
  sr: {
    'meta.description': 'Privatni studio za vizuale koji reaguju na muziku, sa MP4 izvozom.',
    'privacy': 'Privatni studio',
    'language.aria': 'Jezik',
    'theme.toggle': 'Promeni svetlu ili tamnu temu',
    'hero.title': 'Studio za vizuale',
    'hero.subtitle': 'Spoji muziku, video, sliku i tekst u animirani vizual.',
    'demo.load': 'Učitaj demo',
    'export.action': 'Izvezi MP4',
    'export.progressAria': 'Napredak izvoza MP4',
    'export.cancel': 'Otkaži',
    'export.download': 'Preuzmi MP4',
    'preview.title': 'Pregled',
    'formats.aria': 'Format kadra',
    'format.vertical': 'Uspravni 9:16',
    'format.square': 'Kvadratni 1:1',
    'format.horizontal': 'Horizontalni 16:9',
    'fullscreen.open': 'Prikaz preko celog ekrana',
    'fullscreen.close': 'Zatvori veliki prikaz',
    'frame.label': 'Prikaz kompozicije {ratio}',
    'frame.empty': 'Dodaj video, sliku ili tekst',
    'play.play': 'Pusti',
    'play.pause': 'Pauziraj',
    'play.title': '{label} (razmaknica)',
    'restart': 'Vrati na početak',
    'loop.aria': 'Ponavljaj izbor',
    'loop.title': 'Ponavljaj izbor u pregledu',
    'timeline.title': 'Audio talas',
    'trim.hint': 'Povuci ivice za izbor dela zapisa.',
    'timecode.title': 'Pozicija i trajanje izabranog dela',
    'wave.add': 'Dodaj audio zapis za prikaz talasa',
    'wave.analyzing': 'Analiza audio zapisa…',
    'wave.unavailable': 'Talas nije dostupan za ovaj format. Probaj MP3 ili WAV.',
    'trim.startAria': 'Početak audio zapisa',
    'trim.startTitle': 'Povuci za početak',
    'trim.endAria': 'Kraj audio zapisa',
    'trim.endTitle': 'Povuci za kraj',
    'seek.aria': 'Pozicija reprodukcije',
    'trim.start': 'Početak',
    'trim.end': 'Kraj',
    'trim.timeTitle': 'Upiši vreme kao mm:ss.ss ili u sekundama',
    'reset.title': 'Vrati ceo zapis i isključi oba prelaza',
    'reset.aria': 'Resetuj izbor i prelaze',
    'reset.label': 'Resetuj',
    'media.title': 'Mediji',
    'media.audio': 'Audio zapis',
    'media.audio.pick': 'Izaberi audio zapis',
    'media.audio.remove': 'Ukloni audio zapis',
    'media.layers': 'Vizuelni slojevi',
    'media.front': 'Prednja slika ili video',
    'media.front.pick': 'Izaberi prednju sliku ili video',
    'media.front.remove': 'Ukloni prednju sliku ili video',
    'media.back': 'Pozadina (video ili slika)',
    'media.back.pick': 'Izaberi pozadinski video ili sliku',
    'media.back.remove': 'Ukloni pozadinu',
    'text.panelAria': 'Tekst',
    'text.add': '＋ Dodaj tekst',
    'text.layerAria': 'Tekstualni sloj',
    'text.color': 'Boja teksta',
    'text.remove': 'Ukloni tekst',
    'text.aria': 'Tekst',
    'text.placeholder': 'Upiši tekst',
    'text.size': 'Veličina',
    'text.pulse': 'Puls zvuka',
    'text.hint': 'Prevuci tekst u kadru. Za miran tekst postavi puls na 0%.',
    'text.default': 'Tvoj tekst',
    'text.fallback': 'Tekst',
    'text.moveSuffix': 'pomeri strelicama',
    'fades.aria': 'Postepena promena jačine zvuka',
    'fade.in': 'Fade in',
    'fade.out': 'Fade out',
    'fade.inTitle': 'Postepeno pojačaj zvuk na početku',
    'fade.outTitle': 'Postepeno utišaj zvuk na kraju',
    'motion.intensity': 'Intenzitet pokreta',
    'motion.calm': 'Mirno',
    'motion.expressive': 'Izraženo',
    'motion.hint': 'Prednji medij pulsira u skladu sa jačinom zvuka.',
    'local.note': 'Fajlovi ostaju u pregledaču tokom sesije.',
    'loading': 'Učitavanje…',
    'error.audio': 'Audio zapis se ne može otvoriti. Probaj MP3 ili WAV.',
    'error.image': 'Slika se ne može otvoriti. Probaj PNG, JPG ili WebP.',
    'error.video': 'Video se ne može otvoriti. Probaj MP4 (H.264) ili WebM.',
    'error.playback': 'Reprodukcija nije pokrenuta. Probaj ponovo ili izaberi drugi audio zapis.',
    'export.unsupported': 'Ovaj pregledač ne podržava MP4 izvoz. Otvori BeatCanvas u ažuriranom Chrome-u ili Edge-u.',
    'export.progress': 'Izvoz {ratio} u toku. Ostavi ovu karticu otvorenu.',
    'export.finalizing': 'Završavam MP4 sa zvukom.',
    'export.ready': 'MP4 je spreman · {duration} · {ratio} · {width} × {height}',
    'export.cancelled': 'Izvoz je otkazan.',
    'export.interrupted': 'Izvoz je prekinut. Drži ovu karticu otvorenu i pokreni izvoz ponovo.',
    'export.failed': 'MP4 izvoz nije uspeo. Proveri da li se mediji reprodukuju i probaj ponovo.'
  },
  en: {
    'meta.description': 'A private studio for music-reactive visuals with MP4 export.',
    'privacy': 'Private studio',
    'language.aria': 'Language',
    'theme.toggle': 'Switch between light and dark theme',
    'hero.title': 'Visual studio',
    'hero.subtitle': 'Combine music, video, image and text into an animated visual.',
    'demo.load': 'Load demo',
    'export.action': 'Export MP4',
    'export.progressAria': 'MP4 export progress',
    'export.cancel': 'Cancel',
    'export.download': 'Download MP4',
    'preview.title': 'Preview',
    'formats.aria': 'Frame format',
    'format.vertical': 'Vertical 9:16',
    'format.square': 'Square 1:1',
    'format.horizontal': 'Horizontal 16:9',
    'fullscreen.open': 'Fullscreen view',
    'fullscreen.close': 'Close fullscreen',
    'frame.label': 'Composition preview {ratio}',
    'frame.empty': 'Add video, image or text',
    'play.play': 'Play',
    'play.pause': 'Pause',
    'play.title': '{label} (space)',
    'restart': 'Back to start',
    'loop.aria': 'Loop selection',
    'loop.title': 'Loop selection in preview',
    'timeline.title': 'Audio waveform',
    'trim.hint': 'Drag the edges to select part of the clip.',
    'timecode.title': 'Position and duration of the selected clip',
    'wave.add': 'Add an audio track to show the waveform',
    'wave.analyzing': 'Analyzing audio…',
    'wave.unavailable': 'Waveform unavailable for this format. Try MP3 or WAV.',
    'trim.startAria': 'Start of audio clip',
    'trim.startTitle': 'Drag to set start',
    'trim.endAria': 'End of audio clip',
    'trim.endTitle': 'Drag to set end',
    'seek.aria': 'Playback position',
    'trim.start': 'Start',
    'trim.end': 'End',
    'trim.timeTitle': 'Enter time as mm:ss.ss or in seconds',
    'reset.title': 'Restore full clip and clear both fades',
    'reset.aria': 'Reset selection and fades',
    'reset.label': 'Reset',
    'media.title': 'Media',
    'media.audio': 'Audio track',
    'media.audio.pick': 'Choose audio track',
    'media.audio.remove': 'Remove audio track',
    'media.layers': 'Visual layers',
    'media.front': 'Front image or video',
    'media.front.pick': 'Choose front image or video',
    'media.front.remove': 'Remove front image or video',
    'media.back': 'Background (video or image)',
    'media.back.pick': 'Choose background video or image',
    'media.back.remove': 'Remove background',
    'text.panelAria': 'Text',
    'text.add': '＋ Add text',
    'text.layerAria': 'Text layer',
    'text.color': 'Text color',
    'text.remove': 'Remove text',
    'text.aria': 'Text',
    'text.placeholder': 'Enter text',
    'text.size': 'Size',
    'text.pulse': 'Audio pulse',
    'text.hint': 'Drag text in the frame. For calm text, set pulse to 0%.',
    'text.default': 'Your text',
    'text.fallback': 'Text',
    'text.moveSuffix': 'move with arrow keys',
    'fades.aria': 'Audio fades',
    'fade.in': 'Fade in',
    'fade.out': 'Fade out',
    'fade.inTitle': 'Gradually raise volume at the start',
    'fade.outTitle': 'Gradually lower volume at the end',
    'motion.intensity': 'Motion intensity',
    'motion.calm': 'Calm',
    'motion.expressive': 'Expressive',
    'motion.hint': 'The front media pulses with the sound level.',
    'local.note': 'Files stay in your browser for the session.',
    'loading': 'Loading…',
    'error.audio': 'Could not open the audio track. Try MP3 or WAV.',
    'error.image': 'Could not open the image. Try PNG, JPG or WebP.',
    'error.video': 'Could not open the video. Try MP4 (H.264) or WebM.',
    'error.playback': 'Playback did not start. Try again or choose another audio track.',
    'export.unsupported': 'This browser does not support MP4 export. Open BeatCanvas in an up-to-date Chrome or Edge.',
    'export.progress': 'Exporting {ratio}. Keep this tab open.',
    'export.finalizing': 'Finalizing MP4 with audio.',
    'export.ready': 'MP4 is ready · {duration} · {ratio} · {width} × {height}',
    'export.cancelled': 'Export cancelled.',
    'export.interrupted': 'Export interrupted. Keep this tab open and start the export again.',
    'export.failed': 'MP4 export failed. Check that the media plays and try again.'
  }
};

let lang = 'sr';
try {
  const stored = localStorage.getItem(LANG_KEY);
  if (stored === 'en' || stored === 'sr') lang = stored;
} catch (e) {}

export function getLang() {
  return lang;
}

export function t(key, vars = {}) {
  const table = STRINGS[lang] || STRINGS.sr;
  const raw = table[key] ?? STRINGS.sr[key] ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

function applyStaticLanguage() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'sr-Latn';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.setAttribute('title', t(el.dataset.i18nTitle));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
  });
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
  });
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.content = t('meta.description');
}

export function setLang(next) {
  if (next !== 'en' && next !== 'sr') return;
  lang = next;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  applyStaticLanguage();
  window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang } }));
}

export function initI18n() {
  applyStaticLanguage();
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });
}
