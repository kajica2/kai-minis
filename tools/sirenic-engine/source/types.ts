
export enum PlatonicSolid {
  Tetrahedron = "Tetrahedron",
  Cube = "Cube",
  Octahedron = "Octahedron",
  Dodecahedron = "Dodecahedron",
  Icosahedron = "Icosahedron",
}

export enum CelestialBase {
  Moon = "Moon",
  Mars = "Mars",
}

export enum NoiseType {
  White = "White",
  Brown = "Brown",
}

export interface SolidData {
  name: PlatonicSolid;
  element: string;
  color: string;
}

export interface BiorhythmValues {
  physical: number;
  emotional: number;
  intellectual: number;
}
