import { availableLangs, pickLang, postsInLang, relatedInLang } from './blog-lang.util';

// Regression: an article uploaded in several languages must not show its
// versions mixed together. Each language lists only its own posts.
describe('blog-lang.util', () => {
  const posts = [
    { id: 8, slug: 'es-new', language: 'es', translationGroup: 'g1' },
    { id: 9, slug: 'en-new', language: 'en', translationGroup: 'g1' },
    { id: 7, slug: 'es-old', language: 'es', translationGroup: 'g2' },
    { id: 6, slug: 'es-older', language: 'es', translationGroup: null },
  ];

  it('lists only the posts in the chosen language', () => {
    expect(postsInLang(posts, 'en').map((p) => p.slug)).toEqual(['en-new']);
    expect(postsInLang(posts, 'es').map((p) => p.slug)).toEqual(['es-new', 'es-old', 'es-older']);
    expect(postsInLang(posts, 'ca')).toEqual([]);
  });

  it('keeps one post per translation group and language', () => {
    const dup = [...posts, { id: 10, slug: 'es-dup', language: 'es', translationGroup: 'g1' }];
    expect(postsInLang(dup, 'es').map((p) => p.slug)).toEqual(['es-new', 'es-old', 'es-older']);
  });

  it('related posts stay in the same language and skip own translations', () => {
    expect(relatedInLang(posts, posts[0]).map((p) => p.slug)).toEqual(['es-old', 'es-older']);
    expect(relatedInLang(posts, posts[1])).toEqual([]);
  });

  it('picks the first available candidate language, else the newest post\'s', () => {
    expect(availableLangs(posts)).toEqual(['es', 'en']);
    expect(pickLang(posts, ['en', 'es'])).toBe('en');
    expect(pickLang(posts, ['ca', ''])).toBe('es');
    expect(pickLang([], ['ca'])).toBe('ca');
  });
});
