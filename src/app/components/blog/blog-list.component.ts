import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BlogService } from '../../services/blog.service';
import { availableLangs, pickLang, postsInLang, rememberLang } from '../../shared/blog-lang.util';

@Component({
  selector: 'app-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrls: ['./blog-list.component.css']
})
export class BlogListComponent implements OnInit {
  isSectionActive = false;
  posts: any[] = [];
  loaded = false;
  activeTag = '';
  search = '';
  page = 1;
  pageSize = 9;
  activeLang = 'ca';
  readonly langLabels: Record<string, string> = { ca: 'Catalan', es: 'Spanish', en: 'English' };

  constructor(private blogService: BlogService, private route: ActivatedRoute, private router: Router) {}

  // Filter by a tag without following the card's link to the post.
  filterByTag(tag: string, ev: Event): void {
    ev.preventDefault();
    ev.stopPropagation();
    this.router.navigate(['/blog'], { queryParams: { tag } });
  }

  setLang(l: string): void {
    this.activeLang = l;
    this.page = 1;
    rememberLang(l);
  }

  langLabel(l: string): string {
    return this.langLabels[l] || (l || '').toUpperCase();
  }

  get availableLangs(): string[] {
    return availableLangs(this.posts);
  }

  ngOnInit() {
    this.blogService.listPosts().subscribe({
      next: (response: any) => {
        this.posts = response?.posts ?? [];
        // Last chosen language, else the browser's, else the newest post's.
        this.activeLang = pickLang(this.posts);
        this.loaded = true;
      },
      error: (error) => {
        console.error(error);
        this.posts = [];
        this.loaded = true;
      }
    });
    this.route.queryParams.subscribe((q) => {
      this.activeTag = (q['tag'] ?? '').toString();
      this.page = 1;
    });
    setTimeout(() => { this.isSectionActive = true; }, 50);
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
