export interface Pillar {
  name: string;
  description: string;
}

export interface Artist {
  id: string;
  name: string;
  book: string;
  category: 'Bauhaus' | 'Modernist' | 'Symbolism' | 'Renaissance';
  description: string;
  keyConcepts: string[];
  pillars: Pillar[];
  colorTheme?: string;
  palette: string[];
  styleDescription: string;
}

export const artists: Artist[] = [
  {
    id: 'klee',
    name: 'Paul Klee',
    book: 'Pedagogical Sketchbook',
    category: 'Bauhaus',
    description: 'Klee’s writing is an intuitive investigation into the "dynamic principles" of visual arts. His approach follows the movement of a point into a line.',
    keyConcepts: ['Proportionate Line', 'Dimension and Balance', 'Gravitational Curve', 'Kinetic Energy'],
    pillars: [
      { name: 'Proportionate Line', description: 'The line as a mathematical entity that grows into a formal structure, moving from a point to a path.' },
      { name: 'Dimension and Balance', description: 'The spatial weight of elements and how they counteract gravitational forces in a composition.' },
      { name: 'Gravitational Curve', description: 'How lines respond to the implied weight of the canvas, creating tension and "earthly" pull.' },
      { name: 'Kinetic Energy', description: 'The potential for motion within static forms; how lines suggest velocity and direction.' }
    ],
    colorTheme: '#E5D6C1',
    palette: ['#E5D6C1', '#B45B44', '#1A1A1A', '#5B7C8D'],
    styleDescription: 'Linear dynamics and structural balance'
  },
  {
    id: 'albers',
    name: 'Josef Albers',
    book: 'Interaction of Color',
    category: 'Bauhaus',
    description: 'Albers’ central thesis is that there are no absolutes in color; perception is entirely relative to context. The appearance of a color changes with neighboring colors.',
    keyConcepts: ['Relativity', 'Contextual Perception', 'Inner/Outer Borders'],
    pillars: [
      { name: 'Relativity', description: 'A single color can be made to look like two different colors depending on its background.' },
      { name: 'Contextual Perception', description: 'The human eye doesn\'t see colors in isolation, but as a system of interactions.' },
      { name: 'Inner/Outer Borders', description: 'How the edge where two colors meet defines the "vibration" and energy of the work.' }
    ],
    colorTheme: '#F0A500',
    palette: ['#F0A500', '#E45826', '#E6D5B8', '#1B1A17'],
    styleDescription: 'Color relativity and geometric nested squares'
  },
  {
    id: 'itten',
    name: 'Johannes Itten',
    book: 'The Art of Color',
    category: 'Bauhaus',
    description: 'Developed a comprehensive theory of seven color contrasts. First to discuss "color temperature" and its psychological effects.',
    keyConcepts: ['Seven Color Contrasts', 'Color Temperature', 'Psychological Circulation'],
    pillars: [
      { name: 'Seven Color Contrasts', description: 'Contrast of Hue, Light-Dark, Cold-Warm, Complementary, Simultaneous, Saturation, and Extension.' },
      { name: 'Color Temperature', description: 'The emotional and physical response to reds (warmth) versus blues (cold).' },
      { name: 'Psychological Circulation', description: 'The flow of energy through a color wheel and how it impacts the viewer\'s state of mind.' }
    ],
    colorTheme: '#334756',
    palette: ['#334756', '#2C394B', '#FF4C29', '#082032'],
    styleDescription: 'Contrast spheres and primary harmonies'
  },
  {
    id: 'matisse',
    name: 'Henri Matisse',
    book: 'Notes of a Painter',
    category: 'Modernist',
    description: 'Explored balance and clarity, treating the overall arrangement as expressive.',
    keyConcepts: ['Equilibrium', 'Emotional Arrangement', 'Arbitrary Color'],
    pillars: [
      { name: 'Equilibrium', description: 'The total organization of the canvas to create a restful, harmonized visual state.' },
      { name: 'Emotional Arrangement', description: 'Placing shapes and colors to reflect the artist\'s internal emotional landscape.' },
      { name: 'Arbitrary Color', description: 'Using color for its expressive weight rather than its descriptive accuracy to reality.' }
    ],
    colorTheme: '#CF0A0A',
    palette: ['#CF0A0A', '#2980B9', '#F9F2E7', '#1A1A1A'],
    styleDescription: 'Vibrant cut-outs and fluid organic forms'
  },
  {
    id: 'mondrian',
    name: 'Piet Mondrian',
    book: 'Neo-Plasticism',
    category: 'Modernist',
    description: 'Explored abstract visual order by limiting his palette and organizing planes.',
    keyConcepts: ['Primary Colors', 'Spiritual Order', 'Grid Structures'],
    pillars: [
      { name: 'Primary Colors', description: 'Red, yellow, and blue as the fundamental "pure" building blocks of the universe.' },
      { name: 'Spiritual Order', description: 'Achieving a cosmic balance between horizontal and vertical lines.' },
      { name: 'Grid Structures', description: 'The black grid as a framework that contains and defines the infinite space.' }
    ],
    colorTheme: '#FFCC00',
    palette: ['#FFCC00', '#CF0A0A', '#005F99', '#F5F5F5'],
    styleDescription: 'Rigid grids and primary planes'
  },
  {
    id: 'kandinsky',
    name: 'Wassily Kandinsky',
    book: 'Concerning the Spiritual in Art',
    category: 'Modernist',
    description: 'Linked color to music and explored expressive relationships between shape, color and rhythm.',
    keyConcepts: ['Spiritual Vibrations', 'Inner Necessity', 'Musical Analogy'],
    pillars: [
      { name: 'Spiritual Vibrations', description: 'The internal impact a color has on the viewer, independent of physical representation.' },
      { name: 'Inner Necessity', description: 'The drive to create based purely on the artist\'s internal spiritual requirements.' },
      { name: 'Musical Analogy', description: 'Viewing composition through rhythm, pitch, and timbre, where color is tone.' }
    ],
    colorTheme: '#4B3F72',
    palette: ['#4B3F72', '#FFC857', '#119DA4', '#19647E'],
    styleDescription: 'Abstract symphonies of shape and sound'
  },
  {
    id: 'gauguin',
    name: 'Paul Gauguin',
    book: 'Noa Noa',
    category: 'Symbolism',
    description: 'Used color for its "emotive qualities" rather than to mimic nature. Created a "loop" of symbolic meaning regarding life.',
    keyConcepts: ['Emotive Color', 'Mercurial Philosophy', 'Symbolic Loops'],
    pillars: [
      { name: 'Emotive Color', description: 'Large areas of flat, saturated color used to evoke primal moods.' },
      { name: 'Mercurial Philosophy', description: 'The fluid transition between different states of existence and cultures.' },
      { name: 'Symbolic Loops', description: 'Recurring motifs that represent the cycle of birth, life, and death.' }
    ],
    colorTheme: '#F98404',
    palette: ['#F98404', '#005F99', '#7D5A50', '#B4846C'],
    styleDescription: 'Exotic symbolism and flat emotive planes'
  },
  {
    id: 'kahlo',
    name: 'Frida Kahlo',
    book: 'The Diary of Frida Kahlo',
    category: 'Symbolism',
    description: 'Recorded specific emotional associations with colors: yellow for madness/fear, blue for electricity/purity.',
    keyConcepts: ['Automatic Writing', 'Emotional Calibration', 'Personal Mythology'],
    pillars: [
      { name: 'Automatic Writing', description: 'Unconscious journaling and sketching to bypass rational filters.' },
      { name: 'Emotional Calibration', description: 'Standardizing certain colors to represent specific personal traumas or joys.' },
      { name: 'Personal Mythology', description: 'Elevating biographical events to the level of universal symbols and legends.' }
    ],
    colorTheme: '#005F99',
    palette: ['#005F99', '#F4D03F', '#641E16', '#1D8348'],
    styleDescription: 'Visceral honesty and surreal autobiography'
  },
  {
    id: 'dali',
    name: 'Salvador Dalí',
    book: 'The Secret Life of Salvador Dalí',
    category: 'Symbolism',
    description: 'Detailed the "paranoiac-critical method," a technique of harnessing delusion to produce striking images.',
    keyConcepts: ['Paranoiac-Critical Method', 'Academic Craftsmanship', 'Delusive Imagery'],
    pillars: [
      { name: 'Paranoiac-Critical Method', description: 'Harnessing states of optical illusion and delusion to create multiple meanings in one image.' },
      { name: 'Academic Craftsmanship', description: 'Using hyper-realistic, traditional painting techniques to ground the surreal.' },
      { name: 'Delusive Imagery', description: 'Images that appear coherent but are fundamentally impossible or nonsensical.' }
    ],
    colorTheme: '#90714C',
    palette: ['#90714C', '#3498DB', '#ECF0F1', '#2C3E50'],
    styleDescription: 'Precise irrationality and melting time'
  },
  {
    id: 'da-vinci',
    name: 'Leonardo da Vinci',
    book: 'A Treatise on Painting',
    category: 'Renaissance',
    description: 'Established art as an intellectual "science". Exhaustive studies on mathematical proportion and the physiology of vision.',
    keyConcepts: ['Scienza', 'Physiology of Vision', 'Empirical Observation'],
    pillars: [
      { name: 'Scienza', description: 'The absolute union of scientific inquiry and artistic practice.' },
      { name: 'Physiology of Vision', description: 'Understanding how the eye physically processes light, shadow, and depth.' },
      { name: 'Empirical Observation', description: 'The belief that true knowledge comes only from direct, rigorous observation of nature.' }
    ],
    colorTheme: '#D2B48C',
    palette: ['#D2B48C', '#5C4033', '#1A1A1A', '#F5F5DC'],
    styleDescription: 'Anatomical precision and atmospheric sfumato'
  }
];
