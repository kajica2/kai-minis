const drills = [
  {
    id: 'guide-tones', title: 'Guide-tone lines', category: 'Technique', instrument: 'Keys',
    level: 'Intermediate', minutes: 8, bpm: 72, notes: [65, 65, 64, 0, 60, 59, 59],
    description: 'Follow the thirds and sevenths through a ii–V–I without moving more than a whole step.',
    steps: ['Play Dm7, G7, and Cmaj7 voicings with your left hand.', 'With your right hand, find one guide tone per chord. Keep each move to a step or less.', 'Repeat in two new keys. Sing the line before you play it.'],
  },
  {
    id: 'three-over-two', title: 'Three against two', category: 'Rhythm', instrument: 'Any instrument',
    level: 'Intermediate', minutes: 6, bpm: 72, notes: [3, 0, 2, 1, 2, 0, 3, 0, 2, 1, 2, 0],
    rhythm: true, subdivisions: 3,
    description: 'Settle into a two-beat pulse while fitting three evenly spaced accents above it.',
    steps: ['Tap the two-beat pulse with one hand.', 'Listen to the clicks. Tap each brighter click with your free hand.', 'Mute the preview and repeat the pattern for eight measures without changing tempo.'],
  },
  {
    id: 'minor-third', title: 'Hear the minor third', category: 'Ear training', instrument: 'Any instrument',
    level: 'Beginner', minutes: 5, bpm: 66, notes: [60, 63, 0, 64, 67, 0, 67, 70],
    description: 'Recognize the same three-semitone jump from several different starting notes.',
    steps: ['Listen to the first pair, then hum it back.', 'Play a comfortable starting note. Sing a minor third above it, then check on your instrument.', 'Reverse the interval and try the exercise descending.'],
  },
  {
    id: 'shell-voicings', title: 'Two-note shell voicings', category: 'Theory', instrument: 'Guitar',
    level: 'Intermediate', minutes: 10, bpm: 64, notes: [53, 60, 59, 65, 52, 59],
    description: 'Reduce four-note chords to the two notes that tell you the most about their harmony.',
    steps: ['Write the third and seventh of Dm7, G7, and Cmaj7.', 'Find each pair on two adjacent guitar strings without changing position.', 'Comp one chorus using those shapes. Leave space between phrases.'],
  },
  {
    id: 'walking-connection', title: 'Connect a walking line', category: 'Technique', instrument: 'Bass',
    level: 'Intermediate', minutes: 8, bpm: 84, notes: [38, 41, 45, 44, 43, 47, 45, 37, 36],
    description: 'Use quarter notes to make the next chord feel inevitable before it arrives.',
    steps: ['Play one bar each of Dm7, G7, and Cmaj7, with the root on beat one.', 'Use a chord tone on beat three and a chromatic approach on beat four.', 'Record one pass and listen for whether the downbeats feel connected.'],
  },
  {
    id: 'steady-air', title: 'Long tones with steady air', category: 'Technique', instrument: 'Saxophone',
    level: 'Beginner', minutes: 6, bpm: 60, notes: [62, 64, 65, 67],
    description: 'Hold a comfortable note at a consistent dynamic and listen to how the sound settles.',
    steps: ['Choose a comfortable middle-register note.', 'Play it for four counts at a gentle volume, then rest for four counts.', 'Repeat on nearby notes. Aim for an even attack and release.'],
  },
  {
    id: 'offbeats', title: 'Leave space on the downbeat', category: 'Rhythm', instrument: 'Drums',
    level: 'Beginner', minutes: 7, bpm: 76, notes: [0, 1, 0, 1, 0, 1, 0, 1], rhythm: true,
    description: 'Play a quiet offbeat while keeping the quarter-note pulse steady in your body.',
    steps: ['Count “one and two and three and four and” aloud.', 'Play only the “and” subdivisions on the rim or practice pad.', 'Keep counting as you alternate one bar of playing with one bar of silence.'],
  },
  {
    id: 'dominant', title: 'Find the dominant pull', category: 'Theory', instrument: 'Keys',
    level: 'Beginner', minutes: 7, bpm: 58, notes: [59, 60, 65, 64, 55, 60, 59, 60],
    description: 'Hear the tension between a dominant chord and its home chord, one voice at a time.',
    steps: ['Play G7 followed by C major in a comfortable register.', 'Isolate B to C in one voice, then F to E in another.', 'Transcribe the same two motions in F and G major.'],
  },
  {
    id: 'echo', title: 'Sing back a phrase', category: 'Ear training', instrument: 'Voice',
    level: 'Beginner', minutes: 6, bpm: 75, notes: [60, 62, 65, 64, 0, 62, 64, 67, 65],
    description: 'Hold a short phrase in memory and sing it back with the same rhythm.',
    steps: ['Listen to a four-note phrase without playing along.', 'Sing it back on one vowel, keeping the note lengths intact.', 'Check your pitch on an instrument, then repeat without a reference.'],
  },
  {
    id: 'triads', title: 'Triads across three strings', category: 'Technique', instrument: 'Guitar',
    level: 'Beginner', minutes: 9, bpm: 64, notes: [60, 64, 67, 64, 67, 72, 67, 72, 76],
    description: 'Learn three nearby shapes for the same major triad, using the top three strings.',
    steps: ['Find C, E, and G on the three highest strings.', 'Find a second and third inversion one position up.', 'Arpeggiate each shape slowly, then move all three shapes to F major.'],
  },
  {
    id: 'dynamic-pocket', title: 'A pocket at three volumes', category: 'Rhythm', instrument: 'Bass',
    level: 'Intermediate', minutes: 8, bpm: 88, notes: [1, 0, 1, 1, 1, 0, 1, 1], rhythm: true,
    description: 'Keep the same subdivision and note length when moving from soft to strong.',
    steps: ['Play the pattern on a muted string at a comfortable volume.', 'Alternate two bars soft, two bars moderate, and two bars strong.', 'Record the changes. Listen for notes that move early as you play louder.'],
  },
  {
    id: 'interval-walk', title: 'Major second or perfect fourth?', category: 'Ear training', instrument: 'Any instrument',
    level: 'Intermediate', minutes: 6, bpm: 68, notes: [60, 62, 0, 60, 65, 0, 64, 69, 0, 65, 67],
    description: 'Compare two common melodic moves, then identify each from an unfamiliar starting note.',
    steps: ['Hum a major second, followed by a perfect fourth from the same note.', 'Listen to the preview and name each interval after you hear it.', 'Repeat using lower starting pitches and descending intervals.'],
  },
  {
    id: 'tom-stroke-transfer', title: 'Even strokes across the toms', category: 'Technique', instrument: 'Drums',
    level: 'Beginner', minutes: 7, bpm: 60, notes: [3, 3, 2, 2, 1, 1, 2, 2], rhythm: true, subdivisions: 2,
    description: 'Move from high rack tom to middle tom to floor tom and back with matched volume and spacing.',
    steps: [
      'Use the bright, middle, and low clicks as cues for your high, middle, and floor toms. On a two-tom kit, replace the middle tom with the snare.',
      'Alternate right and left hands for two eighth notes on each drum. Keep the stick heights even and move between drums without reaching early.',
      'Repeat starting with your left hand. Raise the tempo by 4 BPM when each transition sounds as steady as staying on one drum.',
    ],
  },
  {
    id: 'trumpet-lip-slur', title: 'Relaxed lip slurs', category: 'Technique', instrument: 'Trumpet',
    level: 'Beginner', minutes: 6, bpm: 56, notes: [58, 65, 58, 0, 57, 64, 57],
    description: 'Connect neighboring partials with steady air while keeping the valve position fixed.',
    steps: [
      'On B♭ trumpet, play written low C, G, and low C using open valves. The preview sounds at concert pitch.',
      'Tongue only the first note. Keep the air moving through the two slurs and listen for a clear change of pitch.',
      'Rest for a bar, then try written low B, F♯, and low B using the second valve throughout. Keep the dynamic comfortable.',
    ],
  },
  {
    id: 'violin-bow-crossing', title: 'Quiet string crossings', category: 'Technique', instrument: 'Violin',
    level: 'Beginner', minutes: 7, bpm: 63, notes: [62, 69, 62, 69, 69, 76, 69, 76],
    description: 'Move between open strings without adding an accent or clipping the end of a note.',
    steps: [
      'Play open D and A as alternating quarter notes, using a separate bow for each note.',
      'Repeat on A and E. Match the length and volume of both notes.',
      'Fit two notes into each bow stroke, crossing once in the middle. Listen for unwanted overlap from the previous string.',
    ],
  },
  {
    id: 'sax-octave-match', title: 'Match the sound across octaves', category: 'Technique', instrument: 'Saxophone',
    level: 'Intermediate', minutes: 8, bpm: 60, notes: [58, 70, 58, 0, 60, 72, 60],
    description: 'Keep the attack and dynamic even as you change registers on the saxophone.',
    steps: [
      'On alto sax, choose written G below and above the octave break. The preview plays the sounding pitches for written G and A on alto.',
      'Slur low, high, and low with the octave key. Use the same volume at both pitches, avoiding a hard accent on the upper note.',
      'Repeat on written A, then record a pair of notes. Compare each attack and release at the same playback volume.',
    ],
  },
  {
    id: 'tom-fill-downbeat', title: 'Tom fill into beat one', category: 'Rhythm', instrument: 'Drums',
    level: 'Intermediate', minutes: 8, bpm: 72, notes: [0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 2, 2, 1, 1, 1, 1, 3],
    rhythm: true, subdivisions: 4,
    description: 'Use the last two beats of a bar for a descending tom fill and land the next downbeat without rushing.',
    steps: [
      'Count two beats in silence. On beat three, play two sixteenths on the high tom and two on the middle tom.',
      'Play four sixteenths on the floor tom on beat four. Treat the final bright click in the preview as beat one of the next bar.',
      'Play three bars of your usual groove, then fill on beats three and four of the fourth bar. Land the next beat one with bass drum and cymbal.',
    ],
  },
  {
    id: 'tom-triplet-turnaround', title: 'Triplet turnaround on the toms', category: 'Rhythm', instrument: 'Drums',
    level: 'Advanced', minutes: 9, bpm: 66, notes: [3, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 3, 3],
    rhythm: true, subdivisions: 3,
    description: 'Travel down and up the toms in groups of three while alternating hands across the barline.',
    steps: [
      'Play eighth-note triplets at 66 BPM. Use high, middle, low on beats one and two, then low, middle, high on beats three and four.',
      'Keep strict right-left alternation. Check that beats two and four begin with the left hand when beat one starts on the right.',
      'Return to a straight-eighth groove on the next downbeat. Repeat with the other hand leading the fill.',
    ],
  },
  {
    id: 'guitar-sixteenth-accents', title: 'Move the sixteenth-note accent', category: 'Rhythm', instrument: 'Guitar',
    level: 'Intermediate', minutes: 8, bpm: 68, notes: [3, 1, 1, 1, 1, 3, 1, 1, 1, 1, 3, 1, 1, 1, 1, 3],
    rhythm: true, subdivisions: 4,
    description: 'Keep the strumming hand moving evenly while shifting the accent through each sixteenth-note position.',
    steps: [
      'Mute the strings lightly with the fretting hand. Strum down-up-down-up on each beat.',
      'Follow the brighter clicks, accenting “one,” “e,” “and,” then “a” on successive beats.',
      'Repeat the pattern with a single chord. Check that the accents move without making any subdivision longer.',
    ],
  },
  {
    id: 'keyboard-three-three-two', title: 'Group eighths three, three, and two', category: 'Rhythm', instrument: 'Keys',
    level: 'Intermediate', minutes: 7, bpm: 78, notes: [3, 1, 1, 3, 1, 1, 3, 1, 3, 1, 1, 3, 1, 1, 3, 1],
    rhythm: true, subdivisions: 2,
    description: 'Hear a 3+3+2 grouping over one bar of 4/4 while holding a steady quarter-note pulse.',
    steps: [
      'Tap quarter notes with your foot and count eight equal eighth notes aloud.',
      'Play a short chord on eighth notes one, four, and seven, matching the brighter clicks in the preview.',
      'Play all eight notes in the right hand and accent the grouped notes. Add quiet quarter notes in the left hand.',
    ],
  },
  {
    id: 'tom-register-echo', title: 'Hear and echo tom registers', category: 'Ear training', instrument: 'Drums',
    level: 'Beginner', minutes: 6, bpm: 60, notes: [3, 1, 2, 0, 2, 3, 1, 0, 1, 2, 3, 0],
    rhythm: true, subdivisions: 1,
    description: 'Identify high, middle, and low registers in a three-note phrase before echoing it around the kit.',
    steps: [
      'Listen once. The synthesized low, middle, and high clicks stand in for the three toms.',
      'After each group of three notes, say the order aloud. For example, say “high, low, middle” if you hear that contour.',
      'Echo the phrases on your drums from memory. Ask another player to make a new pattern, or record one and test yourself later.',
    ],
  },
  {
    id: 'bass-four-and-five', title: 'Hear the fourth and fifth from home', category: 'Ear training', instrument: 'Bass',
    level: 'Beginner', minutes: 7, bpm: 58, notes: [36, 41, 36, 0, 36, 43, 36, 0, 38, 43, 38, 0, 38, 45, 38],
    description: 'Sing and identify the fourth and fifth above the tonic before checking them on the bass.',
    steps: [
      'Listen to the first phrase, C–F–C, and sing it back. Do the same for C–G–C.',
      'Listen to the phrases starting on D and name the interval in each before playing it.',
      'Choose a new root, sing each interval using a comfortable octave, and verify with the bass.',
    ],
  },
  {
    id: 'voice-third-quality', title: 'Sing the third that changes the chord', category: 'Ear training', instrument: 'Voice',
    level: 'Intermediate', minutes: 7, bpm: 60, notes: [60, 64, 67, 0, 60, 63, 67, 0, 62, 65, 69, 0, 62, 66, 69],
    description: 'Distinguish a major triad from a minor triad by hearing the middle note against the root.',
    steps: [
      'Hear C–E–G followed by C–E♭–G. Sing each arpeggio at a comfortable octave.',
      'On the next two arpeggios, name the quality from the middle note before the fifth sounds.',
      'Use a keyboard or another player to check yourself on a new starting note. Sing the third before hearing it.',
    ],
  },
  {
    id: 'violin-leading-tone', title: 'Hear the leading tone resolve', category: 'Ear training', instrument: 'Violin',
    level: 'Intermediate', minutes: 8, bpm: 64, notes: [67, 74, 66, 67, 0, 69, 76, 68, 69],
    description: 'Recognize the half-step into the tonic after hearing the key established by its root and fifth.',
    steps: [
      'Listen to G, D, F♯, G. Hum the final two notes, then play them.',
      'Use open G or an electronic drone as a tonic. Play F♯ then G without sliding between them.',
      'Repeat in A major. Listen for the same pull from G♯ to A before checking the note on the fingerboard.',
    ],
  },
  {
    id: 'tom-meter-grouping', title: 'One tom phrase in 6/8 and 3/4', category: 'Theory', instrument: 'Drums',
    level: 'Intermediate', minutes: 8, bpm: 72, notes: [3, 1, 1, 3, 1, 1, 3, 1, 3, 1, 3, 1],
    rhythm: true, subdivisions: 2,
    description: 'Compare compound duple and simple triple meter over the same six eighth notes.',
    steps: [
      'Play six even eighth notes. For 6/8, count “one-la-li, two-la-li” and move to the high tom on eighth notes one and four.',
      'Keep the same eighth-note speed. For 3/4, count “one-and, two-and, three-and” and move to the high tom on eighth notes one, three, and five.',
      'Use the bright clicks to check the accent pattern. Tap your foot on each main beat and feel how the two groupings differ.',
    ],
  },
  {
    id: 'trumpet-concert-transposition', title: 'Transpose a concert hook for B♭ trumpet', category: 'Theory', instrument: 'Trumpet',
    level: 'Intermediate', minutes: 8, bpm: 66, notes: [60, 62, 64, 67, 64, 62, 60],
    description: 'Turn a short concert-pitch melody into a written B♭ trumpet part and check it by ear.',
    steps: [
      'Hear the concert melody C–D–E–G–E–D–C. Write each pitch a major second higher for B♭ trumpet.',
      'Play the written melody and compare it with the preview. Your written D should sound as concert C.',
      'Transpose the same concert melody shape to F major. Identify the written starting note and key signature before playing.',
    ],
  },
  {
    id: 'keys-borrowed-minor-four', title: 'Voice-lead a borrowed minor iv', category: 'Theory', instrument: 'Keys',
    level: 'Advanced', minutes: 10, bpm: 58, notes: [69, 68, 67, 0, 64, 63, 62],
    description: 'Borrow iv from the parallel minor and hear its chromatic motion back to the tonic.',
    steps: [
      'In C major, play F major, F minor, and C major. Voice A–A♭–G on top so the chromatic line is clear.',
      'Play the first line from the preview over those three chords. Then try the second line in G major over C, C minor, and G.',
      'Repeat in another key. Name the lowered scale degree and find the nearest tonic chord tone for its resolution.',
    ],
  },
  {
    id: 'guitar-slash-chord-line', title: 'Build a descending slash-chord line', category: 'Theory', instrument: 'Guitar',
    level: 'Intermediate', minutes: 9, bpm: 64, notes: [48, 47, 45, 43, 0, 55, 54, 52, 50],
    description: 'Read the bass note after the slash and connect chord shapes along a descending line.',
    steps: [
      'Play C, G/B, Am, and C/G. Pick the lowest note separately to hear C–B–A–G before strumming each voicing.',
      'Check that G/B still contains a G-major triad even though B is the lowest note.',
      'Transpose the progression to G major and compare the new bass line against the second phrase in the preview.',
    ],
  },
  {
    id: 'notation-syncopation-ties', title: 'Read a tie across the beat', category: 'Rhythm', format: 'Notation', instrument: 'Any instrument',
    level: 'Beginner', minutes: 6, bpm: 64, notes: [0, 3, 0, 0, 0, 3, 0, 0], rhythm: true, subdivisions: 2,
    description: 'Read an eighth-note grid and sustain each offbeat attack through the next numbered beat.',
    resource: {
      title: 'One bar in 4/4',
      lines: ['Count    1     &     2     &', 'Action   Rest  Play  Hold  Rest', '', 'Count    3     &     4     &', 'Action   Rest  Play  Hold  Rest'],
      body: 'Play starts the note, Hold keeps it sounding without a new attack, and Rest leaves silence. The clicks mark only the attacks.',
    },
    steps: ['Count aloud and clap only the two attacks.', 'Play any comfortable note at each attack. Let it ring through the numbered beat that follows.', 'Loop the bar and check that beat two and beat four stay even under both held notes.'],
  },
  {
    id: 'notation-violin-d-major', title: 'Read a four-bar D-major phrase', category: 'Technique', format: 'Notation', instrument: 'Violin',
    level: 'Beginner', minutes: 8, bpm: 66, notes: [62, 64, 66, 67, 69, 69, 67, 66, 64, 66, 67, 64, 62, 62, 62, 0],
    description: 'Follow a text score in 4/4 and give the quarter, half, and dotted-half notes their full length.',
    resource: {
      title: 'Text score · D major · 4/4',
      lines: ['| D4 q  E4 q  F♯4 q  G4 q |', '| A4 h  G4 q  F♯4 q       |', '| E4 q  F♯4 q G4 q   E4 q |', '| D4 dh rest q            |'],
      body: 'q = one beat, h = two beats, dh = three beats. The pitch preview repeats long notes to mark their beats. Sustain them with one bow as you play.',
    },
    steps: ['Say the note names in rhythm before picking up the bow.', 'Play under tempo and keep the open A sounding for two counts in bar two.', 'Save enough bow for the three-count D in bar four. Lift the bow for the final rest.'],
  },
  {
    id: 'history-twelve-bar-blues', title: 'The shape of a twelve-bar blues', category: 'Theory', format: 'History', instrument: 'Any instrument',
    level: 'Beginner', minutes: 8, bpm: 56, notes: [48, 48, 48, 48, 53, 53, 48, 48, 55, 53, 48, 48],
    description: 'Trace the form from three-line sung verses to a common twelve-bar progression you can play.',
    resource: {
      title: 'From verse to form',
      body: 'The blues emerged in African American musical traditions in the southern United States. In a common twelve-bar verse, the first line is sung twice and a third line answers it. The root-note preview gives one simplified progression in C, with one pitch per bar.',
      source: { label: 'Read the Library of Congress history of the blues', url: 'https://www.loc.gov/collections/songs-of-america/articles-and-essays/musical-styles/popular-songs-of-the-day/blues/' },
    },
    steps: ['Count the twelve bars in three groups of four. Say “statement, repeat, answer” as the groups change.', 'Play C for bars one through four, F–F–C–C for five through eight, then G–F–C–C for nine through twelve.', 'Invent a two-bar phrase. Repeat it near the start of the second group, then write an answer for the last group.'],
  },
  {
    id: 'solfege-tonic-anchors', title: 'Sing do, mi, and sol in two keys', category: 'Ear training', format: 'Solfège', instrument: 'Voice',
    level: 'Beginner', minutes: 6, bpm: 64, notes: [60, 64, 67, 64, 60, 0, 62, 66, 69, 66, 62],
    description: 'Use movable do to hear the same tonic triad after changing starting pitch.',
    resource: {
      title: 'Movable-do pattern',
      lines: ['do   mi   sol   mi   do', 'C4   E4   G4    E4   C4', 'D4   F♯4  A4    F♯4  D4'],
      body: 'Do is the tonic. Mi and sol refer to the third and fifth notes of the major scale.',
    },
    steps: ['Listen to the C-major phrase and sing it back on do–mi–sol–mi–do.', 'Hear the new tonic in D major, then sing with the same syllables.', 'Choose another comfortable pitch for do. Sing all five notes before checking on an instrument.'],
  },
  {
    id: 'solfege-leading-tone', title: 'Sight-sing ti resolving to do', category: 'Ear training', format: 'Solfège', instrument: 'Any instrument',
    level: 'Intermediate', minutes: 7, bpm: 60, notes: [67, 69, 71, 72, 0, 65, 67, 69, 70],
    description: 'Read movable-do syllables and hear the half step from the leading tone into the high tonic.',
    resource: {
      title: 'Movable-do pattern',
      lines: ['sol   la   ti   high do', 'G4    A4   B4   C5', 'F4    G4   A4   B♭4'],
      body: 'The first phrase is in C major. The second uses the same scale degrees in B♭ major.',
    },
    steps: ['Sound the tonic C, then sight-sing sol–la–ti–do from the syllables before playing the preview.', 'Listen to the first phrase to check each pitch, then repeat from B♭ as do.', 'Sing the final two syllables quietly and sustain the tonic to check that it feels settled.'],
  },
  {
    id: 'quiz-hear-meter', title: 'Quiz: which meter fits these accents?', category: 'Rhythm', format: 'Quiz', instrument: 'Any instrument',
    level: 'Intermediate', minutes: 4, bpm: 84, notes: [3, 1, 1, 3, 1, 1, 3, 1, 1, 3, 1, 1], rhythm: true, subdivisions: 2,
    description: 'Listen to twelve evenly spaced eighth notes and decide which meter best fits their accents.',
    quiz: {
      question: 'Which meter best matches the accents in the preview?',
      choices: ['3/4 with three groups of two', '6/8 with two groups of three', '5/8 with alternating groups of two and three'],
      answer: 1,
      explanation: 'Each bright click begins a group of three eighth notes. Two such groups form a 6/8 bar.',
    },
    steps: ['Play the audio example and tap along to the brightest clicks.', 'Count the number of eighth notes between those clicks, including the one on each accent.', 'Select the matching meter and check your answer.'],
  },
  {
    id: 'quiz-major-scale', title: 'Quiz: spell the seventh of G major', category: 'Theory', format: 'Quiz', instrument: 'Any instrument',
    level: 'Beginner', minutes: 4, bpm: 72, notes: [67, 69, 71, 72, 74, 76, 78, 79],
    description: 'Use the major-scale step pattern to choose the seventh note, then check by listening.',
    quiz: {
      question: 'Which note is the seventh degree of G major?',
      choices: ['F natural', 'G♭', 'F♯'],
      answer: 2,
      explanation: 'A major scale ends with a half step into the tonic. F♯ is one half step below G and uses the seventh letter in the scale.',
    },
    steps: ['Start at G and write the next six letter names in order.', 'Use whole–whole–half–whole–whole–whole–half to decide whether the seventh note needs an alteration.', 'Check your answer, then replay the scale and sing its last two pitches.'],
  },
  {
    id: 'listening-straight-and-swing', title: 'Listen for straight and swung eighths', category: 'Rhythm', format: 'Listening example', instrument: 'Any instrument',
    level: 'Beginner', minutes: 5, bpm: 76, rhythm: true, subdivisions: 6,
    notes: [3, 0, 0, 1, 0, 0, 3, 0, 0, 1, 0, 0, 3, 0, 0, 1, 0, 0, 3, 0, 0, 1, 0, 0, 3, 0, 0, 0, 1, 0, 3, 0, 0, 0, 1, 0, 3, 0, 0, 0, 1, 0, 3, 0, 0, 0, 1, 0],
    description: 'Compare two synthesized bars at the same tempo and hear the offbeats land later in the second bar.',
    resource: { title: 'What to listen for', body: 'The brighter click marks the numbered beat throughout. In the first bar, each quieter click falls halfway to the next beat. In the second, it falls two thirds of the way, one common approximation of swing.' },
    steps: ['Tap your foot on the brighter clicks from beginning to end.', 'Clap the quiet clicks. Listen to the space between each clap and the next foot tap.', 'Repeat both subdivisions on one note, keeping the foot taps at the same speed.'],
  },
  {
    id: 'listening-phrase-return', title: 'Listen for a returning phrase', category: 'Ear training', format: 'Listening example', instrument: 'Any instrument',
    level: 'Beginner', minutes: 5, bpm: 92, notes: [60, 64, 67, 0, 60, 64, 67, 0, 69, 65, 62, 0, 60, 64, 67, 0],
    description: 'Listen to an original four-part melody and hear which phrase returns after the contrast.',
    resource: { title: 'What to listen for', body: 'Each fragment has three quarter notes and one quarter rest. Hum the opening shape to remember it while the other fragments play.' },
    steps: ['Listen to the full melody once without playing along.', 'Mark each repeat of the opening fragment with an A and the contrasting fragment with a B.', 'Play your own version with the same A–A–B–A order. Change the rhythm of B while keeping A recognizable.'],
  },
];

const categories = ['All drills', 'Technique', 'Rhythm', 'Ear training', 'Theory', 'Saved'];
const formats = ['All formats', 'Exercise', 'Notation', 'History', 'Solfège', 'Quiz', 'Listening example'];
const instruments = ['Every instrument', ...new Set(drills.map(drill => drill.instrument))];
const savedKey = 'makumusica.library.saved.v1';
const icons = {
  Technique: '<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="18" cy="16" rx="3" ry="2"/>',
  Rhythm: '<path d="M2 12h4l3-7 4 14 3-7h6"/>',
  'Ear training': '<path d="M8 17c0-2 1-2 3-4 1-1 1-3 0-4s-3-1-4 0M6 6a7 7 0 1 1 10 10c-2 2-3 2-3 4a3 3 0 0 1-6 0"/>',
  Theory: '<path d="M4 19V5a2 2 0 0 1 2-2h14v16H6a2 2 0 1 0 0 4h14M8 8h8m-8 4h6"/>',
};
const bookmark = '<path d="M6 4h12v16l-6-4-6 4z"/>';
const search = '<circle cx="10.8" cy="10.8" r="6.3"/><path d="m16 16 4 4"/>';

function icon(markup) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${markup}</svg>`;
}

function readSaved() {
  try {
    const stored = JSON.parse(localStorage.getItem(savedKey) || '[]');
    return new Set(Array.isArray(stored) ? stored : []);
  } catch {
    return new Set();
  }
}

function searchText(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

function resourceMarkup(resource) {
  if (!resource) return '';
  return `
    <section class="library-resource">
      <h3>${resource.title}</h3>
      ${resource.lines ? `<pre><code>${resource.lines.join('\n')}</code></pre>` : ''}
      <p>${resource.body}</p>
      ${resource.source ? `<a href="${resource.source.url}" target="_blank" rel="noopener noreferrer">${resource.source.label}</a>` : ''}
    </section>
  `;
}

function quizMarkup(quiz) {
  if (!quiz) return '';
  return `
    <form class="library-quiz" data-library-quiz>
      <fieldset>
        <legend>${quiz.question}</legend>
        ${quiz.choices.map((choice, index) => `<label><input type="radio" name="quiz-answer" value="${index}" required> ${choice}</label>`).join('')}
      </fieldset>
      <button class="library-action" type="submit">Check answer</button>
      <p class="library-quiz-feedback" role="status" aria-atomic="true"></p>
    </form>
  `;
}

export function createLibrary({ root, toast = () => {}, onPractice = () => {}, drillId }) {
  const saved = readSaved();
  const listeners = new AbortController();
  const eventOptions = { signal: listeners.signal };
  let currentCategory = categories[0];
  let selectedDrill = null;
  let audio = null;

  root.innerHTML = `
    <section class="library">
      <header class="library-heading">
        <h1>Exercise library</h1>
        <p>Find a drill, read a score, or try a listening example before you practise.</p>
      </header>
      <div class="library-controls">
        <label class="library-search">
          ${icon(search)}
          <span class="library-visually-hidden">Search drills</span>
          <input type="search" placeholder="Search drills, skills, or instruments" data-library-search>
        </label>
        <label class="library-select">
          <span class="library-visually-hidden">Filter by instrument</span>
          <select data-library-instrument>${instruments.map(instrument => `<option>${instrument}</option>`).join('')}</select>
        </label>
        <label class="library-select">
          <span class="library-visually-hidden">Filter by format</span>
          <select data-library-format>${formats.map(format => `<option>${format}</option>`).join('')}</select>
        </label>
      </div>
      <div class="library-tabs" role="group" aria-label="Drill category">
        ${categories.map(category => `<button type="button" data-library-category="${category}" aria-pressed="${category === currentCategory}">${category}</button>`).join('')}
      </div>
      <p class="library-count" role="status" data-library-count></p>
      <div class="library-grid" data-library-grid></div>
      <dialog class="library-dialog" aria-labelledby="library-drill-title">
        <div class="library-dialog-inner" data-library-details></div>
      </dialog>
    </section>
  `;

  const panel = root.querySelector('.library');
  const query = panel.querySelector('[data-library-search]');
  const instrument = panel.querySelector('[data-library-instrument]');
  const format = panel.querySelector('[data-library-format]');
  const tabs = panel.querySelector('.library-tabs');
  const count = panel.querySelector('[data-library-count]');
  const grid = panel.querySelector('[data-library-grid]');
  const dialog = panel.querySelector('.library-dialog');
  const details = panel.querySelector('[data-library-details]');

  function render() {
    const term = searchText(query.value.trim());
    const matches = drills.filter(drill => {
      const categoryMatches = currentCategory === 'All drills'
        || currentCategory === drill.category
        || (currentCategory === 'Saved' && saved.has(drill.id));
      const instrumentMatches = instrument.value === 'Every instrument'
        || instrument.value === drill.instrument
        || drill.instrument === 'Any instrument';
      const drillFormat = drill.format || 'Exercise';
      const formatMatches = format.value === 'All formats' || format.value === drillFormat;
      const searchContent = searchText(`${drill.title} ${drill.description} ${drill.category} ${drill.instrument} ${drill.level} ${drillFormat}`);
      return categoryMatches && instrumentMatches && formatMatches && searchContent.includes(term);
    });
    count.textContent = `${matches.length} ${matches.length === 1 ? 'drill' : 'drills'}`;
    if (!matches.length) {
      grid.innerHTML = currentCategory === 'Saved' && !saved.size
        ? '<p class="library-empty">Save a drill from the library to find it here.</p>'
        : '<p class="library-empty">No drills match. Try changing the search or filters.</p>';
      return;
    }
    grid.innerHTML = matches.map(drill => `
      <article class="library-card">
        <div class="library-card-top">
          <span class="library-icon ${drill.category === 'Rhythm' ? 'library-icon-warm' : ''}">${icon(icons[drill.category])}</span>
          <span class="library-category">${drill.category}${drill.format ? ` · ${drill.format}` : ''}</span>
          <button class="library-bookmark" type="button" data-library-save="${drill.id}" aria-label="Save ${drill.title}" aria-pressed="${saved.has(drill.id)}">${icon(bookmark)}</button>
        </div>
        <h2><button class="library-title" type="button" data-library-open="${drill.id}">${drill.title}</button></h2>
        <p>${drill.description}</p>
        <div class="library-meta"><span>${drill.instrument}</span><span>${drill.level}</span><span>${drill.minutes} min</span></div>
      </article>
    `).join('');
  }

  function stopAudio() {
    if (!audio) return;
    clearTimeout(audio.timer);
    audio.context.close().catch(() => {});
    audio = null;
    const preview = details.querySelector('[data-library-preview]');
    if (preview) preview.textContent = 'Play audio example';
  }

  async function playPreview(drill) {
    if (audio) {
      stopAudio();
      return;
    }
    if (!window.AudioContext) {
      toast('Audio previews are unavailable in this browser.');
      return;
    }
    try {
      const context = new AudioContext();
      audio = { context, timer: null };
      await context.resume();
      if (audio?.context !== context) return;
      const start = context.currentTime + 0.04;
      const step = 60 / drill.bpm / (drill.subdivisions || (drill.rhythm ? 2 : 1));
      const clickFrequencies = [420, 610, 940, 1180];
      drill.notes.forEach((note, index) => {
        if (!note && (!drill.rhythm || drill.subdivisions)) return;
        const time = start + index * step;
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = drill.rhythm ? 'sine' : 'triangle';
        oscillator.frequency.value = drill.rhythm
          ? (drill.subdivisions ? clickFrequencies[note] : clickFrequencies[note ? 2 : 0])
          : 440 * 2 ** ((note - 69) / 12);
        envelope.gain.setValueAtTime(0.001, time);
        envelope.gain.exponentialRampToValueAtTime(drill.rhythm ? 0.15 : 0.10, time + 0.02);
        envelope.gain.exponentialRampToValueAtTime(0.001, time + step * 0.76);
        oscillator.connect(envelope);
        envelope.connect(context.destination);
        oscillator.start(time);
        oscillator.stop(time + step * 0.8);
      });
      details.querySelector('[data-library-preview]').textContent = 'Stop audio';
      audio.timer = setTimeout(stopAudio, (drill.notes.length * step + 0.1) * 1000);
    } catch {
      stopAudio();
      toast('The audio example could not start.');
    }
  }

  function showDetails(drill) {
    selectedDrill = drill;
    details.innerHTML = `
      <div class="library-dialog-top">
        <span class="library-category">${drill.category}${drill.format ? ` · ${drill.format}` : ''}</span>
        <form method="dialog"><button class="library-close" type="submit" aria-label="Close drill details">×</button></form>
      </div>
      <h2 id="library-drill-title">${drill.title}</h2>
      <div class="library-meta"><span>${drill.instrument}</span><span>${drill.level}</span><span>${drill.minutes} min</span></div>
      <p>${drill.description}</p>
      ${resourceMarkup(drill.resource)}
      <ol>${drill.steps.map(step => `<li>${step}</li>`).join('')}</ol>
      <div class="library-dialog-actions">
        <button class="library-action" type="button" data-library-preview>Play audio example</button>
        <button class="library-action library-action-primary" type="button" data-library-practice>Start drill</button>
      </div>
      ${quizMarkup(drill.quiz)}
    `;
    dialog.showModal();
  }

  query.addEventListener('input', render, eventOptions);
  instrument.addEventListener('change', render, eventOptions);
  format.addEventListener('change', render, eventOptions);
  tabs.addEventListener('click', event => {
    const button = event.target.closest('[data-library-category]');
    if (!button) return;
    currentCategory = button.dataset.libraryCategory;
    for (const tab of tabs.querySelectorAll('button')) {
      tab.setAttribute('aria-pressed', String(tab === button));
    }
    render();
  }, eventOptions);
  grid.addEventListener('click', event => {
    const saveButton = event.target.closest('[data-library-save]');
    const openButton = event.target.closest('[data-library-open]');
    if (saveButton) {
      const id = saveButton.dataset.librarySave;
      const wasSaved = saved.delete(id);
      if (!wasSaved) saved.add(id);
      try {
        localStorage.setItem(savedKey, JSON.stringify([...saved]));
      } catch {
        // The current view can still keep track of favorites.
      }
      if (currentCategory === 'Saved') {
        render();
        (grid.querySelector('[data-library-save]') || tabs.querySelector('[aria-pressed="true"]')).focus();
      } else {
        saveButton.setAttribute('aria-pressed', String(!wasSaved));
      }
      toast(wasSaved ? 'Drill removed from saved.' : 'Drill saved.');
    }
    if (openButton) showDetails(drills.find(drill => drill.id === openButton.dataset.libraryOpen));
  }, eventOptions);
  details.addEventListener('click', event => {
    if (event.target.closest('[data-library-preview]')) playPreview(selectedDrill);
    if (event.target.closest('[data-library-practice]')) {
      stopAudio();
      dialog.close();
      onPractice(selectedDrill);
    }
  }, eventOptions);
  details.addEventListener('submit', event => {
    if (!event.target.matches('[data-library-quiz]')) return;
    event.preventDefault();
    const selectedAnswer = event.target.querySelector('input:checked');
    if (!selectedAnswer) return;
    const quiz = selectedDrill.quiz;
    const feedback = event.target.querySelector('.library-quiz-feedback');
    feedback.textContent = Number(selectedAnswer.value) === quiz.answer
      ? `Correct. ${quiz.explanation}`
      : `The answer is ${quiz.choices[quiz.answer]}. ${quiz.explanation}`;
  }, eventOptions);
  dialog.addEventListener('close', stopAudio, eventOptions);
  render();
  if (drillId) {
    const linkedDrill = drills.find(drill => drill.id === drillId);
    if (linkedDrill) showDetails(linkedDrill);
    else toast('This exercise link is unavailable.');
  }

  return () => {
    listeners.abort();
    stopAudio();
    if (dialog.open) dialog.close();
  };
}
