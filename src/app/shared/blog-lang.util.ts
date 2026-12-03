// Language helpers for the public blog.
//
// Every post has a `language` and posts that are translations of each other
// share a `translationGroup`. A reader browses ONE language at a time: lists
// (blog index, home teaser, related posts) only show posts written in that
// language, never a fallback version in another one. The other versions are
// reachable from the post's own language switcher.

export const BLOG_LANGS = ['ca', 'es', 'en'];

const STORAGE_KEY = 'blogLang';

export function postLang(p: any): string {
  return (p?.language || 'ca').toString().toLowerCase();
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
  return langs[0] || 'ca';
}
