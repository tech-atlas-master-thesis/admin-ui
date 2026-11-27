export type HitKind = 'both' | 'candidate' | 'base' | 'excluded';

export interface HighlightSegment {
  text: string;
  kind?: HitKind;
}

const normalise = (term: string) => term.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Splits a text into plain and highlighted segments. Terms match case-insensitively on word boundaries with any
 * whitespace between their words, the same way the technology matcher in the transform pipeline finds them.
 */
export function highlight(text: string, terms: Map<string, HitKind>): HighlightSegment[] {
  if (!text || terms.size === 0) {
    return [{ text }];
  }
  const lookup = new Map([...terms].map(([term, kind]) => [normalise(term), kind]));
  const alternatives = [...lookup.keys()]
    .filter((term) => term.length > 0)
    .sort((a, b) => b.length - a.length)
    .map((term) => term.split(' ').map(escape).join('\\s+'));
  if (!alternatives.length) {
    return [{ text }];
  }
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
  const segments: HighlightSegment[] = [];
  let position = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > position) {
      segments.push({ text: text.slice(position, start) });
    }
    segments.push({ text: match[0], kind: lookup.get(normalise(match[0])) });
    position = start + match[0].length;
  }
  if (position < text.length) {
    segments.push({ text: text.slice(position) });
  }
  return segments;
}
