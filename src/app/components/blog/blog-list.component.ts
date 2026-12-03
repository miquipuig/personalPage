import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { BlogService } from '../../services/blog.service';
import {
  DEFAULT_BLOG_LANG, availableLangs, isBlogLang, postLink, postsInLang, rememberLang, switchLangs,
} from '../../shared/blog-lang.util';
import { LIST_META, SITE, applyBlogHead, clearBlogHead, listAlternates } from '../../shared/blog-seo.util';

@Component({
  selector: 'app-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.css']
})
export class BlogListComponent implements OnInit, OnDestroy {
  isSectionActive = false;
  posts: any[] = [];
  loaded = false;
  activeTag = '';
  search = '';
  page = 1;
  pageSize = 9;
  activeLang = 'ca';
  readonly langLabels: Record<string, string> = { ca: 'Catalan', es: 'Spanish', en: 'English' };

  readonly postLink = postLink;
  private subs: Subscription[] = [];

  constructor(
    private blogService: BlogService,
    private route: ActivatedRoute,
    private router: Router,
    private title: Title,
    private meta: Meta,
    @Inject(DOCUMENT) private doc: Document,
  ) {}

  // Filter by a tag without following the card's link to the post.
  filterByTag(tag: string, ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.router.navigate(['/blog', this.activeLang], { queryParams: { tag } });
  }

  // The language lives in the URL (/blog/<lang>): switching languages is a
  // navigation (the switcher renders real links, so crawlers follow them too).
  private onLang(l: string): void {
    this.activeLang = isBlogLang(l) ? l : DEFAULT_BLOG_LANG;
    this.page = 1;
    rememberLang(this.activeLang);
    this.applySeo();
  }

  // Languages offered in the switcher (those with posts + the current one).
  get langOptions(): string[] {
    return switchLangs(this.posts, this.activeLang);
  }

  private applySeo(): void {
    const l = this.activeLang;
    const langs = availableLangs(this.posts);
    // Until the posts arrive, assume this list is indexable (avoids a
    // transient noindex); an empty language list gets noindex.
    const indexable = !this.loaded || langs.includes(l);
    applyBlogHead(this.doc, this.title, this.meta, {
      ...LIST_META[l],
      url: `${SITE}/blog/${l}`,
      lang: l,
      robots: indexable ? undefined : 'noindex',
      alternates: indexable && this.loaded ? listAlternates(langs) : undefined,
      xDefault: `${SITE}/blog`,
      feedLang: l,
    });
  }

  langLabel(l: string): string {
    return this.langLabels[l] || (l || '').toUpperCase();
  }

  ngOnInit() {
    this.subs.push(this.route.paramMap.subscribe((pm) => this.onLang(pm.get('lang') || DEFAULT_BLOG_LANG)));
    this.blogService.listPosts().subscribe({
      next: (response: any) => {
        this.posts = response?.posts ?? [];
        this.loaded = true;
        this.applySeo();
      },
      error: (error) => {
        console.error(error);
        this.posts = [];
        this.loaded = true;
      }
    });
    this.subs.push(this.route.queryParams.subscribe((q) => {
      this.activeTag = (q['tag'] ?? '').toString();
      this.page = 1;
    }));
    setTimeout(() => { this.isSectionActive = true; }, 50);
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    clearBlogHead(this.doc, this.meta);
  }

  // Only the posts written in the active language (one per translation group).
  // Versions in other languages are never mixed in as a fallback.
  get langPosts(): any[] {
    return postsInLang(this.posts, this.activeLang);
  }

  // Tag + free-text filter (applied before pagination), on the language's posts.
  get filteredPosts(): any[] {
    let list = this.langPosts;
    if (this.activeTag) {
      const t = this.activeTag.toLowerCase();
      list = list.filter((p) => (p.tags ?? []).some((tag: string) => tag.toLowerCase() === t));
    }
    const q = this.search.trim().toLowerCase();
    if (q) {
      list = list.filter((p) =>
        (p.title ?? '').toLowerCase().includes(q) ||
        (p.excerpt ?? '').toLowerCase().includes(q) ||
        (p.tags ?? []).some((tag: string) => tag.toLowerCase().includes(q)));
    }
    return list;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredPosts.length / this.pageSize));
  }

  get pagedPosts(): any[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredPosts.slice(start, start + this.pageSize);
  }

  onSearchChange(): void {
    this.page = 1;
  }

  goToPage(n: number): void {
    this.page = Math.min(Math.max(1, n), this.totalPages);
  }
}
