import { STOP_WORDS } from "./constants.ts";

export const wordKey = (s: string) =>
  s
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .replaceAll("’", "'")
    .toLowerCase();
export function uniqueWords(list: string[], limit = 500) {
  const seen = new Set<string>(),
    result: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const text = item.normalize("NFC").trim().replace(/\s+/g, " ");
    const key = wordKey(text);
    if (!key || text.length > 500 || seen.has(key)) continue;
    result.push(text);
    seen.add(key);
    if (result.length === limit) break;
  }
  return result;
}

export function parseList(input: string) {
  const parts = input.split(/[,;\r\n\t]+/);
  const list = uniqueWords(parts, 501);
  const error = parts.some((p) => p.trim().length > 500)
    ? "Each entry can contain up to 500 characters. Split long lines or try Keywords."
    : list.length > 500
      ? "Use at most 500 unique entries. Shorten the list or try Keywords."
      : "";
  return { list, error };
}

const common = new Set([
  ...STOP_WORDS,
  ..."i ili da na za u je ja ti mi vi on ona ono oni one se su sa kao iz nije što kako ali samo od zbog biti to me sam koji koje ima sve moj moja ovo kada zašto ako gde još će kad li prema dok".split(
    " ",
  ),
  ..."и а или да на за у је ја ти ми ви он она оно они оне се су са као из није што како али само од због бити то ме сам који које има све мој моја ово када зашто ако где још ће кад ли према док".split(
    " ",
  ),
]);
const tokenPattern = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;
function tokenize(input: string) {
  const parts: string[] = [];
  if (typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
    for (const part of segmenter.segment(input)) {
      if (part.isWordLike) parts.push(part.segment);
    }
  } else parts.push(...(input.match(tokenPattern) ?? []));
  return parts;
}

// Small, bounded, undirected TextRank variant. Keep spelling from the first occurrence.
export function keywords(input: string, count = 40) {
  const nodes = new Map<
    string,
    { word: string; edges: Set<string>; score: number }
  >();
  const recent: string[] = [];
  for (const word of tokenize(input.slice(0, 50000).normalize("NFC"))) {
    const k = wordKey(word);
    if (!/\p{L}/u.test(k) || common.has(k) || word.length > 48) continue;
    if (!nodes.has(k)) nodes.set(k, { word, edges: new Set(), score: 1 });
    const node = nodes.get(k)!;
    for (const prev of recent) {
      if (prev === k) continue;
      nodes.get(prev)!.edges.add(k);
      node.edges.add(prev);
    }
    recent.push(k);
    if (recent.length > 3) recent.shift();
    if (nodes.size >= 3000) break;
  }
  const values = [...nodes.values()];
  for (let pass = 0; pass < 15; pass++) {
    const scores = values.map((n) => {
      let sum = 0;
      for (const k of n.edges) {
        const other = nodes.get(k)!;
        sum += other.score / other.edges.size;
      }
      return 0.15 + 0.85 * sum;
    });
    values.forEach((n, i) => (n.score = scores[i]));
  }
  return values
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((n) => n.word);
}
