export interface Theme {
  id: string;
  name: string;
  paper: string;
  ink: string;
  accent: string;
}

export const themes: Theme[] = [
  {
    id: 'classic',
    name: 'Bauhaus Classic',
    paper: '#f5f2ed',
    ink: '#1a1a1a',
    accent: '#1a1a1a'
  },
  {
    id: 'kandinsky',
    name: 'Spiritual Blue',
    paper: '#112235',
    ink: '#f4d03f',
    accent: '#e74c3c'
  },
  {
    id: 'matisse',
    name: 'Mediterranean',
    paper: '#f9f2e7',
    ink: '#cc5500',
    accent: '#2980b9'
  },
  {
    id: 'night',
    name: 'Symbolist Night',
    paper: '#1e1e1e',
    ink: '#e0e0e0',
    accent: '#9b59b6'
  }
];
