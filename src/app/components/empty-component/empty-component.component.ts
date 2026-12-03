import { Component, OnInit } from '@angular/core';
import { BlogService } from '../../services/blog.service';
import { pickLang, postsInLang } from '../../shared/blog-lang.util';

@Component({
  selector: 'app-empty-component',
  templateUrl: './empty-component.component.html',
  styleUrls: ['./empty-component.component.css'],
})
export class EmptyComponentComponent implements OnInit {
  isSectionActive = false;
  posts: any[] = [];

  constructor(private blogService: BlogService) {}

  ngOnInit(): void {
    this.blogService.listPosts().subscribe({
      next: (res: any) => {
        // Latest posts in one language only (same choice as the blog index),
        // so translations of the same article never show side by side.
        const all: any[] = res?.posts ?? [];
        this.posts = postsInLang(all, pickLang(all)).slice(0, 3);
      },
      error: () => { this.posts = []; },
    });
    setTimeout(() => { this.isSectionActive = true; }, 50);
  }
}
