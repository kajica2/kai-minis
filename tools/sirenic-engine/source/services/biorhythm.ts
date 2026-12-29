import { BiorhythmValues } from '../types';

const PHYSICAL_CYCLE = 23;
const EMOTIONAL_CYCLE = 28;
const INTELLECTUAL_CYCLE = 33;

/**
 * Calculates the number of days between two dates.
 * @param startDate The start date.
 * @param endDate The end date.
 * @returns The total number of days difference.
 */
const daysBetween = (startDate: Date, endDate: Date): number => {
  const startUTC = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const endUTC = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  return (endUTC - startUTC) / (1000 * 60 * 60 * 24);
};

/**
 * Calculates the biorhythm values for a given birthdate and target date.
 * @param birthDate The date of birth.
 * @param targetDate The date for which to calculate the biorhythms (defaults to now).
 * @returns An object with physical, emotional, and intellectual values from -1 to 1.
 */
export const calculateBiorhythms = (birthDate: Date, targetDate: Date = new Date()): BiorhythmValues => {
  const daysAlive = daysBetween(birthDate, targetDate);

  const calculateCycle = (cycleLength: number): number => {
    return Math.sin((2 * Math.PI * daysAlive) / cycleLength);
  };

  return {
    physical: calculateCycle(PHYSICAL_CYCLE),
    emotional: calculateCycle(EMOTIONAL_CYCLE),
    intellectual: calculateCycle(INTELLECTUAL_CYCLE),
  };
};
