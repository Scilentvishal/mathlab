import { describe, expect, it } from 'vitest';
import { search } from './search';
import { OfflineSearchTutor } from '../ai-tutor/tutor';

describe('search', () => {
  it('finds lessons, chapters and theorems', () => {
    const r = search('pythagoras');
    expect(r[0]?.lessonId).toBe('pythagoras-theorem');
    expect(search('quadratic').some((x) => x.kind === 'chapter')).toBe(true);
    expect(search('rolle').some((x) => x.kind === 'theorem')).toBe(true);
    expect(search('discriminant')[0]?.lessonId).toBe('quadratic-equations');
  });
  it('handles empty and nonsense queries', () => {
    expect(search('   ')).toEqual([]);
    expect(search('zzzzqqq')).toEqual([]);
  });
});

describe('offline tutor', () => {
  it('is labelled as non-generative', async () => {
    const t = new OfflineSearchTutor();
    expect(t.isGenerative).toBe(false);
    const reply = await t.ask({ classLevel: 10, studentLevel: 'beginner' }, 'tangent to circle');
    expect(reply.source).toBe('curated-offline-search');
    expect(reply.links.length).toBeGreaterThan(0);
  });
});
