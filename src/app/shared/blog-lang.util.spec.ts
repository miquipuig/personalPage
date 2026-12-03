import {
  availableLangs, guessLang, isBlogLang, listLink, pickLang, postLink, postPath, postsInLang, relatedInLang, switchLangs,
} from './blog-lang.util';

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

  it('puts the language in the URL path', () => {
    expect(postLink(posts[0])).toEqual(['/blog', 'es', 'es-new']);
    expect(postPath({ slug: 'x', language: null })).toBe('/blog/ca/x');
    expect(listLink('en')).toEqual(['/blog', 'en']);
    expect(listLink('fr')).toEqual(['/blog', 'ca']);
    expect(isBlogLang('es')).toBeTrue();
    expect(isBlogLang('english')).toBeFalse();
  });

  it('guesses the language before posts load and lists switcher options', () => {
    expect(guessLang(['fr', 'es'])).toBe('es');
    expect(guessLang(['', ''])).toBe('ca');
    expect(switchLangs(posts, 'ca')).toEqual(['ca', 'es', 'en']);
    expect(switchLangs(posts, 'es')).toEqual(['es', 'en']);
  });
});
