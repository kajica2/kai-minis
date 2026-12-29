
import { PlatonicSolid, type SolidData } from './types';

// MIDI note numbers for C2 to B3 (almost C4)
const C2 = 36;
export const NOTE_RANGE: number[] = Array.from({ length: 24 }, (_, i) => C2 + i);

export const PLATONIC_SOLIDS_DATA: Record<PlatonicSolid, SolidData> = {
  [PlatonicSolid.Tetrahedron]: {
    name: PlatonicSolid.Tetrahedron,
    element: "Fire",
    color: "bg-red-500 hover:bg-red-600",
  },
  [PlatonicSolid.Cube]: {
    name: PlatonicSolid.Cube,
    element: "Earth",
    color: "bg-green-500 hover:bg-green-600",
  },
  [PlatonicSolid.Octahedron]: {
    name: PlatonicSolid.Octahedron,
    element: "Air",
    color: "bg-yellow-400 hover:bg-yellow-500",
  },
  [PlatonicSolid.Dodecahedron]: {
    name: PlatonicSolid.Dodecahedron,
    element: "Aether",
    color: "bg-purple-500 hover:bg-purple-600",
  },
  [PlatonicSolid.Icosahedron]: {
    name: PlatonicSolid.Icosahedron,
    element: "Water",
    color: "bg-blue-500 hover:bg-blue-600",
  },
};
