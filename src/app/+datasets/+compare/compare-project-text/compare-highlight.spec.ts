import { highlight, HitKind } from './compare-highlight';

describe('highlight', () => {
  it('marks terms on word boundaries, case-insensitively and across whitespace', () => {
    const terms = new Map<string, HitKind>([
      ['Machine Learning', 'both'],
      ['LLM', 'candidate'],
    ]);
    expect(highlight('LLM-basierte machine\nlearning, nicht LLMs', terms)).toEqual([
      { text: 'LLM', kind: 'candidate' },
      { text: '-basierte ' },
      { text: 'machine\nlearning', kind: 'both' },
      { text: ', nicht LLMs' },
    ]);
  });

  it('prefers the longer of two overlapping terms', () => {
    const terms = new Map<string, HitKind>([
      ['Wasserstoff', 'base'],
      ['Wasserstoffperoxid', 'excluded'],
    ]);
    expect(highlight('Wasserstoffperoxid und Wasserstoff', terms)).toEqual([
      { text: 'Wasserstoffperoxid', kind: 'excluded' },
      { text: ' und ' },
      { text: 'Wasserstoff', kind: 'base' },
    ]);
  });

  it('returns the text unchanged without terms', () => {
    expect(highlight('Kein Treffer', new Map())).toEqual([{ text: 'Kein Treffer' }]);
  });
});
