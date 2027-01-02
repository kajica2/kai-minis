import { practices, type Plan } from "./library.ts";
export const STORAGE = "kai-kinetic-practice-v1";
export const outcomes = [
  "Tried it",
  "Tried part",
  "No opportunity",
  "Didn’t fit",
] as const;
export type Outcome = (typeof outcomes)[number];
export type Note = {
  id: string;
  practice: string;
  plan: Plan;
  name: string;
  expires: number;
  reviews: { date: number; outcome: Outcome }[];
};
export type History = { notes: Note[]; visits: Record<string, number[]> };
export function emptyHistory(): History {
  return { notes: [], visits: {} };
}
const valid = (id: string) => practices.some((p) => p.id === id);
const str = (s: unknown, n: number) => typeof s === "string" && s.length <= n;
export function decodeHistory(data: string, now = Date.now()): History {
  const obj = JSON.parse(data);
  if (
    !Array.isArray(obj?.notes) ||
    !obj.visits ||
    typeof obj.visits !== "object" ||
    Array.isArray(obj.visits)
  )
    throw Error();
  const value = emptyHistory();
  for (const note of obj.notes) {
    if (
      !note ||
      !valid(note.practice) ||
      !str(note.name, 60) ||
      !str(note.id, 80) ||
      !str(note.plan?.cue, 120) ||
      !str(note.plan.action, 180) ||
      !str(note.plan.smaller, 120) ||
      !Number.isSafeInteger(note.expires) ||
      note.expires < 0 ||
      !Array.isArray(note.reviews) ||
      note.reviews.some(
        (r) => !Number.isSafeInteger(r?.date) || !outcomes.includes(r.outcome),
      )
    )
      throw Error();
    if (note.expires === 0 || note.expires > now) value.notes.push(note);
  }
  for (const [key, v] of Object.entries(obj.visits)) {
    if (
      !valid(key) ||
      !Array.isArray(v) ||
      v.some((n) => !Number.isInteger(n) || n < 0 || n > 6)
    )
      throw Error();
    value.visits[key] = [...new Set(v)];
  }
  return value;
}
export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE);
    const value = raw ? decodeHistory(raw) : emptyHistory();
    // Expired notes are purged when the guided library is next opened.
    if (raw && value.notes.length < JSON.parse(raw).notes.length)
      localStorage.setItem(STORAGE, JSON.stringify(value));
    return { value, error: "" };
  } catch {
    return {
      value: emptyHistory(),
      error:
        "Saved practices are unavailable. You can still practise and download a note.",
    };
  }
}
export function writeHistory(value: History) {
  try {
    const data = JSON.stringify(value);
    localStorage.setItem(STORAGE, JSON.stringify(decodeHistory(data)));
    return true;
  } catch {
    return false;
  }
}
export function noteText(note: Plan) {
  return [
    note.cue.trim(),
    note.action.trim(),
    note.smaller.trim() ? "Smaller option · " + note.smaller.trim() : "",
  ]
    .filter(Boolean)
    .join("\n");
}
