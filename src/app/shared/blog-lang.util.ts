// Language helpers for the public blog.
//
// Every post has a `language` and posts that are translations of each other
// share a `translationGroup`. A reader browses ONE language at a time: lists
// (blog index, home teaser, related posts) only show posts written in that
// language, never a fallback version in another one. The other versions are
// reachable from the post's own language switcher.

export const BLOG_LANGS = ['ca', 'es', 'en'];
export const DEFAULT_BLOG_LANG = 'ca';

// URL scheme (language in the path, see personalServer/src/seo/blogUrls.ts):
//   /blog                 hub (x-default): the app sends readers on to their list
//   /blog/<lang>          list of the posts written in <lang>
//   /blog/<lang>/<slug>   article (canonical)
//   /blog/<slug>          legacy article URL (the server 301s it)
// Language codes are reserved, so a post is never slugged "ca", "es" or "en".
export function isBlogLang(s: any): boolean {
  return typeof s === 'string' && BLOG_LANGS.includes(s);
}

export function listLink(lang: string): any[] {
  return ['/blog', isBlogLang(lang) ? lang : DEFAULT_BLOG_LANG];
}

export function postLink(p: any): any[] {
  return ['/blog', postLang(p), p?.slug];
}

export function postPath(p: any): string {
  return `/blog/${postLang(p)}/${encodeURIComponent(p?.slug ?? '')}`;
}

const STORAGE_KEY = 'blogLang';

export function postLang(p: any): string {
  const l = (p?.language || DEFAULT_BLOG_LANG).toString().toLowerCase();
  return isBlogLang(l) ? l : DEFAULT_BLOG_LANG;
}

// Languages that have at least one post, in the order they first appear
// (posts come newest first, so the newest post's language leads).
export function availableLangs(posts: any[]): string[] {
  const set = new Set<string>();
  for (const p of posts || []) set.add(postLang(p));
  return [...set];
}

// Posts written in `lang`, one per translation group (the first one wins, so
// keep the API's newest-first order).
export function postsInLang(posts: any[], lang: string): any[] {
  const seen = new Set<string>();
  const out: any[] = [];
  for (const p of posts || []) {
    if (postLang(p) !== lang) continue;
    const key = p.translationGroup || ('s:' + p.id);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

// Posts related to `current`: same language, excluding the post itself and
// its own translations.
export function relatedInLang(posts: any[], current: any): any[] {
  const lang = postLang(current);
  return (posts || []).filter((p) =>
    postLang(p) === lang &&
    p.slug !== current?.slug &&
    String(p.id) !== String(current?.id) &&
    !(current?.translationGroup && p.translationGroup === current.translationGroup));
}

export function storedLang(): string {
  try {
    return (localStorage.getItem(STORAGE_KEY) || '').toLowerCase();
  } catch {
    return '';
  }
}

export function rememberLang(lang: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Storage unavailable (private mode, SSR): the choice just isn't remembered.
  }
}

export function browserLang(): string {
  if (typeof navigator === 'undefined') return '';
  return (navigator.language || '').slice(0, 2).toLowerCase();
}

// The language to show: the reader's last choice, else the browser language,
// else the language of the newest post.
export function pickLang(posts: any[], candidates: string[] = [storedLang(), browserLang()]): string {
  const langs = availableLangs(posts);
  for (const c of candidates) if (c && langs.includes(c)) return c;
  return langs[0] || DEFAULT_BLOG_LANG;
}

// Best guess before the post list is known (same preference order).
export function guessLang(candidates: string[] = [storedLang(), browserLang()]): string {
  for (const c of candidates) if (isBlogLang(c)) return c;
  return DEFAULT_BLOG_LANG;
}

// Languages to offer in a list's switcher: those with posts, plus the one
// being shown (so an empty language still shows where you are).
export function switchLangs(posts: any[], active: string): string[] {
  const langs = availableLangs(posts);
  return BLOG_LANGS.filter((l) => langs.includes(l) || l === active);
}
