// Head metadata for the public blog pages, applied in the browser (and during
// SSR). Crawlers that don't run JS get the same tags from personalServer,
// which injects them into index.html (personalServer/src/seo/blogSeo.ts); keep
// both in sync.
import { Meta, Title } from '@angular/platform-browser';
import { BLOG_LANGS } from './blog-lang.util';

export const SITE = 'https://miquelpuig.studio';

export const LIST_META: Record<string, { title: string; description: string; locale: string; feedTitle: string }> = {
  ca: {
    title: 'Blog de Miquel Puig — articles en català',
    description: 'Articles i notes de Miquel Puig, en català.',
    locale: 'ca_ES',
    feedTitle: 'Miquel Puig — Blog (català)',
  },
  es: {
    title: 'Blog de Miquel Puig — artículos en español',
    description: 'Artículos y notas de Miquel Puig, en español.',
    locale: 'es_ES',
    feedTitle: 'Miquel Puig — Blog (español)',
  },
  en: {
    title: "Miquel Puig's blog — articles in English",
    description: 'Articles and notes by Miquel Puig, in English.',
    locale: 'en_US',
    feedTitle: 'Miquel Puig — Blog (English)',
  },
};

export interface BlogHead {
  title: string;
  description: string;
  url: string;              // absolute canonical URL
  lang?: string;            // <html lang>
  type?: string;            // og:type
  image?: string;           // absolute
  robots?: string;
  alternates?: Array<{ lang: string; url: string }>;
  xDefault?: string;        // defaults to the Catalan alternate (else the first)
  feedLang?: string;        // RSS feed of this language
}

const MARK = 'data-blog-seo';
const DEFAULT_HTML_LANG = 'en';

// Remove everything a previous blog page added (hreflang, canonical, feed),
// including the unmarked tags personalServer injected on the first load.
export function clearBlogHead(doc: Document, meta?: Meta): void {
  const sel = `[${MARK}], link[rel="canonical"], link[rel="alternate"][hreflang], link[rel="alternate"][type="application/rss+xml"]`;
  for (const el of Array.from(doc.head.querySelectorAll(sel))) el.parentNode?.removeChild(el);
  meta?.removeTag('name="robots"');
  doc.documentElement.setAttribute('lang', DEFAULT_HTML_LANG);
}

export function applyBlogHead(doc: Document, title: Title, meta: Meta, h: BlogHead): void {
  clearBlogHead(doc, meta);
  title.setTitle(h.title);
  doc.documentElement.setAttribute('lang', h.lang || DEFAULT_HTML_LANG);
  meta.updateTag({ name: 'description', content: h.description });
  if (h.robots) meta.updateTag({ name: 'robots', content: h.robots });
  meta.updateTag({ property: 'og:title', content: h.title });
  meta.updateTag({ property: 'og:description', content: h.description });
  meta.updateTag({ property: 'og:type', content: h.type || 'website' });
  meta.updateTag({ property: 'og:url', content: h.url });
  if (h.lang && LIST_META[h.lang]) meta.updateTag({ property: 'og:locale', content: LIST_META[h.lang].locale });
  meta.updateTag({ name: 'twitter:card', content: h.image ? 'summary_large_image' : 'summary' });
  meta.updateTag({ name: 'twitter:title', content: h.title });
  meta.updateTag({ name: 'twitter:description', content: h.description });
  if (h.image) {
    meta.updateTag({ property: 'og:image', content: h.image });
    meta.updateTag({ name: 'twitter:image', content: h.image });
  } else {
    meta.removeTag('property="og:image"');
    meta.removeTag('name="twitter:image"');
  }

  addLink(doc, { rel: 'canonical', href: h.url });
  const alts = h.alternates || [];
  if (alts.length >= 2 || (alts.length === 1 && h.xDefault)) {
    for (const a of alts) addLink(doc, { rel: 'alternate', hreflang: a.lang, href: a.url });
    const def = h.xDefault || (alts.find((a) => a.lang === 'ca') || alts[0]).url;
    addLink(doc, { rel: 'alternate', hreflang: 'x-default', href: def });
  }
  if (h.feedLang && LIST_META[h.feedLang]) {
    addLink(doc, {
      rel: 'alternate', type: 'application/rss+xml', title: LIST_META[h.feedLang].feedTitle,
      href: `${SITE}/api/blog/rss?lang=${h.feedLang}`,
    });
  }
}

// hreflang alternates between the language lists that have posts.
export function listAlternates(langs: string[]): Array<{ lang: string; url: string }> {
  return BLOG_LANGS.filter((l) => langs.includes(l)).map((l) => ({ lang: l, url: `${SITE}/blog/${l}` }));
}

function addLink(doc: Document, attrs: Record<string, string>): void {
  const link = doc.createElement('link');
  for (const [k, v] of Object.entries(attrs)) link.setAttribute(k, v);
  link.setAttribute(MARK, '1');
  doc.head.appendChild(link);
}
