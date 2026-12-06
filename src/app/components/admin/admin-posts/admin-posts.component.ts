import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { BlogService } from '../../../services/blog.service';
import { AuthService } from '../../../services/auth.service';

const TREND_DAYS_KEY = 'pp_admin_trend_days';
const TREND_OPTIONS = [7, 14, 30, 90];

interface PostStats {
  allTimeUnique: number;
  series: { date: string; total: number; unique: number }[];
}

@Component({
  selector: 'app-admin-posts',
  templateUrl: './admin-posts.component.html',
  styleUrls: ['./admin-posts.component.css']
})
export class AdminPostsComponent implements OnInit {
  posts: any[] = [];
  loading = false;
  error = '';
  // Per-post visit stats keyed by post id (all-time uniques + trend series).
  stats: Record<number, PostStats | undefined> = {};
  statsError = false;
  trendOptions = TREND_OPTIONS;
  trendDays = 30;
  private statsSub?: Subscription;

  constructor(
    private blogService: BlogService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.trendDays = this.readTrendDays();
    this.loadPosts();
  }

  // Remembered trend window; storage may be unavailable (private mode, SSR).
  private readTrendDays(): number {
    try {
      const v = parseInt(localStorage.getItem(TREND_DAYS_KEY) || '', 10);
      return TREND_OPTIONS.includes(v) ? v : 30;
    } catch {
      return 30;
    }
  }

  setTrendDays(v: any): void {
    const d = +v;
    if (!TREND_OPTIONS.includes(d)) return;
    this.trendDays = d;
    try { localStorage.setItem(TREND_DAYS_KEY, String(d)); } catch { /* ignore */ }
    this.loadStats();
  }

  loadStats(): void {
    this.statsSub?.unsubscribe();
    this.statsError = false;
    this.statsSub = this.blogService.adminPostStats(this.trendDays).subscribe({
      next: (res: any) => {
        const map: Record<number, PostStats> = {};
        for (const s of (res?.stats ?? [])) map[s.id] = s;
        this.stats = map;
      },
      error: () => { this.statsError = true; }
    });
  }

  loadPosts(): void {
    this.loading = true;
    this.error = '';
    this.blogService.adminListPosts().subscribe({
      next: (res: any) => {
        this.posts = Array.isArray(res) ? res : (res?.posts ?? []);
        this.loading = false;
        this.loadStats();
      },
      error: () => {
        this.error = 'Could not load posts.';
        this.loading = false;
      }
    });
  }

  deletePost(post: any): void {
    if (!confirm(`Delete "${post.title}"? This cannot be undone.`)) {
      return;
    }
    this.blogService.deletePost(post.id).subscribe({
      next: () => this.loadPosts(),
      error: () => {
        this.error = 'Could not delete post.';
      }
    });
  }

  // A published post with a future publishedAt is "scheduled": it stays hidden
  // on the public site until that moment (see server visibleNow()).
  isScheduled(post: any): boolean {
    return !!post.published && !!post.publishedAt && new Date(post.publishedAt).getTime() > Date.now();
  }

  preview(post: any): void {
    // Open the editor on this post and auto-open its (unpublished) preview.
    this.router.navigate(['/admin/edit', post.id], { queryParams: { preview: 1 } });
  }

  togglePublish(post: any): void {
    this.blogService.updatePost(post.id, { published: !post.published }).subscribe({
      next: () => this.loadPosts(),
      error: () => {
        this.error = 'Could not update post.';
      }
    });
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/admin/login']);
  }
}
